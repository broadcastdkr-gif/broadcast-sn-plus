import { Router, Request, Response } from 'express';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';
import { getStreamProcess } from '../services/ffmpeg';
import { processes } from '../services/ffmpeg';

export const systemRouter = Router();

/**
 * System health check endpoint
 * Checks:
 * - MediaMTX port availability
 * - Recent HLS segments
 * - Active FFmpeg processes
 */
systemRouter.get('/health', async (req: Request, res: Response) => {
  try {
    const health: {
      status: 'healthy' | 'degraded' | 'unhealthy';
      timestamp: string;
      checks: {
        mediamtx: { status: 'ok' | 'error'; message?: string };
        hls: { status: 'ok' | 'warning' | 'error'; message?: string; recentSegments?: number };
        ffmpeg: { status: 'ok' | 'warning' | 'error'; message?: string; activeProcesses?: number };
      };
    } = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {
        mediamtx: { status: 'error' },
        hls: { status: 'error' },
        ffmpeg: { status: 'error' },
      },
    };

    // Check MediaMTX port (9997 metrics endpoint)
    try {
      const http = require('http');
      const mediamtxCheck = new Promise<boolean>((resolve) => {
        const req = http.get('http://mediamtx:9997/metrics', { timeout: 2000 }, (res: any) => {
          resolve(res.statusCode === 200 || res.statusCode === 401); // 401 is OK (auth error means server is up)
        });
        req.on('error', () => resolve(false));
        req.on('timeout', () => {
          req.destroy();
          resolve(false);
        });
      });

      const mediamtxOk = await mediamtxCheck;
      if (mediamtxOk) {
        health.checks.mediamtx = { status: 'ok', message: 'MediaMTX metrics endpoint accessible' };
      } else {
        health.checks.mediamtx = { status: 'error', message: 'MediaMTX metrics endpoint not accessible' };
        health.status = 'unhealthy';
      }
    } catch (error: any) {
      health.checks.mediamtx = { status: 'error', message: error.message };
      health.status = 'unhealthy';
    }

    // Check HLS segments (look for recent segments in the last 30 seconds)
    try {
      const hlsDir = process.env.HLS_OUTPUT_DIR || '/data/hls';
      if (!fs.existsSync(hlsDir)) {
        health.checks.hls = { status: 'warning', message: 'HLS directory does not exist' };
        if (health.status === 'healthy') health.status = 'degraded';
      } else {
        const streams = fs.readdirSync(hlsDir, { withFileTypes: true })
          .filter(dirent => dirent.isDirectory())
          .map(dirent => dirent.name);

        let recentSegmentsCount = 0;
        const now = Date.now();
        const maxAge = 30 * 1000; // 30 seconds

        for (const streamKey of streams) {
          const streamDir = path.join(hlsDir, streamKey);
          try {
            const files = fs.readdirSync(streamDir);
            const segments = files.filter(f => f.endsWith('.ts'));
            
            for (const segment of segments) {
              const segmentPath = path.join(streamDir, segment);
              const stats = fs.statSync(segmentPath);
              const age = now - stats.mtime.getTime();
              
              if (age < maxAge) {
                recentSegmentsCount++;
              }
            }
          } catch (error) {
            // Stream directory might be empty or inaccessible
          }
        }

        if (recentSegmentsCount > 0) {
          health.checks.hls = {
            status: 'ok',
            message: 'Recent HLS segments found',
            recentSegments: recentSegmentsCount,
          };
        } else if (streams.length > 0) {
          health.checks.hls = {
            status: 'warning',
            message: 'HLS directory exists but no recent segments',
            recentSegments: 0,
          };
          if (health.status === 'healthy') health.status = 'degraded';
        } else {
          health.checks.hls = {
            status: 'warning',
            message: 'No active streams',
            recentSegments: 0,
          };
          // No streams is not necessarily unhealthy
        }
      }
    } catch (error: any) {
      health.checks.hls = { status: 'error', message: error.message };
      if (health.status === 'healthy') health.status = 'degraded';
    }

    // Check FFmpeg processes
    try {
      // Access the processes map from ffmpeg service
      // We need to export it or use a getter function
      const activeProcesses = processes.size;
      
      // Also check if processes are actually running
      let runningProcesses = 0;
      for (const [streamKey, process] of processes.entries()) {
        if (process && !process.killed && process.exitCode === null) {
          runningProcesses++;
        }
      }

      if (runningProcesses > 0) {
        health.checks.ffmpeg = {
          status: 'ok',
          message: `${runningProcesses} FFmpeg process(es) running`,
          activeProcesses: runningProcesses,
        };
      } else if (activeProcesses > 0) {
        health.checks.ffmpeg = {
          status: 'warning',
          message: `${activeProcesses} FFmpeg process(es) registered but not running`,
          activeProcesses: activeProcesses,
        };
        if (health.status === 'healthy') health.status = 'degraded';
      } else {
        health.checks.ffmpeg = {
          status: 'warning',
          message: 'No active FFmpeg processes',
          activeProcesses: 0,
        };
        // No processes is not necessarily unhealthy (no streams running)
      }
    } catch (error: any) {
      health.checks.ffmpeg = { status: 'error', message: error.message };
      if (health.status === 'healthy') health.status = 'degraded';
    }

    // Determine final status
    const hasErrors = Object.values(health.checks).some(check => check.status === 'error');
    if (hasErrors && health.status === 'healthy') {
      health.status = 'unhealthy';
    }

    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (error: any) {
    logger.error('Health check error:', error);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message,
    });
  }
});

