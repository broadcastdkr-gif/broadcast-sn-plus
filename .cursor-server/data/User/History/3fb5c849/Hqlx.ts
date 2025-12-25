import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger';
import { Stream } from '../types/stream';
import { getDatabase } from '../database';

const RECORDINGS_DIR = process.env.RECORDINGS_DIR || '/data/recordings';
const MEDIAMTX_RTMP_URL = process.env.MEDIAMTX_RTMP_URL || 'rtmp://mediamtx:1935';
const MEDIAMTX_SRT_URL = process.env.MEDIAMTX_SRT_URL || 'srt://mediamtx:6000';

// Recording process map
const recordingProcesses = new Map<string, ChildProcess>();
const recordingStates = new Map<string, 'RECORDING_ON' | 'RECORDING_OFF'>();

/**
 * Initialize recordings directory
 */
export const initRecordings = (): void => {
  if (!fs.existsSync(RECORDINGS_DIR)) {
    fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
    logger.info(`[Recording] Created directory: ${RECORDINGS_DIR}`);
  }
};

/**
 * Get recordings directory for a stream
 */
const getRecordingsDir = (streamKey: string): string => {
  const dir = path.join(RECORDINGS_DIR, streamKey);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

/**
 * Generate recording filename with timestamp
 */
const getRecordingFilename = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}_${hours}-${minutes}.mp4`;
};

/**
 * Start recording for a stream
 */
export const startRecording = async (stream: Stream): Promise<string> => {
  const streamKey = stream.streamKey;

  // Check if already recording
  if (recordingStates.get(streamKey) === 'RECORDING_ON') {
    throw new Error('Recording already in progress for this stream');
  }

  // Stop existing recording if any
  await stopRecording(streamKey);

  // Get recordings directory
  const recordingsDir = getRecordingsDir(streamKey);
  const filename = getRecordingFilename();
  const outputPath = path.join(recordingsDir, filename);

  // Build input URL
  const inputUrl = stream.inputType === 'rtmp'
    ? `${MEDIAMTX_RTMP_URL}/${streamKey}`
    : `${MEDIAMTX_SRT_URL}?streamid=publish:${streamKey}${stream.srtPassphrase ? `&passphrase=${stream.srtPassphrase}` : ''}`;

  // Build FFmpeg command for recording
  // Use passthrough when possible to minimize CPU usage
  const args: string[] = [
    '-i', inputUrl,
    '-reconnect', '1',
    '-reconnect_at_eof', '1',
    '-reconnect_streamed', '1',
    '-reconnect_delay_max', '2',
    '-c', 'copy',  // Passthrough to minimize CPU
    '-f', 'mp4',
    '-movflags', '+faststart',  // Enable fast start for web playback
    '-y',  // Overwrite if exists
    outputPath
  ];

  // Log file
  const logFile = path.join(process.env.LOGS_DIR || '/data/logs', `recording_${streamKey}.log`);

  // Spawn FFmpeg process for recording
  const recordingProcess = spawn('ffmpeg', args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Log output
  recordingProcess.stdout.on('data', (data) => {
    logger.info(`[Recording ${streamKey}] ${data.toString()}`);
    fs.appendFileSync(logFile, data.toString());
  });

  recordingProcess.stderr.on('data', (data) => {
    logger.info(`[Recording ${streamKey}] ${data.toString()}`);
    fs.appendFileSync(logFile, data.toString());
  });

  // Handle process events
  recordingProcess.on('error', (error) => {
    logger.error(`[Recording ${streamKey}] Process error:`, error);
    recordingStates.set(streamKey, 'RECORDING_OFF');
    recordingProcesses.delete(streamKey);
  });

  recordingProcess.on('exit', (code, signal) => {
    logger.warn(`[Recording ${streamKey}] Process exited with code ${code}, signal ${signal}`);
    recordingStates.set(streamKey, 'RECORDING_OFF');
    recordingProcesses.delete(streamKey);
  });

  // Store process
  recordingProcesses.set(streamKey, recordingProcess);
  recordingStates.set(streamKey, 'RECORDING_ON');

  logger.info(`[Recording ${streamKey}] Started recording to: ${outputPath}`);

  return filename;
};

/**
 * Stop recording for a stream
 */
export const stopRecording = async (streamKey: string): Promise<void> => {
  const process = recordingProcesses.get(streamKey);
  if (process) {
    // Send 'q' to FFmpeg to gracefully finish recording
    process.stdin?.write('q\n');
    
    // Wait a bit, then force kill if still running
    setTimeout(() => {
      if (!process.killed) {
        process.kill('SIGTERM');
      }
    }, 2000);

    recordingProcesses.delete(streamKey);
    recordingStates.set(streamKey, 'RECORDING_OFF');
    
    logger.info(`[Recording ${streamKey}] Stopped recording`);
  }
};

/**
 * Get recording state for a stream
 */
export const getRecordingState = (streamKey: string): 'RECORDING_ON' | 'RECORDING_OFF' => {
  return recordingStates.get(streamKey) || 'RECORDING_OFF';
};

/**
 * List recordings for a stream
 */
export const listRecordings = (streamKey: string): Array<{ filename: string; size: number; date: string }> => {
  const recordingsDir = getRecordingsDir(streamKey);
  
  if (!fs.existsSync(recordingsDir)) {
    return [];
  }

  const files = fs.readdirSync(recordingsDir)
    .filter(file => file.endsWith('.mp4'))
    .map(filename => {
      const filePath = path.join(recordingsDir, filename);
      const stats = fs.statSync(filePath);
      return {
        filename,
        size: stats.size,
        date: stats.mtime.toISOString()
      };
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return files;
};

/**
 * Get recording file path
 */
export const getRecordingPath = (streamKey: string, filename: string): string | null => {
  // Security: prevent path traversal
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return null;
  }

  const recordingsDir = getRecordingsDir(streamKey);
  const filePath = path.join(recordingsDir, filename);

  // Verify file exists and is within recordings directory
  if (!filePath.startsWith(recordingsDir) || !fs.existsSync(filePath)) {
    return null;
  }

  return filePath;
};

/**
 * Delete recording file
 */
export const deleteRecording = (streamKey: string, filename: string): boolean => {
  const filePath = getRecordingPath(streamKey, filename);
  if (!filePath) {
    return false;
  }

  try {
    fs.unlinkSync(filePath);
    logger.info(`[Recording ${streamKey}] Deleted: ${filename}`);
    return true;
  } catch (error) {
    logger.error(`[Recording ${streamKey}] Failed to delete ${filename}:`, error);
    return false;
  }
};

