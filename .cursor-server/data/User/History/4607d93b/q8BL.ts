import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger';
import { Stream, Template } from '../types/stream';
import { getDatabase } from '../database';
import { isStreamPublishing } from './mediamtx';

const MEDIAMTX_RTMP_URL = process.env.MEDIAMTX_RTMP_URL || 'rtmp://mediamtx:1935';
const MEDIAMTX_SRT_URL = process.env.MEDIAMTX_SRT_URL || 'srt://mediamtx:6000';
const HLS_OUTPUT_DIR = process.env.HLS_OUTPUT_DIR || '/data/hls';
const FALLBACK_DIR = process.env.FALLBACK_DIR || '/data/fallback';
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'fallback.mp4');

// FFmpeg process map
export const processes = new Map<string, ChildProcess>();

// Watchdog intervals map (for cleanup on stop)
const watchdogIntervals = new Map<string, NodeJS.Timeout>();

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
 * Uses a simpler approach: if fallback exists, we'll monitor and switch
 */
const buildFFmpegCommand = (
  stream: Stream,
  inputUrl: string,
  hlsDir: string,
  useFallback: boolean = false
): string[] => {
  const args: string[] = [];
  const outputTypes = Array.isArray(stream.outputTypes) 
    ? stream.outputTypes 
    : JSON.parse(stream.outputTypes as string);

  if (useFallback && fs.existsSync(FALLBACK_FILE)) {
    // Use fallback file as input (looped)
    args.push(
      '-stream_loop', '-1',  // Loop infinitely
      '-i', FALLBACK_FILE,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-c:a', 'aac',
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '5',
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(hlsDir, 'segment_%03d.ts'),
      path.join(hlsDir, 'index.m3u8')
    );
  } else {
    // Use live input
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
  }

  return args;
};

/**
 * Check if live input is available
 */
const checkInputAvailable = async (inputUrl: string): Promise<boolean> => {
  return new Promise((resolve) => {
    // Use ffprobe to quickly check if input is available
    const probe = spawn('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      inputUrl
    ], {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 3000
    });

    let hasOutput = false;
    probe.stdout.on('data', () => {
      hasOutput = true;
    });

    probe.on('close', (code) => {
      resolve(code === 0 && hasOutput);
    });

    probe.on('error', () => {
      resolve(false);
    });

    // Timeout after 3 seconds
    setTimeout(() => {
      probe.kill();
      resolve(false);
    }, 3000);
  });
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

  // Check if input is available and if fallback should be used
  const hasFallback = fs.existsSync(FALLBACK_FILE);
  let useFallback = false;

  // For SRT, we start with live input and let the watchdog handle fallback
  // For RTMP, we can check availability first
  if (hasFallback && stream.inputType === 'rtmp') {
    const inputAvailable = await checkInputAvailable(inputUrl);
    if (!inputAvailable) {
      useFallback = true;
      logger.warn(`[FFmpeg ${streamKey}] RTMP input not available, starting with fallback`);
    }
  }
  // For SRT, always start with live input - the watchdog will switch to fallback if needed
  // This is because SRT connections can take time to establish and ffprobe may fail

  // Build FFmpeg command
  const args = buildFFmpegCommand(stream, inputUrl, hlsDir, useFallback);

  // Initialize fallback state
  fallbackStates.set(streamKey, useFallback ? 'FALLBACK' : 'LIVE');

  // Log file
  const logFile = path.join(process.env.LOGS_DIR || '/data/logs', `ffmpeg_${streamKey}.log`);

  // Spawn FFmpeg process
  const ffmpegProcess = spawn('ffmpeg', args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Log output and monitor for fallback state changes
  let lastPacketTime = Date.now();
  let isInFallback = useFallback;
  let reconnectAttempts = 0;
  const maxReconnectAttempts = 3;
  let lastFrameTime = Date.now();
  let lastSpeed = 0;
  const inputType = stream.inputType; // Store for watchdog

  ffmpegProcess.stdout.on('data', (data) => {
    const output = data.toString();
    logger.info(`[FFmpeg ${streamKey}] ${output}`);
    fs.appendFileSync(logFile, output);
    lastPacketTime = Date.now();
  });

  ffmpegProcess.stderr.on('data', (data) => {
    const output = data.toString();
    logger.error(`[FFmpeg ${streamKey}] ${output}`);
    fs.appendFileSync(logFile, output);
    
    // Detect frames from FFmpeg output
    // Format: frame=12345 fps=30 q=23.0 size=... time=... bitrate=... speed=1.0x
    const frameMatch = output.match(/frame=\s*(\d+).*?speed=\s*([\d.]+)x/);
    if (frameMatch) {
      lastPacketTime = Date.now();
      lastFrameTime = Date.now();
      const speed = parseFloat(frameMatch[2]);
      lastSpeed = speed;
      
      // If we're in FALLBACK mode but receiving frames at ~1.0x speed, we're actually getting live input
      // Fallback video plays at much higher speed (6-7x) when looped
      if (isInFallback && speed >= 0.8 && speed <= 1.5) {
        logger.info(`[FFmpeg ${streamKey}] Detected live input (speed=${speed}x) while in FALLBACK mode`);
        // This will be handled by the watchdog
      }
    }
  });

  // Watchdog timer: check every 5 seconds if we're receiving packets
  const watchdogInterval = setInterval(async () => {
    if (!hasFallback || !fs.existsSync(FALLBACK_FILE)) {
      return; // No fallback available
    }

    const timeSinceLastPacket = Date.now() - lastPacketTime;
    const timeSinceLastFrame = Date.now() - lastFrameTime;
    const currentState = fallbackStates.get(streamKey);
    
    // If we're in LIVE mode and no packets, switch to fallback
    // Wait longer for SRT connections (15s) vs RTMP (8s)
    const timeout = inputType === 'srt' ? 15000 : 8000;
    if (timeSinceLastPacket > timeout && currentState === 'LIVE' && !isInFallback) {
      logger.warn(`[FFmpeg ${streamKey}] No packets for ${Math.round(timeSinceLastPacket / 1000)}s, switching to FALLBACK`);
      fallbackStates.set(streamKey, 'FALLBACK');
      
      // Stop current process gracefully
      ffmpegProcess.kill('SIGTERM');
      clearInterval(watchdogInterval);
      watchdogIntervals.delete(streamKey);
      
      // Wait a bit then restart with fallback
      setTimeout(async () => {
        try {
          const db = getDatabase();
          const streamData = db.prepare('SELECT * FROM streams WHERE streamKey = ?').get(streamKey) as Stream;
          if (streamData && streamData.enabled) {
            logger.info(`[FFmpeg ${streamKey}] LIVE → FALLBACK: Restarting with fallback video`);
            await startStream(streamData);
          }
        } catch (error) {
          logger.error(`[FFmpeg ${streamKey}] Failed to restart with fallback:`, error);
        }
      }, 2000);
      return;
    }
    
    // If we're in FALLBACK mode, check if we're actually receiving live input
    // Live input has speed ~1.0x, fallback video loops at 6-7x speed
    if (currentState === 'FALLBACK' && isInFallback && reconnectAttempts < maxReconnectAttempts) {
      // Check if we received frames recently and at live speed
      const hasRecentFrames = timeSinceLastFrame < 10000; // Within last 10 seconds
      const isLiveSpeed = lastSpeed >= 0.8 && lastSpeed <= 1.5;
      
      if (hasRecentFrames && isLiveSpeed) {
        logger.info(`[FFmpeg ${streamKey}] Detected live input (speed=${lastSpeed}x), switching from FALLBACK to LIVE`);
        fallbackStates.set(streamKey, 'LIVE');
        
        // Stop current process gracefully
        ffmpegProcess.kill('SIGTERM');
        clearInterval(watchdogInterval);
        watchdogIntervals.delete(streamKey);
        
        // Wait a bit then restart with live input
        setTimeout(async () => {
          try {
            const db = getDatabase();
            const streamData = db.prepare('SELECT * FROM streams WHERE streamKey = ?').get(streamKey) as Stream;
            if (streamData && streamData.enabled) {
              reconnectAttempts = 0;
              logger.info(`[FFmpeg ${streamKey}] FALLBACK → LIVE: Restarting with live input`);
              await startStream(streamData);
            }
          } catch (error) {
            logger.error(`[FFmpeg ${streamKey}] Failed to restart with live input:`, error);
            reconnectAttempts++;
          }
        }, 2000);
        return;
      }
      
      // Also check with ffprobe as backup
      const inputAvailable = await checkInputAvailable(inputUrl);
      if (inputAvailable) {
        logger.info(`[FFmpeg ${streamKey}] Live input available (ffprobe check), switching from FALLBACK to LIVE`);
        fallbackStates.set(streamKey, 'LIVE');
        
        // Stop current process gracefully
        ffmpegProcess.kill('SIGTERM');
        clearInterval(watchdogInterval);
        watchdogIntervals.delete(streamKey);
        
        // Wait a bit then restart with live input
        setTimeout(async () => {
          try {
            const db = getDatabase();
            const streamData = db.prepare('SELECT * FROM streams WHERE streamKey = ?').get(streamKey) as Stream;
            if (streamData && streamData.enabled) {
              reconnectAttempts = 0;
              logger.info(`[FFmpeg ${streamKey}] FALLBACK → LIVE: Restarting with live input`);
              await startStream(streamData);
            }
          } catch (error) {
            logger.error(`[FFmpeg ${streamKey}] Failed to restart with live input:`, error);
            reconnectAttempts++;
          }
        }, 2000);
      }
    }
  }, 5000);
  
  // Store watchdog interval for cleanup
  watchdogIntervals.set(streamKey, watchdogInterval);

  // Handle process events
  ffmpegProcess.on('error', (error) => {
    const interval = watchdogIntervals.get(streamKey);
    if (interval) {
      clearInterval(interval);
      watchdogIntervals.delete(streamKey);
    }
    logger.error(`[FFmpeg ${streamKey}] Process error:`, error);
    updateStreamStatus(streamKey, 'ERROR');
  });

  ffmpegProcess.on('exit', (code, signal) => {
    const interval = watchdogIntervals.get(streamKey);
    if (interval) {
      clearInterval(interval);
      watchdogIntervals.delete(streamKey);
    }
    
    // Only update state if it's not a controlled restart
    if (code !== 0 && signal !== 'SIGTERM') {
      fallbackStates.delete(streamKey);
      logger.warn(`[FFmpeg ${streamKey}] Process exited with code ${code}, signal ${signal}`);
      processes.delete(streamKey);
      updateStreamStatus(streamKey, 'STOPPED');

      // Auto-restart if enabled
      if (stream.autoRestart) {
        setTimeout(() => {
          const db = getDatabase();
          const streamData = db.prepare('SELECT * FROM streams WHERE streamKey = ?').get(streamKey) as Stream;
          if (streamData && streamData.enabled) {
            logger.info(`[FFmpeg ${streamKey}] Auto-restarting...`);
            startStream(streamData);
          }
        }, 5000);
      }
    }
  });

  // Store process
  processes.set(streamKey, ffmpegProcess);
  const pid = ffmpegProcess.pid;

  if (!pid) {
    const interval = watchdogIntervals.get(streamKey);
    if (interval) {
      clearInterval(interval);
      watchdogIntervals.delete(streamKey);
    }
    throw new Error('Failed to start FFmpeg process');
  }

  // Update database
  const db = getDatabase();
  db.prepare('UPDATE streams SET pid = ?, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
    .run(pid, 'RUNNING', streamKey);

  logger.info(`[FFmpeg ${streamKey}] Started with PID ${pid}${useFallback ? ' (FALLBACK mode)' : ' (LIVE mode)'}${hasFallback ? ' (fallback available)' : ''}`);
  return pid;
};

export const stopStream = async (streamKey: string): Promise<void> => {
  // Clear watchdog interval first to prevent auto-restart
  const interval = watchdogIntervals.get(streamKey);
  if (interval) {
    clearInterval(interval);
    watchdogIntervals.delete(streamKey);
  }
  
  const process = processes.get(streamKey);
  if (process) {
    // Kill the process
    process.kill('SIGTERM');
    processes.delete(streamKey);
    fallbackStates.delete(streamKey);
    
    // Wait a bit for graceful shutdown
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Force kill if still running
    if (!process.killed) {
      process.kill('SIGKILL');
    }
    
    const db = getDatabase();
    db.prepare('UPDATE streams SET pid = NULL, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
      .run('STOPPED', streamKey);
    
    logger.info(`[FFmpeg ${streamKey}] Stopped`);
  } else {
    // Even if no process, update status and clean up
    const db = getDatabase();
    db.prepare('UPDATE streams SET pid = NULL, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE streamKey = ?')
      .run('STOPPED', streamKey);
    fallbackStates.delete(streamKey);
    logger.info(`[FFmpeg ${streamKey}] Stopped (no process found)`);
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
