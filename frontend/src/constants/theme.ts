/**
 * AccessOne AI Design System & Accessibility Theme
 *
 * Palette: Professional Navy Blue, Crisp White, and Light Blue
 * Designed for high contrast, clear hierarchy, and large touch targets
 * in both Light Mode and Dark Mode.
 */

import { Platform } from 'react-native';

export const Palette = {
  navy950: '#071426',
  navy900: '#0B1F3A',
  navy800: '#13315C',
  navy700: '#1E467A',
  blue600: '#0284C7',
  blue500: '#0EA5E9',
  blue400: '#38BDF8',
  blue200: '#BAE6FD',
  blue100: '#E0F2FE',
  blue50: '#F0F9FF',
  white: '#FFFFFF',
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1E293B',
  slate900: '#0F172A',
  teal600: '#0D9488',
  teal100: '#CCFBF1',
  indigo600: '#4F46E5',
  indigo100: '#E0E7FF',
  red600: '#DC2626',
  red500: '#EF4444',
  red100: '#FEE2E2',
  amber600: '#D97706',
  amber100: '#FEF3C7',
} as const;

export const Colors = {
  light: {
    text: Palette.navy900,
    textSecondary: Palette.slate600,
    textInverse: Palette.white,
    background: Palette.slate50,
    surface: Palette.white,
    surfaceElevated: Palette.blue50,
    backgroundElement: Palette.slate100,
    backgroundSelected: Palette.blue100,
    border: Palette.slate200,
    borderStrong: Palette.navy800,
    primary: Palette.navy800,
    primaryMuted: Palette.blue100,
    accent: Palette.blue600,
    accentSoft: Palette.blue100,
    tabBarBackground: Palette.white,
    tabBarBorder: Palette.slate200,
    headerBackground: Palette.navy900,
    headerText: Palette.white,
    badgeBackground: Palette.blue100,
    badgeText: Palette.navy800,
    moduleAccent: {
      vision: { bg: Palette.blue100, fg: Palette.navy800, border: Palette.blue200 },
      hearing: { bg: '#E0F7FA', fg: '#0F5E63', border: '#B2EBF2' },
      sign: { bg: Palette.indigo100, fg: '#312E81', border: '#C7D2FE' },
      safety: { bg: Palette.red100, fg: '#991B1B', border: '#FECACA' },
    },
  },
  dark: {
    text: Palette.white,
    textSecondary: Palette.slate300,
    textInverse: Palette.navy950,
    background: Palette.navy950,
    surface: '#0F2747',
    surfaceElevated: '#16355E',
    backgroundElement: '#132D52',
    backgroundSelected: '#1D4478',
    border: '#254C80',
    borderStrong: Palette.blue400,
    primary: Palette.blue400,
    primaryMuted: '#16355E',
    accent: Palette.blue400,
    accentSoft: '#16355E',
    tabBarBackground: Palette.navy900,
    tabBarBorder: '#1E3E6B',
    headerBackground: Palette.navy900,
    headerText: Palette.white,
    badgeBackground: '#193B68',
    badgeText: Palette.blue200,
    moduleAccent: {
      vision: { bg: '#163B66', fg: Palette.blue200, border: '#275A94' },
      hearing: { bg: '#10424A', fg: '#99F6E4', border: '#1B616C' },
      sign: { bg: '#25265E', fg: '#C7D2FE', border: '#3E418F' },
      safety: { bg: '#4C1821', fg: '#FECACA', border: '#7F2735' },
    },
  },
} as const;

export type AppTheme = (typeof Colors)['light'] | (typeof Colors)['dark'];
export type ThemeColor = Exclude<keyof typeof Colors.light, 'moduleAccent'>;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

/** Minimum accessible touch target dimension in density-independent pixels */
export const MIN_TOUCH_TARGET = 48;
export const BottomTabInset = Platform.select({ ios: 50, android: 76 }) ?? 0;
export const MaxContentWidth = 800;
