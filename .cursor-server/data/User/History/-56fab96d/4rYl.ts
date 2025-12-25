import apiClient from './axios';

export interface Stream {
  id: number;
  streamKey: string;
  name: string;
  enabled: boolean;
  inputType: 'rtmp' | 'srt';
  outputTypes: string[];
  template: string;
  autoRestart: boolean;
  srtPassphrase?: string;
  status: string;
  pid?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StreamCreate {
  streamKey: string;
  name: string;
  enabled?: boolean;
  inputType: 'rtmp' | 'srt';
  outputTypes?: string[];
  template?: string;
  autoRestart?: boolean;
  srtPassphrase?: string;
}

export interface StreamStatus extends Stream {
  isRunning: boolean;
  ingestUrl: string;
  playbackUrls: Record<string, string>;
  fallbackState?: 'LIVE' | 'FALLBACK';
  recordingState?: 'RECORDING_ON' | 'RECORDING_OFF';
  mediamtxPublishing?: boolean; // MediaMTX publishing state (source of truth)
}

export interface Recording {
  filename: string;
  size: number;
  date: string;
}

export const streamsApi = {
  getAll: async (): Promise<Stream[]> => {
    const response = await apiClient.get<Stream[]>('/streams');
    return response.data;
  },

  getById: async (id: number): Promise<Stream> => {
    const response = await apiClient.get<Stream>(`/streams/${id}`);
    return response.data;
  },

  create: async (data: StreamCreate): Promise<Stream> => {
    const response = await apiClient.post<Stream>('/streams', data);
    return response.data;
  },

  update: async (id: number, data: Partial<StreamCreate>): Promise<Stream> => {
    const response = await apiClient.put<Stream>(`/streams/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/streams/${id}`);
  },

  start: async (id: number): Promise<{ message: string; pid: number }> => {
    const response = await apiClient.post(`/streams/${id}/start`);
    return response.data;
  },

  stop: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.post(`/streams/${id}/stop`);
    return response.data;
  },

  getStatus: async (id: number): Promise<StreamStatus> => {
    const response = await apiClient.get<StreamStatus>(`/streams/${id}/status`);
    return response.data;
  },

  getLogs: async (id: number, limit?: number): Promise<any[]> => {
    const response = await apiClient.get(`/streams/${id}/logs`, {
      params: { limit },
    });
    return response.data;
  },

  startRecording: async (id: number): Promise<{ message: string; filename: string }> => {
    const response = await apiClient.post(`/streams/${id}/record/start`);
    return response.data;
  },

  stopRecording: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.post(`/streams/${id}/record/stop`);
    return response.data;
  },

  getRecordings: async (id: number): Promise<Recording[]> => {
    const response = await apiClient.get(`/streams/${id}/recordings`);
    return response.data;
  },

  downloadRecording: async (id: number, filename: string): Promise<Blob> => {
    const response = await apiClient.get(`/streams/${id}/recordings/${filename}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  deleteRecording: async (id: number, filename: string): Promise<void> => {
    await apiClient.delete(`/streams/${id}/recordings/${filename}`);
  },
};

