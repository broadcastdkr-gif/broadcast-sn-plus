import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger';
import { Stream, Template } from '../types/stream';
import { getDatabase } from '../database';

const MEDIAMTX_RTMP_URL = process.env.MEDIAMTX_RTMP_URL || 'rtmp://mediamtx:1935';
const MEDIAMTX_SRT_URL = process.env.MEDIAMTX_SRT_URL || 'srt://mediamtx:6000';
const HLS_OUTPUT_DIR = process.env.HLS_OUTPUT_DIR || '/data/hls';
const FALLBACK_DIR = process.env.FALLBACK_DIR || '/data/fallback';
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'fallback.mp4');

// FFmpeg process map
const processes = new Map<string, ChildProcess>();

// Fallback state tracking
const fallbackStates = new Map<string, 'LIVE' | 'FALLBACK'>();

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

/**
 * Initialize fallback directory and check for fallback file
 */
export const initFallback = (): void => {
  if (!fs.existsSync(FALLBACK_DIR)) {
    fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    logger.info(`[Fallback] Created directory: ${FALLBACK_DIR}`);
  }

  if (!fs.existsSync(FALLBACK_FILE)) {
    logger.warn(`[Fallback] Fallback file not found: ${FALLBACK_FILE}`);
    logger.warn(`[Fallback] Streams will continue without fallback until file is added`);
  } else {
    logger.info(`[Fallback] Fallback file ready: ${FALLBACK_FILE}`);
  }
};

/**
 * Build FFmpeg command with fallback support
 * Uses FFmpeg's fallback mechanism: if primary input fails, automatically switches to secondary
 */
const buildFFmpegCommand = (
  stream: Stream,
  inputUrl: string,
  hlsDir: string
): string[] => {
  const args: string[] = [];
  const outputTypes = Array.isArray(stream.outputTypes) 
    ? stream.outputTypes 
    : JSON.parse(stream.outputTypes as string);

  // Check if fallback file exists
  const hasFallback = fs.existsSync(FALLBACK_FILE);

  if (hasFallback) {
    // Use FFmpeg's fallback mechanism with multiple inputs
    // Primary input: live stream
    // Secondary input: fallback file (looped)
    args.push(
      '-i', inputUrl,  // Primary input (live)
      '-stream_loop', '-1',  // Loop fallback infinitely
      '-i', FALLBACK_FILE,  // Secondary input (fallback)
      '-map', '0:v:0?', '-map', '0:a:0?',  // Try to map primary input
      '-map', '1:v:0', '-map', '1:a:0?',  // Fallback to secondary if primary fails
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-c:a', 'aac',
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '5',
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(hlsDir, 'segment_%03d.ts'),
      '-hls_flags', 'program_date_time',
      '-hls_flags', 'independent_segments',
      path.join(hlsDir, 'index.m3u8')
    );

    // Add reconnect options for live input
    args.unshift(
      '-reconnect', '1',
      '-reconnect_at_eof', '1',
      '-reconnect_streamed', '1',
      '-reconnect_delay_max', '2',
      '-fflags', 'nobuffer',
      '-flags', 'low_delay',
      '-strict', 'experimental'
    );
  } else {
    // No fallback - use original logic
    args.push(
      '-i', inputUrl,
      '-reconnect', '1',
      '-reconnect_at_eof', '1',
      '-reconnect_streamed', '1',
      '-reconnect_delay_max', '2',
      '-fflags', 'nobuffer',
      '-flags', 'low_delay',
      '-strict', 'experimental'
    );
  }

  // Add template encoding if not using fallback or if template is not passthrough
  if (!hasFallback || stream.template !== 'passthrough') {
    if (stream.template === 'abr') {
      // ABR: Generate 720p and 480p using filter_complex
      if (hasFallback) {
        // With fallback, we need to handle both inputs
        args.push(
          '-filter_complex',
          `[0:v]split=2[v1][v2];[v1]scale=1280:720[v720];[v2]scale=854:480[v480]`
        );
      } else {
        args.push(
          '-filter_complex',
          `[0:v]split=2[v1][v2];[v1]scale=1280:720[v720];[v2]scale=854:480[v480]`
        );
      }
    } else {
      const templateArgs = templates[stream.template];
      if (templateArgs && !hasFallback) {
        args.push(...templateArgs);
      } else if (hasFallback && stream.template !== 'passthrough') {
        // Apply template encoding even with fallback
        const templateArgs = templates[stream.template];
        args.push(...templateArgs.filter(arg => !arg.startsWith('-c')));
      }
    }
  }

  // Build outputs array
  const outputs: string[] = [];

  // Add HLS output if needed
  if (outputTypes.includes('hls')) {
    if (!hasFallback) {
      // Original HLS output logic
      outputs.push(
        '-f', 'hls',
        '-hls_time', '2',
        '-hls_list_size', '5',
        '-hls_flags', 'delete_segments',
        '-hls_segment_filename', path.join(hlsDir, 'segment_%03d.ts'),
        path.join(hlsDir, 'index.m3u8')
      );
    }
    // If hasFallback, HLS output is already added above
  }

  // Add SRT output if needed
  if (outputTypes.includes('srt')) {
    outputs.push(
      '-c', 'copy',
      '-f', 'mpegts',
      `srt://mediamtx:7000/${stream.streamKey}?streamid=publish:${stream.streamKey}`
    );
  }

  // Add RTMP output if needed
  if (outputTypes.includes('rtmp')) {
    outputs.push(
      '-c', 'copy',
      '-f', 'flv',
      `rtmp://mediamtx:1935/republish/${stream.streamKey}`
    );
  }

  // If no outputs specified and no fallback, default to HLS
  if (outputs.length === 0 && !hasFallback) {
    outputs.push(
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '5',
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(hlsDir, 'segment_%03d.ts'),
      path.join(hlsDir, 'index.m3u8')
    );
  }

  if (outputs.length > 0 && !hasFallback) {
    args.push(...outputs);
  }

  return args;
};

export const startStream = async (stream: Stream): Promise<number> => {
  const streamKey = stream.streamKey;
  
  // Stop existing process if any
  await stopStream(streamKey);

  // Initialize fallback on first stream start
  if (processes.size === 0) {
    initFallback();
  }

  // Create HLS output directory
  const hlsDir = path.join(HLS_OUTPUT_DIR, streamKey);
  if (!fs.existsSync(hlsDir)) {
    fs.mkdirSync(hlsDir, { recursive: true });
  }

  // Build input URL
  const inputUrl = stream.inputType === 'rtmp'
    ? `${MEDIAMTX_RTMP_URL}/${streamKey}`
    : `${MEDIAMTX_SRT_URL}?streamid=publish:${streamKey}${stream.srtPassphrase ? `&passphrase=${stream.srtPassphrase}` : ''}`;

  // Build FFmpeg command with fallback support
  const args = buildFFmpegCommand(stream, inputUrl, hlsDir);

  // Initialize fallback state
  fallbackStates.set(streamKey, 'LIVE');

  // Log file
  const logFile = path.join(process.env.LOGS_DIR || '/data/logs', `ffmpeg_${streamKey}.log`);

  // Spawn FFmpeg process
  const ffmpegProcess = spawn('ffmpeg', args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Log output and monitor for fallback state changes
  let lastPacketTime = Date.now();
  let isInFallback = false;

  ffmpegProcess.stdout.on('data', (data) => {
    const output = data.toString();
    logger.info(`[FFmpeg ${streamKey}] ${output}`);
    fs.appendFileSync(logFile, output);
    lastPacketTime = Date.now();
    
    // Check if we're receiving data from primary input
    if (isInFallback && output.includes('Input #0')) {
      // Switched back to live
      isInFallback = false;
      fallbackStates.set(streamKey, 'LIVE');
      logger.info(`[FFmpeg ${streamKey}] State changed: FALLBACK → LIVE`);
    }
  });

  ffmpegProcess.stderr.on('data', (data) => {
    const output = data.toString();
    logger.error(`[FFmpeg ${streamKey}] ${output}`);
    fs.appendFileSync(logFile, output);
    
    // Monitor for input errors that trigger fallback
    if (output.includes('Connection refused') || 
        output.includes('No route to host') ||
        output.includes('Input/output error')) {
      const timeSinceLastPacket = Date.now() - lastPacketTime;
      if (timeSinceLastPacket > 5000 && !isInFallback) {
        isInFallback = true;
        fallbackStates.set(streamKey, 'FALLBACK');
        logger.warn(`[FFmpeg ${streamKey}] State changed: LIVE → FALLBACK (input lost for ${timeSinceLastPacket}ms)`);
      }
    }
  });

  // Watchdog timer: check every 5 seconds if we're receiving packets
  const watchdogInterval = setInterval(() => {
    const timeSinceLastPacket = Date.now() - lastPacketTime;
    const currentState = fallbackStates.get(streamKey);
    
    if (timeSinceLastPacket > 5000 && currentState === 'LIVE') {
      // No packets for 5 seconds - switch to fallback
      isInFallback = true;
      fallbackStates.set(streamKey, 'FALLBACK');
      logger.warn(`[FFmpeg ${streamKey}] State changed: LIVE → FALLBACK (no packets for ${timeSinceLastPacket}ms)`);
    } else if (timeSinceLastPacket < 1000 && currentState === 'FALLBACK') {
      // Receiving packets again - switch back to live
      isInFallback = false;
      fallbackStates.set(streamKey, 'LIVE');
      logger.info(`[FFmpeg ${streamKey}] State changed: FALLBACK → LIVE (signal restored)`);
    }
  }, 5000);

  // Handle process events
  ffmpegProcess.on('error', (error) => {
    clearInterval(watchdogInterval);
    logger.error(`[FFmpeg ${streamKey}] Process error:`, error);
    updateStreamStatus(streamKey, 'ERROR');
  });

  ffmpegProcess.on('exit', (code, signal) => {
    clearInterval(watchdogInterval);
    fallbackStates.delete(streamKey);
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
    clearInterval(watchdogInterval);
    throw new Error('Failed to start FFmpeg process');
  }

  // Update database
  const db = getDatabase();
  db.prepare('UPDATE streams SET pid = ?, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
    .run(pid, 'RUNNING', streamKey);

  logger.info(`[FFmpeg ${streamKey}] Started with PID ${pid}${fs.existsSync(FALLBACK_FILE) ? ' (with fallback)' : ''}`);
  return pid;
};

export const stopStream = async (streamKey: string): Promise<void> => {
  const process = processes.get(streamKey);
  if (process) {
    process.kill('SIGTERM');
    processes.delete(streamKey);
    fallbackStates.delete(streamKey);
    
    const db = getDatabase();
    db.prepare('UPDATE streams SET pid = NULL, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
      .run('STOPPED', streamKey);
    
    logger.info(`[FFmpeg ${streamKey}] Stopped`);
  }
};

export const getStreamProcess = (streamKey: string): ChildProcess | undefined => {
  return processes.get(streamKey);
};

export const getFallbackState = (streamKey: string): 'LIVE' | 'FALLBACK' | null => {
  return fallbackStates.get(streamKey) || null;
};

const updateStreamStatus = (streamKey: string, status: string): void => {
  const db = getDatabase();
  db.prepare('UPDATE streams SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
    .run(status, streamKey);
};
