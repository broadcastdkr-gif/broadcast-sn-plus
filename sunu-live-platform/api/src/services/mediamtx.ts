import { logger } from '../utils/logger';

const MEDIAMTX_METRICS_URL = process.env.MEDIAMTX_METRICS_URL || 'http://mediamtx:9997/metrics';

// Cache for MediaMTX publishing state
const publishingStateCache = new Map<string, { isPublishing: boolean; lastCheck: number }>();

// Cache TTL: 1 second
const CACHE_TTL = 1000;

/**
 * Check if a stream is currently publishing to MediaMTX
 * Uses MediaMTX metrics endpoint to detect active publishers
 */
export const isStreamPublishing = async (streamKey: string): Promise<boolean> => {
  // Check cache first
  const cached = publishingStateCache.get(streamKey);
  if (cached && Date.now() - cached.lastCheck < CACHE_TTL) {
    return cached.isPublishing;
  }

  let timeoutId: NodeJS.Timeout | undefined;
  try {
    // Create AbortController for timeout (Node.js 18 compatible)
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 2000);
    
    const response = await fetch(MEDIAMTX_METRICS_URL, {
      method: 'GET',
      headers: { 'Accept': 'text/plain' },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      logger.warn(`[MediaMTX] Metrics endpoint returned ${response.status}`);
      // Return cached value if available, otherwise false
      return cached?.isPublishing || false;
    }

    const metrics = await response.text();
    
    // Parse Prometheus metrics to find active publishers
    // MediaMTX exposes metrics like:
    // mediamtx_paths_bytes_received{id="<streamKey>", ...} <value>
    // or
    // mediamtx_paths_sources{id="<streamKey>", ...} <value>
    
    // Look for metrics indicating active publishing
    // Pattern 1: bytes_received > 0 means active input
    const bytesReceivedRegex = new RegExp(`mediamtx_paths_bytes_received[^}]*id="${streamKey}"[^}]*} (\\d+)`, 'g');
    const bytesMatch = bytesReceivedRegex.exec(metrics);
    
    if (bytesMatch) {
      const bytes = parseInt(bytesMatch[1], 10);
      const isPublishing = bytes > 0;
      
      // Update cache
      publishingStateCache.set(streamKey, {
        isPublishing,
        lastCheck: Date.now(),
      });
      
      return isPublishing;
    }
    
    // Pattern 2: Check for sources count
    const sourcesRegex = new RegExp(`mediamtx_paths_sources[^}]*id="${streamKey}"[^}]*} (\\d+)`, 'g');
    const sourcesMatch = sourcesRegex.exec(metrics);
    
    if (sourcesMatch) {
      const sources = parseInt(sourcesMatch[1], 10);
      const isPublishing = sources > 0;
      
      publishingStateCache.set(streamKey, {
        isPublishing,
        lastCheck: Date.now(),
      });
      
      return isPublishing;
    }
    
    // Pattern 3: Check for readers (if path exists, it might be publishing)
    const readersRegex = new RegExp(`mediamtx_paths_readers[^}]*id="${streamKey}"[^}]*} (\\d+)`, 'g');
    const readersMatch = readersRegex.exec(metrics);
    
    // If path exists in metrics but no bytes/sources, assume not publishing
    const pathExists = metrics.includes(`id="${streamKey}"`);
    
    const isPublishing = pathExists && (readersMatch ? parseInt(readersMatch[1], 10) > 0 : false);
    
    publishingStateCache.set(streamKey, {
      isPublishing,
      lastCheck: Date.now(),
    });
    
    return isPublishing;
    
  } catch (error: any) {
    if (timeoutId) clearTimeout(timeoutId);
    logger.error(`[MediaMTX] Error checking publishing state for ${streamKey}:`, error.message);
    
    // Return cached value if available
    if (cached) {
      return cached.isPublishing;
    }
    
    // Default to false if we can't determine
    return false;
  }
};

/**
 * Get all currently publishing streams from MediaMTX
 */
export const getAllPublishingStreams = async (): Promise<string[]> => {
  let timeoutId: NodeJS.Timeout | undefined;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 2000);
    
    const response = await fetch(MEDIAMTX_METRICS_URL, {
      method: 'GET',
      headers: { 'Accept': 'text/plain' },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      return [];
    }

    const metrics = await response.text();
    const publishingStreams: string[] = [];
    
    // Extract all stream keys that have bytes_received > 0
    const bytesRegex = /mediamtx_paths_bytes_received[^}]*id="([^"]+)"[^}]*} (\d+)/g;
    let match;
    
    while ((match = bytesRegex.exec(metrics)) !== null) {
      const streamKey = match[1];
      const bytes = parseInt(match[2], 10);
      if (bytes > 0 && !publishingStreams.includes(streamKey)) {
        publishingStreams.push(streamKey);
      }
    }
    
    return publishingStreams;
    
  } catch (error: any) {
    if (timeoutId) clearTimeout(timeoutId);
    logger.error(`[MediaMTX] Error getting all publishing streams:`, error.message);
    return [];
  }
};

/**
 * Clear cache for a specific stream
 */
export const clearStreamCache = (streamKey: string): void => {
  publishingStateCache.delete(streamKey);
};

/**
 * Clear all cache
 */
export const clearAllCache = (): void => {
  publishingStateCache.clear();
};

