import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ModuleIcon } from '@/components/ModuleIcon';
import { MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { QuickActionItem } from '@/types/module';

interface QuickActionButtonProps {
  action: QuickActionItem;
  onPress: () => void;
}

export function QuickActionButton({ action, onPress }: QuickActionButtonProps) {
  const theme = useTheme();
  const accent = theme.moduleAccent[action.moduleId];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={action.label}
      accessibilityHint={action.accessibilityHint}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.surface,
          borderColor: pressed ? theme.accent : theme.border,
          opacity: pressed ? 0.86 : 1,
        },
      ]}>
      <ModuleIcon moduleId={action.moduleId} size={18} color={accent.fg} />
      <Text style={[styles.label, { color: theme.text }]}>{action.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
});
