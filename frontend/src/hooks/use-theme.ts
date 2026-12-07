import { AppTheme, Colors } from '@/constants/theme';
import { useThemeMode } from '@/hooks/use-theme-mode';

export function useTheme(): AppTheme {
  const { resolvedScheme } = useThemeMode();
  return Colors[resolvedScheme];
}
