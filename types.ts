
export enum ProcessingStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export enum BackgroundMode {
  TRANSPARENT = 'TRANSPARENT',
  WHITE = 'WHITE',
  BLACK = 'BLACK',
  BLUR = 'BLUR',
  CUSTOM = 'CUSTOM',
}

export interface ImageState {
  original: string | null; // Base64 string
  processed: string | null; // Base64 string
  mimeType: string;
  spriteSettings?: {
    action: string;
    frameCount: number;
  };
}

export interface ProcessingError {
  message: string;
  details?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  color: string;
  fontSize: number; // percentage of image height (0-100)
}

export interface ImageAdjustments {
  brightness: number; // -100 to 100 (0 default)
  contrast: number; // -100 to 100 (0 default)
  saturation: number; // -100 to 100 (0 default)
  warmth: number; // -100 to 100 (0 default)
  rotation: number; // 0, 90, 180, 270
}

export interface ShadowSettings {
  enabled: boolean;
  color: string;
  blur: number; // 0-100
  offsetX: number; // -50 to 50
  offsetY: number; // -50 to 50
  opacity: number; // 0-1
}

export interface User {
  username: string;
  email: string;
  dob: string;
  gender?: string;
  coins: number;
}

export interface Ad {
  id: string;
  title: string;
  duration: string; // Display string
  videoUrl: string;
  reward: number;
  thumbnailColor: string;
}
