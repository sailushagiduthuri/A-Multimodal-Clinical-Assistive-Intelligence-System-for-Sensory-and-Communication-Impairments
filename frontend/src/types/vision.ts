export type VisionMode = 'describe' | 'objects' | 'ocr';

export type SpatialPosition = 'left' | 'center' | 'right';

export interface DetectedObject {
  label: string;
  confidence: number;
  position: SpatialPosition;
}

export interface VisionAnalysisResponse {
  mode: VisionMode;
  summary: string;
  extracted_text?: string | null;
  detected_objects: DetectedObject[];
  engines_used: string[];
  disclaimer: string;
}
