export type ModuleId = 'vision' | 'hearing' | 'sign' | 'safety';

export type ModuleRoute = '/vision' | '/hearing' | '/sign' | '/safety';

export type ThemePreference = 'system' | 'light' | 'dark';

export type FontScalePreset = 'standard' | 'large' | 'extraLarge';

export type AccessibilityNeed = 'visual' | 'hearing' | 'speech' | 'safety';

export interface AssistiveModule {
  id: ModuleId;
  title: string;
  subtitle: string;
  description: string;
  route: ModuleRoute;
  accessibilityHint: string;
  stageLabel: string;
  capabilities: string[];
  disclaimer?: string;
}

export interface QuickActionItem {
  id: string;
  label: string;
  moduleId: ModuleId;
  route: ModuleRoute;
  accessibilityHint: string;
}

export interface RecentActivityItem {
  id: string;
  moduleId: ModuleId;
  moduleLabel: string;
  summary: string;
  timestampLabel: string;
  isMock: boolean;
}

export interface DemoUserProfile {
  id?: string;
  fullName: string;
  email: string;
  primaryNeeds: AccessibilityNeed[];
  isPreviewSession: boolean;
}
