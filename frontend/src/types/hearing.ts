export type SoundAlertSeverity = 'info' | 'warning' | 'critical';

export type CaptionSizePreset = 'md' | 'lg' | 'xl';

export interface SoundEvent {
  event_id: string;
  label: string;
  severity: SoundAlertSeverity;
  confidence: number;
  should_vibrate: boolean;
}

export interface HearingTranscribeResponse {
  transcript: string;
  language: string;
  sound_events: SoundEvent[];
  rms_db: number;
  peak_db: number;
  engines_used: string[];
}

export interface CaptionEntry {
  id: string;
  text: string;
  timestamp: string;
  soundEvents: SoundEvent[];
}
