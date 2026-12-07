import { ArrowUpRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ModuleIcon } from '@/components/ModuleIcon';
import { MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { AssistiveModule } from '@/types/module';

interface ModuleCardProps {
  module: AssistiveModule;
  onPress: () => void;
}

export function ModuleCard({ module, onPress }: ModuleCardProps) {
  const theme = useTheme();
  const { fontScale, highContrast } = useAccessibility();
  const accent = theme.moduleAccent[module.id];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${module.title}. ${module.subtitle}`}
      accessibilityHint={module.accessibilityHint}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: pressed
            ? theme.accent
            : highContrast
            ? theme.borderStrong
            : theme.border,
          borderWidth: highContrast ? 2 : 1.5,
          opacity: pressed ? 0.88 : 1,
        },
      ]}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: accent.bg,
              borderColor: accent.border,
            },
          ]}>
          <ModuleIcon moduleId={module.id} size={24} color={accent.fg} />
        </View>

        <View
          style={[
            styles.arrowPill,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ArrowUpRight size={16} color={theme.textSecondary} />
        </View>
      </View>

      <View style={styles.textBlock}>
        <Text
          style={[styles.title, { color: theme.text, fontSize: 18 * fontScale }]}
          numberOfLines={1}>
          {module.title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: theme.textSecondary, fontSize: 13 * fontScale },
          ]}
          numberOfLines={2}>
          {module.subtitle}
        </Text>
      </View>

      <View style={[styles.stageTag, { backgroundColor: accent.bg }]}>
        <Text style={[styles.stageTagText, { color: accent.fg }]}>{module.stageLabel}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 168,
    minWidth: MIN_TOUCH_TARGET,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing.three,
    justifyContent: 'space-between',
    shadowColor: '#071426',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowPill: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    marginTop: Spacing.two,
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  stageTag: {
    alignSelf: 'flex-start',
    marginTop: Spacing.two,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  stageTagText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
