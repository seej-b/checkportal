export type ToneChannel = 'left' | 'right' | 'center' | 'alternate';

export interface ToneConfig {
  frequencyHz: number;
  channel: ToneChannel;
}

export interface VuLevel {
  value: number;
  muted: boolean;
}

export type MuteTestStatus = 'idle' | 'listening' | 'pass' | 'fail';

export type BajaBrand = 'logitech' | 'jabra' | 'plantronics' | 'genericas';

export interface BajaSuccess {
  ok: true;
  message: string;
}

export interface BajaFailure {
  ok: false;
  message: string;
}

export type BajaResult = BajaSuccess | BajaFailure;
