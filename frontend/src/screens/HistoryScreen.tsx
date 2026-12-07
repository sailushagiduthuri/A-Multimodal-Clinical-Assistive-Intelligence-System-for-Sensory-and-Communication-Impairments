import { RotateCcw, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RecentActivityCard } from '@/components/RecentActivityCard';
import { MaxContentWidth, MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { ModuleId } from '@/types/module';

type FilterId = 'all' | ModuleId;

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'vision', label: 'Vision' },
  { id: 'hearing', label: 'Hearing' },
  { id: 'sign', label: 'Sign' },
  { id: 'safety', label: 'Safety' },
];

export function HistoryScreen() {
  const theme = useTheme();
  const {
    fontScale,
    historyItems,
    isAuthenticated,
    clearHistory,
    refreshHistory,
    restoreSampleHistory,
  } = useAccessibility();
  const [filter, setFilter] = useState<FilterId>('all');

  const filteredItems =
    filter === 'all'
      ? historyItems
      : historyItems.filter((item) => item.moduleId === filter);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: 26 * fontScale }]}>
                Activity History
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {isAuthenticated
                  ? 'Synced securely from your Supabase activity_logs table.'
                  : 'Preview mode — sign in with Supabase configured to sync real module logs.'}
              </Text>
            </View>
          </View>

          {/* Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            {FILTERS.map((f) => {
              const selected = filter === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setFilter(f.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: selected ? theme.primary : theme.surface,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.filterText,
                      { color: selected ? theme.textInverse : theme.text },
                    ]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* History List */}
          {filteredItems.length > 0 ? (
            <View style={styles.list}>
              {filteredItems.map((item) => (
                <RecentActivityCard key={item.id} item={item} />
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No Activity Entries
              </Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                {isAuthenticated
                  ? 'No activity logs recorded yet for this filter.'
                  : 'Preview history is empty or filtered out.'}
              </Text>
            </View>
          )}

          {/* Controls */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => void clearHistory()}
              accessibilityRole="button"
              accessibilityLabel="Clear activity history"
              style={[
                styles.actionBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Trash2 size={16} color={theme.text} />
              <Text style={[styles.actionBtnText, { color: theme.text }]}>Clear</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (isAuthenticated) {
                  void refreshHistory();
                } else {
                  restoreSampleHistory();
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={
                isAuthenticated ? 'Refresh activity logs' : 'Restore sample preview history'
              }
              style={[
                styles.actionBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <RotateCcw size={16} color={theme.text} />
              <Text style={[styles.actionBtnText, { color: theme.text }]}>
                {isAuthenticated ? 'Refresh' : 'Restore Preview'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: Spacing.three, alignItems: 'center' },
  container: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  headerText: { gap: 4 },
  pageTitle: { fontWeight: '800' },
  subtitle: { fontSize: 13, lineHeight: 19 },
  filterRow: { gap: 8 },
  filterChip: {
    minHeight: MIN_TOUCH_TARGET - 4,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  filterText: { fontSize: 13, fontWeight: '700' },
  list: { gap: 10 },
  emptyCard: {
    padding: Spacing.four,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyBody: { fontSize: 13, textAlign: 'center' },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnText: { fontSize: 14, fontWeight: '700' },
});
