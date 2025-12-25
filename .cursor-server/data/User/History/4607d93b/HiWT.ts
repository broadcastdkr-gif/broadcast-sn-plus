import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger';
import { Stream, Template } from '../types/stream';
import { getDatabase } from '../database';

const MEDIAMTX_RTMP_URL = process.env.MEDIAMTX_RTMP_URL || 'rtmp://mediamtx:1935';
const MEDIAMTX_SRT_URL = process.env.MEDIAMTX_SRT_URL || 'srt://mediamtx:6000';
const HLS_OUTPUT_DIR = process.env.HLS_OUTPUT_DIR || '/data/hls';

// FFmpeg process map
const processes = new Map<string, ChildProcess>();

// Template configurations
const templates: Record<Template, string[]> = {
  passthrough: ['-c', 'copy'],
  '1080p': [
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-tune', 'zerolatency',
    '-b:v', '6000k',
    '-maxrate', '6000k',
    '-bufsize', '12000k',
    '-g', '60',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '48000'
  ],
  '720p': [
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-tune', 'zerolatency',
    '-s', '1280x720',
    '-b:v', '1800k',
    '-maxrate', '1800k',
    '-bufsize', '3600k',
    '-g', '60',
    '-c:a', 'aac',
    '-b:a', '96k',
    '-ar', '48000'
  ],
  '480p': [
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-tune', 'zerolatency',
    '-s', '854x480',
    '-b:v', '800k',
    '-maxrate', '800k',
    '-bufsize', '1600k',
    '-g', '60',
    '-c:a', 'aac',
    '-b:a', '64k',
    '-ar', '48000'
  ],
  abr: [] // Handled separately with filter_complex
};

export const startStream = async (stream: Stream): Promise<number> => {
  const streamKey = stream.streamKey;
  
  // Stop existing process if any
  await stopStream(streamKey);

  // Create HLS output directory
  const hlsDir = path.join(HLS_OUTPUT_DIR, streamKey);
  if (!fs.existsSync(hlsDir)) {
    fs.mkdirSync(hlsDir, { recursive: true });
  }

  // Build input URL
  const inputUrl = stream.inputType === 'rtmp'
    ? `${MEDIAMTX_RTMP_URL}/${streamKey}`
    : `${MEDIAMTX_SRT_URL}?streamid=publish:${streamKey}${stream.srtPassphrase ? `&passphrase=${stream.srtPassphrase}` : ''}`;

  // Build FFmpeg command
  const args: string[] = [
    '-i', inputUrl,
    '-reconnect', '1',
    '-reconnect_at_eof', '1',
    '-reconnect_streamed', '1',
    '-reconnect_delay_max', '2',
    '-fflags', 'nobuffer',
    '-flags', 'low_delay',
    '-strict', 'experimental'
  ];

  // Parse outputTypes if it's a string (from database)
  const outputTypes = Array.isArray(stream.outputTypes) 
    ? stream.outputTypes 
    : JSON.parse(stream.outputTypes as string);

  // Add template encoding
  if (stream.template === 'abr') {
    // ABR: Generate 720p and 480p using filter_complex
    args.push(
      '-filter_complex',
      `[0:v]split=2[v1][v2];[v1]scale=1280:720[v720];[v2]scale=854:480[v480]`,
      '-map', '[v720]',
      '-map', '0:a',
      ...templates['720p'].filter(arg => !arg.startsWith('-s')),
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '5',
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(hlsDir, '720p_%03d.ts'),
      path.join(hlsDir, '720p.m3u8'),
      '-map', '[v480]',
      '-map', '0:a',
      ...templates['480p'].filter(arg => !arg.startsWith('-s')),
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '5',
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(hlsDir, '480p_%03d.ts'),
      path.join(hlsDir, '480p.m3u8')
    );
  } else {
    const templateArgs = templates[stream.template];
    args.push(...templateArgs);

    // Build outputs array
    const outputs: string[] = [];

    // Add HLS output if needed
    if (outputTypes.includes('hls')) {
      outputs.push(
        '-f', 'hls',
        '-hls_time', '2',
        '-hls_list_size', '5',
        '-hls_flags', 'delete_segments',
        '-hls_segment_filename', path.join(hlsDir, 'segment_%03d.ts'),
        path.join(hlsDir, 'index.m3u8')
      );
    }

    // Add SRT output if needed
    if (outputTypes.includes('srt')) {
      outputs.push(
        '-c', 'copy',
        '-f', 'mpegts',
        `srt://mediamtx:7000/${streamKey}?streamid=publish:${streamKey}`
      );
    }

    // Add RTMP output if needed
    if (outputTypes.includes('rtmp')) {
      outputs.push(
        '-c', 'copy',
        '-f', 'flv',
        `rtmp://mediamtx:1935/republish/${streamKey}`
      );
    }

    // If no outputs specified, default to HLS
    if (outputs.length === 0) {
      outputs.push(
        '-f', 'hls',
        '-hls_time', '2',
        '-hls_list_size', '5',
        '-hls_flags', 'delete_segments',
        '-hls_segment_filename', path.join(hlsDir, 'segment_%03d.ts'),
        path.join(hlsDir, 'index.m3u8')
      );
    }

    args.push(...outputs);
  }

  // Log file
  const logFile = path.join(process.env.LOGS_DIR || '/data/logs', `ffmpeg_${streamKey}.log`);

  // Spawn FFmpeg process
  const ffmpegProcess = spawn('ffmpeg', args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Log output
  ffmpegProcess.stdout.on('data', (data) => {
    logger.info(`[FFmpeg ${streamKey}] ${data.toString()}`);
    fs.appendFileSync(logFile, data.toString());
  });

  ffmpegProcess.stderr.on('data', (data) => {
    logger.error(`[FFmpeg ${streamKey}] ${data.toString()}`);
    fs.appendFileSync(logFile, data.toString());
  });

  // Handle process events
  ffmpegProcess.on('error', (error) => {
    logger.error(`[FFmpeg ${streamKey}] Process error:`, error);
    updateStreamStatus(streamKey, 'ERROR');
  });

  ffmpegProcess.on('exit', (code, signal) => {
    logger.warn(`[FFmpeg ${streamKey}] Process exited with code ${code}, signal ${signal}`);
    processes.delete(streamKey);
    updateStreamStatus(streamKey, 'STOPPED');

    // Auto-restart if enabled
    if (code !== 0 && stream.autoRestart) {
      setTimeout(() => {
        const db = getDatabase();
        const streamData = db.prepare('SELECT * FROM streams WHERE streamKey = ?').get(streamKey) as Stream;
        if (streamData && streamData.enabled) {
          logger.info(`[FFmpeg ${streamKey}] Auto-restarting...`);
          startStream(streamData);
        }
      }, 5000);
    }
  });

  // Store process
  processes.set(streamKey, ffmpegProcess);
  const pid = ffmpegProcess.pid;

  if (!pid) {
    throw new Error('Failed to start FFmpeg process');
  }

  // Update database
  const db = getDatabase();
  db.prepare('UPDATE streams SET pid = ?, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
    .run(pid, 'RUNNING', streamKey);

  logger.info(`[FFmpeg ${streamKey}] Started with PID ${pid}`);
  return pid;
};

export const stopStream = async (streamKey: string): Promise<void> => {
  const process = processes.get(streamKey);
  if (process) {
    process.kill('SIGTERM');
    processes.delete(streamKey);
    
    const db = getDatabase();
    db.prepare('UPDATE streams SET pid = NULL, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
      .run('STOPPED', streamKey);
    
    logger.info(`[FFmpeg ${streamKey}] Stopped`);
  }
};

export const getStreamProcess = (streamKey: string): ChildProcess | undefined => {
  return processes.get(streamKey);
};

const updateStreamStatus = (streamKey: string, status: string): void => {
  const db = getDatabase();
  db.prepare('UPDATE streams SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
    .run(status, streamKey);
};
