import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { getDatabase } from '../database';
import { Stream, StreamCreate, StreamUpdate } from '../types/stream';
import { startStream, stopStream, getStreamProcess, getFallbackState } from '../services/ffmpeg';
import { isStreamPublishing } from '../services/mediamtx';
import { getIngestUrl, getPlaybackUrls } from '../services/urls';
import {
  startRecording,
  stopRecording,
  getRecordingState,
  listRecordings,
  getRecordingPath,
  deleteRecording,
  initRecordings
} from '../services/recording';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';

export const streamsRouter = Router();

// All routes require authentication
streamsRouter.use(authenticate);

// Get all streams
streamsRouter.get('/', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const streams = db.prepare('SELECT * FROM streams ORDER BY createdAt DESC').all() as Stream[];
    
    // Parse JSON fields
    const parsedStreams = streams.map(stream => ({
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    }));

    res.json(parsedStreams);
  } catch (error) {
    logger.error('Error fetching streams:', error);
    res.status(500).json({ error: 'Failed to fetch streams' });
  }
});

// Get single stream
streamsRouter.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(req.params.id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const parsedStream = {
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    };

    res.json(parsedStream);
  } catch (error) {
    logger.error('Error fetching stream:', error);
    res.status(500).json({ error: 'Failed to fetch stream' });
  }
});

// Create stream
streamsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const data: StreamCreate = req.body;

    if (!data.streamKey || !data.name || !data.inputType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = getDatabase();
    
    // Check if streamKey already exists
    const existing = db.prepare('SELECT id FROM streams WHERE streamKey = ?').get(data.streamKey);
    if (existing) {
      return res.status(409).json({ error: 'Stream key already exists' });
    }

    const outputTypes = JSON.stringify(data.outputTypes || ['hls']);
    const template = data.template || 'passthrough';

    const result = db.prepare(`
      INSERT INTO streams (streamKey, name, enabled, inputType, outputTypes, template, autoRestart, srtPassphrase)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.streamKey,
      data.name,
      data.enabled !== false ? 1 : 0,
      data.inputType,
      outputTypes,
      template,
      data.autoRestart !== false ? 1 : 0,
      data.srtPassphrase || null
    );

    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(result.lastInsertRowid) as Stream;
    
    logger.info(`Stream created: ${stream.streamKey}`);

    const parsedStream = {
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    };

    res.status(201).json(parsedStream);
  } catch (error) {
    logger.error('Error creating stream:', error);
    res.status(500).json({ error: 'Failed to create stream' });
  }
});

// Update stream
streamsRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const data: StreamUpdate = req.body;

    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!existing) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.enabled !== undefined) {
      updates.push('enabled = ?');
      values.push(data.enabled ? 1 : 0);
    }
    if (data.inputType !== undefined) {
      updates.push('inputType = ?');
      values.push(data.inputType);
    }
    if (data.outputTypes !== undefined) {
      updates.push('outputTypes = ?');
      values.push(JSON.stringify(data.outputTypes));
    }
    if (data.template !== undefined) {
      updates.push('template = ?');
      values.push(data.template);
    }
    if (data.autoRestart !== undefined) {
      updates.push('autoRestart = ?');
      values.push(data.autoRestart ? 1 : 0);
    }
    if (data.srtPassphrase !== undefined) {
      updates.push('srtPassphrase = ?');
      values.push(data.srtPassphrase || null);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updatedAt = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE streams SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;
    
    logger.info(`Stream updated: ${stream.streamKey}`);

    const parsedStream = {
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    };

    res.json(parsedStream);
  } catch (error) {
    logger.error('Error updating stream:', error);
    res.status(500).json({ error: 'Failed to update stream' });
  }
});

// Delete stream
streamsRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    // Stop stream if running
    await stopStream(stream.streamKey);

    db.prepare('DELETE FROM streams WHERE id = ?').run(id);
    
    logger.info(`Stream deleted: ${stream.streamKey}`);

    res.status(204).send();
  } catch (error) {
    logger.error('Error deleting stream:', error);
    res.status(500).json({ error: 'Failed to delete stream' });
  }
});

// Start stream
streamsRouter.post('/:id/start', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    if (!stream.enabled) {
      return res.status(400).json({ error: 'Stream is disabled' });
    }

    const parsedStream = {
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    };

    const pid = await startStream(parsedStream);

    res.json({ message: 'Stream started', pid });
  } catch (error) {
    logger.error('Error starting stream:', error);
    res.status(500).json({ error: 'Failed to start stream' });
  }
});

// Stop stream
streamsRouter.post('/:id/stop', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    await stopStream(stream.streamKey);

    res.json({ message: 'Stream stopped' });
  } catch (error) {
    logger.error('Error stopping stream:', error);
    res.status(500).json({ error: 'Failed to stop stream' });
  }
});

// Get stream status
streamsRouter.get('/:id/status', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const process = getStreamProcess(stream.streamKey);
    const isRunning = process && !process.killed;

    const parsedStream = {
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    };

    // MediaMTX is the source of truth for LIVE/FALLBACK
    const isPublishing = await isStreamPublishing(stream.streamKey);
    const fallbackState = isPublishing ? 'LIVE' : 'FALLBACK';
    const recordingState = getRecordingState(stream.streamKey);

    res.json({
      ...parsedStream,
      isRunning,
      ingestUrl: getIngestUrl(parsedStream),
      playbackUrls: getPlaybackUrls(parsedStream),
      fallbackState,
      recordingState,
      mediamtxPublishing: isPublishing, // Expose MediaMTX state
    });
  } catch (error) {
    logger.error('Error fetching stream status:', error);
    res.status(500).json({ error: 'Failed to fetch stream status' });
  }
});

// Get stream logs
streamsRouter.get('/:id/logs', (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const limit = parseInt(req.query.limit as string) || 100;
    const db = getDatabase();

    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;
    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const logs = db.prepare(`
      SELECT * FROM stream_logs 
      WHERE streamId = ? 
      ORDER BY timestamp DESC 
      LIMIT ?
    `).all(id, limit);

    res.json(logs);
  } catch (error) {
    logger.error('Error fetching stream logs:', error);
    res.status(500).json({ error: 'Failed to fetch stream logs' });
  }
});

// Initialize recordings on module load
initRecordings();

// Start recording
streamsRouter.post('/:id/record/start', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const parsedStream = {
      ...stream,
      outputTypes: JSON.parse(stream.outputTypes as any),
      enabled: Boolean(stream.enabled),
      autoRestart: Boolean(stream.autoRestart),
    };

    const filename = await startRecording(parsedStream);
    logger.info(`[API] Recording started for stream ${stream.streamKey} by user ${(req as AuthRequest).user?.username}`);

    res.json({ message: 'Recording started', filename });
  } catch (error: any) {
    logger.error('Error starting recording:', error);
    res.status(500).json({ error: error.message || 'Failed to start recording' });
  }
});

// Stop recording
streamsRouter.post('/:id/record/stop', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    await stopRecording(stream.streamKey);
    logger.info(`[API] Recording stopped for stream ${stream.streamKey} by user ${(req as AuthRequest).user?.username}`);

    res.json({ message: 'Recording stopped' });
  } catch (error) {
    logger.error('Error stopping recording:', error);
    res.status(500).json({ error: 'Failed to stop recording' });
  }
});

// List recordings
streamsRouter.get('/:id/recordings', (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const recordings = listRecordings(stream.streamKey);
    res.json(recordings);
  } catch (error) {
    logger.error('Error listing recordings:', error);
    res.status(500).json({ error: 'Failed to list recordings' });
  }
});

// Download recording
streamsRouter.get('/:id/recordings/:filename', (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const filename = req.params.filename;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const filePath = getRecordingPath(stream.streamKey, filename);
    if (!filePath) {
      return res.status(404).json({ error: 'Recording not found' });
    }

    // Set headers for download
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    // Stream file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    logger.error('Error downloading recording:', error);
    res.status(500).json({ error: 'Failed to download recording' });
  }
});

// Delete recording
streamsRouter.delete('/:id/recordings/:filename', (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const filename = req.params.filename;
    const db = getDatabase();
    const stream = db.prepare('SELECT * FROM streams WHERE id = ?').get(id) as Stream;

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' });
    }

    const deleted = deleteRecording(stream.streamKey, filename);
    if (!deleted) {
      return res.status(404).json({ error: 'Recording not found' });
    }

    logger.info(`[API] Recording deleted: ${filename} for stream ${stream.streamKey} by user ${(req as AuthRequest).user?.username}`);

    res.json({ message: 'Recording deleted' });
  } catch (error) {
    logger.error('Error deleting recording:', error);
    res.status(500).json({ error: 'Failed to delete recording' });
  }
});

