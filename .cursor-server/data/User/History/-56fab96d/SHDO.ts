import apiClient from './axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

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
}

export interface Recording {
  filename: string;
  size: number;
  date: string;
}

export const streamsApi = {
  getAll: async (): Promise<Stream[]> => {
    const response = await axios.get<Stream[]>(`${API_URL}/streams`);
    return response.data;
  },

  getById: async (id: number): Promise<Stream> => {
    const response = await axios.get<Stream>(`${API_URL}/streams/${id}`);
    return response.data;
  },

  create: async (data: StreamCreate): Promise<Stream> => {
    const response = await axios.post<Stream>(`${API_URL}/streams`, data);
    return response.data;
  },

  update: async (id: number, data: Partial<StreamCreate>): Promise<Stream> => {
    const response = await axios.put<Stream>(`${API_URL}/streams/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await axios.delete(`${API_URL}/streams/${id}`);
  },

  start: async (id: number): Promise<{ message: string; pid: number }> => {
    const response = await axios.post(`${API_URL}/streams/${id}/start`);
    return response.data;
  },

  stop: async (id: number): Promise<{ message: string }> => {
    const response = await axios.post(`${API_URL}/streams/${id}/stop`);
    return response.data;
  },

  getStatus: async (id: number): Promise<StreamStatus> => {
    const response = await axios.get<StreamStatus>(`${API_URL}/streams/${id}/status`);
    return response.data;
  },

  getLogs: async (id: number, limit?: number): Promise<any[]> => {
    const response = await axios.get(`${API_URL}/streams/${id}/logs`, {
      params: { limit },
    });
    return response.data;
  },

  startRecording: async (id: number): Promise<{ message: string; filename: string }> => {
    const response = await axios.post(`${API_URL}/streams/${id}/record/start`);
    return response.data;
  },

  stopRecording: async (id: number): Promise<{ message: string }> => {
    const response = await axios.post(`${API_URL}/streams/${id}/record/stop`);
    return response.data;
  },

  getRecordings: async (id: number): Promise<Recording[]> => {
    const response = await axios.get(`${API_URL}/streams/${id}/recordings`);
    return response.data;
  },

  downloadRecording: async (id: number, filename: string): Promise<Blob> => {
    const response = await axios.get(`${API_URL}/streams/${id}/recordings/${filename}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  deleteRecording: async (id: number, filename: string): Promise<void> => {
    await axios.delete(`${API_URL}/streams/${id}/recordings/${filename}`);
  },
};

