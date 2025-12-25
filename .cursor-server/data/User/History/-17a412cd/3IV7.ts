export type InputType = 'rtmp' | 'srt';
export type OutputType = 'srt' | 'hls' | 'rtmp';
export type StreamStatus = 'IDLE' | 'WAITING_INPUT' | 'RUNNING' | 'ERROR' | 'RESTARTING' | 'STOPPED';
export type Template = 'passthrough' | '1080p' | '720p' | '480p' | 'abr';

export interface Stream {
  id: number;
  streamKey: string;
  name: string;
  enabled: boolean | number;
  inputType: InputType;
  outputTypes: OutputType[] | string;
  template: Template;
  autoRestart: boolean | number;
  srtPassphrase?: string;
  status: StreamStatus;
  pid?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StreamCreate {
  streamKey: string;
  name: string;
  enabled?: boolean;
  inputType: InputType;
  outputTypes?: OutputType[];
  template?: Template;
  autoRestart?: boolean;
  srtPassphrase?: string;
}

export interface StreamUpdate {
  name?: string;
  enabled?: boolean;
  inputType?: InputType;
  outputTypes?: OutputType[];
  template?: Template;
  autoRestart?: boolean;
  srtPassphrase?: string;
}

