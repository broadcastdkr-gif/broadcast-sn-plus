import { Stream, InputType } from '../types/stream';

const DOMAIN = process.env.DOMAIN || 'sunu-live.broadcastsnplus.com';
const MEDIAMTX_RTMP_URL = process.env.MEDIAMTX_RTMP_URL || 'rtmp://mediamtx:1935';
const MEDIAMTX_SRT_URL = process.env.MEDIAMTX_SRT_URL || 'srt://mediamtx:6000';

export const getIngestUrl = (stream: Stream): string => {
  if (stream.inputType === 'rtmp') {
    return `${MEDIAMTX_RTMP_URL}/${stream.streamKey}`;
  } else {
    // SRT
    const baseUrl = `${MEDIAMTX_SRT_URL}?streamid=publish:${stream.streamKey}`;
    return stream.srtPassphrase ? `${baseUrl}&passphrase=${stream.srtPassphrase}` : baseUrl;
  }
};

export const getPlaybackUrls = (stream: Stream): Record<string, string> => {
  const urls: Record<string, string> = {};
  const streamKey = stream.streamKey;

  // Parse outputTypes if it's a string (from database)
  const outputTypes = Array.isArray(stream.outputTypes) 
    ? stream.outputTypes 
    : JSON.parse(stream.outputTypes as string);

  if (outputTypes.includes('hls')) {
    urls.hls = `https://${DOMAIN}/hls/${streamKey}/index.m3u8`;
    if (stream.template === 'abr') {
      urls.hls_720p = `https://${DOMAIN}/hls/${streamKey}/720p.m3u8`;
      urls.hls_480p = `https://${DOMAIN}/hls/${streamKey}/480p.m3u8`;
    }
  }

  if (outputTypes.includes('srt')) {
    urls.srt = `srt://${DOMAIN}:7000/${streamKey}?streamid=play:${streamKey}`;
  }

  if (outputTypes.includes('rtmp')) {
    urls.rtmp = `rtmp://${DOMAIN}:1935/republish/${streamKey}`;
  }

  return urls;
};

