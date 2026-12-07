import { AssistiveModule, QuickActionItem, RecentActivityItem } from '@/types/module';

export const ASSISTIVE_MODULES: AssistiveModule[] = [
  {
    id: 'vision',
    title: 'Vision AI',
    subtitle: 'Objects, scenes & OCR',
    description:
      'Capture or upload images to identify everyday objects, generate natural-language scene descriptions, and read printed text aloud.',
    route: '/vision',
    accessibilityHint: 'Opens the Vision AI module for camera, OCR text reading, and scene description.',
    stageLabel: 'Module 1',
    capabilities: [
      'Camera capture & gallery image upload',
      'Everyday object detection (YOLOv8)',
      'Natural-language scene descriptions (Gemini)',
      'Document text extraction (OCR) with read-aloud TTS',
    ],
    disclaimer:
      'Vision AI assists with visual understanding and reading, and does not guarantee safe navigation or obstacle avoidance.',
  },
  {
    id: 'hearing',
    title: 'Hearing Assist',
    subtitle: 'Live captions & alerts',
    description:
      'Transcribe speech into large readable captions in real time and receive visual or vibration alerts for environmental sounds.',
    route: '/hearing',
    accessibilityHint: 'Opens the Hearing Assist module for live speech captions and sound alerts.',
    stageLabel: 'Module 2',
    capabilities: [
      'Permission-based microphone capture',
      'Near-real-time speech-to-text captions',
      'Environmental sound event notifications',
      'Vibration alerts & saved transcription history',
    ],
  },
  {
    id: 'sign',
    title: 'Sign Bridge',
    subtitle: 'ISL demos & hand tracking',
    description:
      'Practice validated Indian Sign Language (ISL) demonstrations from text or speech and recognize supported hand gestures.',
    route: '/sign',
    accessibilityHint: 'Opens the Sign Bridge module for ISL sign demonstrations and gesture tracking.',
    stageLabel: 'Module 3',
    capabilities: [
      'Validated ISL vocabulary demonstrations',
      'Text and speech to supported sign phrases',
      'MediaPipe hand landmark gesture recognition',
      'Clear status indicator for unsupported phrases',
    ],
    disclaimer:
      'Sign Bridge uses a validated starter ISL vocabulary and clearly flags phrases outside the supported dictionary.',
  },
  {
    id: 'safety',
    title: 'Safety Assist',
    subtitle: 'Confirmed SOS & contacts',
    description:
      'Manage trusted emergency contacts, review location permissions, and trigger SOS alerts with an accidental-tap confirmation guard.',
    route: '/safety',
    accessibilityHint: 'Opens the Safety Assist module for emergency contacts and confirmed SOS workflows.',
    stageLabel: 'Module 4',
    capabilities: [
      'Two-step confirmed Emergency SOS workflow',
      'Trusted emergency contact management',
      'User-consented location sharing preview',
      'Emergency alert history & testing safeguards',
    ],
    disclaimer:
      'Real emergency messages are never dispatched during testing without explicit user confirmation.',
  },
];

export const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: 'qa-vision',
    label: 'Read Text (OCR)',
    moduleId: 'vision',
    route: '/vision',
    accessibilityHint: 'Jump to Vision AI to capture and read text aloud.',
  },
  {
    id: 'qa-hearing',
    label: 'Live Captions',
    moduleId: 'hearing',
    route: '/hearing',
    accessibilityHint: 'Jump to Hearing Assist to view live speech captions.',
  },
  {
    id: 'qa-sign',
    label: 'ISL Phrase',
    moduleId: 'sign',
    route: '/sign',
    accessibilityHint: 'Jump to Sign Bridge to view Indian Sign Language demonstrations.',
  },
  {
    id: 'qa-safety',
    label: 'Safety Check',
    moduleId: 'safety',
    route: '/safety',
    accessibilityHint: 'Jump to Safety Assist to review contacts and SOS settings.',
  },
];

/**
 * STAGE 1 MOCK DATA:
 * Used strictly to preview the Recent Activity layout on the initial dashboard.
 * Replaced with live Supabase + FastAPI activity records in later stages.
 */
export const MOCK_RECENT_ACTIVITY: RecentActivityItem[] = [
  {
    id: 'mock-1',
    moduleId: 'vision',
    moduleLabel: 'Vision AI',
    summary: 'Sample preview: Prescription label OCR & voice playback layout ready.',
    timestampLabel: 'Demo Preview',
    isMock: true,
  },
  {
    id: 'mock-2',
    moduleId: 'hearing',
    moduleLabel: 'Hearing Assist',
    summary: 'Sample preview: Live caption feed & environmental sound card.',
    timestampLabel: 'Demo Preview',
    isMock: true,
  },
  {
    id: 'mock-3',
    moduleId: 'sign',
    moduleLabel: 'Sign Bridge',
    summary: 'Sample preview: Validated ISL greeting demonstration ("Hello / Namaste").',
    timestampLabel: 'Demo Preview',
    isMock: true,
  },
];
