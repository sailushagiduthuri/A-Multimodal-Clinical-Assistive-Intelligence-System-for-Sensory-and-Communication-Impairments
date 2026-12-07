export type ISLCategory = 'Greetings' | 'Daily Needs' | 'Emergency' | 'Numbers';

export type SignTabMode = 'text' | 'speech' | 'recognize' | 'library';

export interface ISLSignDemo {
  sign_id: string;
  gloss: string;
  display_title: string;
  category: ISLCategory;
  handshape: string;
  steps: string[];
  aliases: string[];
  gesture_pose_key: string;
  supported_for_recognition: boolean;
}

export interface SignTextToSignResponse {
  input_text: string;
  matched_signs: ISLSignDemo[];
  unsupported_tokens: string[];
  is_partial_match: boolean;
  coverage_notice: string;
}

export interface SignVoiceToSignResponse {
  transcript: string;
  language: string;
  matched_signs: ISLSignDemo[];
  unsupported_tokens: string[];
  is_partial_match: boolean;
  coverage_notice: string;
}

export interface HandLandmarkPoint {
  x: number;
  y: number;
}

export interface SignRecognizeResponse {
  hand_detected: boolean;
  handedness?: string | null;
  landmarks: HandLandmarkPoint[];
  recognized_gesture?: string | null;
  corresponding_text?: string | null;
  confidence: number;
  finger_states: Record<string, boolean>;
  unsupported_reason?: string | null;
  engine: string;
}
