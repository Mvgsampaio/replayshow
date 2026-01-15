
export type ConnectionMethod = 'device' | 'wifi' | 'bluetooth' | 'ip';

export interface Player {
  id: string;
  name: string;
  rating: number;
}

export interface Team {
  id: number;
  players: Player[];
  totalScore: number;
}

export interface ReplayClip {
  id: string;
  url: string;
  timestamp: number;
  cameraName: string;
  fileName: string;
  blob?: Blob;
}

export interface CameraState {
  id: string;
  name: string;
  isConnected: boolean;
  stream: MediaStream | string | null;
  isBuffering: boolean;
  method?: ConnectionMethod;
}

export interface AppSettings {
  autoDownload: boolean;
  bufferSeconds: number;
}
