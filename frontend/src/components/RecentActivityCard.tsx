import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ModuleIcon } from '@/components/ModuleIcon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { RecentActivityItem } from '@/types/module';

interface RecentActivityCardProps {
  item: RecentActivityItem;
}

export function RecentActivityCard({ item }: RecentActivityCardProps) {
  const theme = useTheme();
  const accent = theme.moduleAccent[item.moduleId];

  return (
    <View
      accessible
      accessibilityLabel={`${item.moduleLabel}: ${item.summary}. ${item.timestampLabel}`}
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      <View style={[styles.iconBox, { backgroundColor: accent.bg }]}>
        <ModuleIcon moduleId={item.moduleId} size={20} color={accent.fg} />
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={[styles.moduleLabel, { color: theme.text }]}>{item.moduleLabel}</Text>
          <View style={[styles.badge, { backgroundColor: theme.badgeBackground }]}>
            <Text style={[styles.badgeText, { color: theme.badgeText }]}>
              {item.timestampLabel}
            </Text>
          </View>
        </View>
        <Text style={[styles.summary, { color: theme.textSecondary }]}>{item.summary}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  moduleLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  summary: {
    fontSize: 13,
    lineHeight: 19,
  },
});
