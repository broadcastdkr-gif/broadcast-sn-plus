import { Router, Request, Response } from 'express';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';
import { processes } from '../services/ffmpeg';
import http from 'http';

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

/**
 * VPS Metrics endpoint
 * Retrieves system metrics from Prometheus (CPU, RAM, Disk, Network)
 */
systemRouter.get('/vps', async (req: Request, res: Response) => {
  try {
    const prometheusUrl = process.env.PROMETHEUS_URL || 'http://prometheus:9090';
    
    // PromQL queries for system metrics
    const queries = {
      cpu: '100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
      memory: 'node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes',
      memoryTotal: 'node_memory_MemTotal_bytes',
      diskUsed: 'node_filesystem_size_bytes{mountpoint="/"} - node_filesystem_avail_bytes{mountpoint="/"}',
      diskTotal: 'node_filesystem_size_bytes{mountpoint="/"}',
      networkRx: 'sum(rate(node_network_receive_bytes_total{device!="lo"}[5m]))',
      networkTx: 'sum(rate(node_network_transmit_bytes_total{device!="lo"}[5m]))',
      load1: 'node_load1',
      load5: 'node_load5',
      load15: 'node_load15',
    };

    const metrics: any = {
      timestamp: new Date().toISOString(),
      cpu: { usage: 0, cores: 0 },
      memory: { used: 0, total: 0, percentage: 0 },
      disk: { used: 0, total: 0, percentage: 0 },
      network: { rx: 0, tx: 0 },
      load: { load1: 0, load5: 0, load15: 0 },
    };

    // Helper function to query Prometheus
    const queryPrometheus = (query: string): Promise<any> => {
      return new Promise((resolve, reject) => {
        const url = `${prometheusUrl}/api/v1/query?query=${encodeURIComponent(query)}`;
        const urlObj = new URL(url);
        
        const options = {
          hostname: urlObj.hostname,
          port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : urlObj.hostname === 'prometheus' ? 9090 : 80),
          path: urlObj.pathname + urlObj.search,
          method: 'GET',
          timeout: 5000,
        };

        const req = http.request(options, (res: any) => {
          let data = '';
          res.on('data', (chunk: Buffer) => {
            data += chunk.toString();
          });
          res.on('end', () => {
            try {
              const result = JSON.parse(data);
              if (result.status === 'success' && result.data?.result?.length > 0) {
                resolve(result.data.result[0].value[1]);
              } else {
                resolve('0');
              }
            } catch (error) {
              reject(error);
            }
          });
        });

        req.on('error', reject);
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Request timeout'));
        });
        req.end();
      });
    };

    // Query all metrics in parallel
    try {
      const [
        cpuUsage,
        memoryUsed,
        memoryTotal,
        diskUsed,
        diskTotal,
        networkRx,
        networkTx,
        load1,
        load5,
        load15,
      ] = await Promise.allSettled([
        queryPrometheus(queries.cpu),
        queryPrometheus(queries.memory),
        queryPrometheus(queries.memoryTotal),
        queryPrometheus(queries.diskUsed),
        queryPrometheus(queries.diskTotal),
        queryPrometheus(queries.networkRx),
        queryPrometheus(queries.networkTx),
        queryPrometheus(queries.load1),
        queryPrometheus(queries.load5),
        queryPrometheus(queries.load15),
      ]);

      // CPU
      if (cpuUsage.status === 'fulfilled') {
        metrics.cpu.usage = parseFloat(cpuUsage.value) || 0;
      }

      // Memory
      if (memoryUsed.status === 'fulfilled' && memoryTotal.status === 'fulfilled') {
        const used = parseFloat(memoryUsed.value) || 0;
        const total = parseFloat(memoryTotal.value) || 1;
        metrics.memory.used = used;
        metrics.memory.total = total;
        metrics.memory.percentage = (used / total) * 100;
      }

      // Disk
      if (diskUsed.status === 'fulfilled' && diskTotal.status === 'fulfilled') {
        const used = parseFloat(diskUsed.value) || 0;
        const total = parseFloat(diskTotal.value) || 1;
        metrics.disk.used = used;
        metrics.disk.total = total;
        metrics.disk.percentage = (used / total) * 100;
      }

      // Network
      if (networkRx.status === 'fulfilled') {
        metrics.network.rx = parseFloat(networkRx.value) || 0;
      }
      if (networkTx.status === 'fulfilled') {
        metrics.network.tx = parseFloat(networkTx.value) || 0;
      }

      // Load
      if (load1.status === 'fulfilled') {
        metrics.load.load1 = parseFloat(load1.value) || 0;
      }
      if (load5.status === 'fulfilled') {
        metrics.load.load5 = parseFloat(load5.value) || 0;
      }
      if (load15.status === 'fulfilled') {
        metrics.load.load15 = parseFloat(load15.value) || 0;
      }

      res.json(metrics);
    } catch (error: any) {
      logger.warn('Error querying Prometheus, returning default values:', error.message);
      // Return default values if Prometheus is unavailable
      res.json(metrics);
    }
  } catch (error: any) {
    logger.error('VPS metrics error:', error);
    res.status(500).json({
      error: 'Failed to fetch VPS metrics',
      message: error.message,
    });
  }
});

