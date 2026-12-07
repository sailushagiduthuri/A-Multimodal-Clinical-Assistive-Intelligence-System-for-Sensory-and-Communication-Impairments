import { useRouter } from 'expo-router';
import { Moon, ShieldCheck, Sun, UserRound } from 'lucide-react-native';
import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/BrandLogo';
import { ModuleCard } from '@/components/ModuleCard';
import { QuickActionButton } from '@/components/QuickActionButton';
import { RecentActivityCard } from '@/components/RecentActivityCard';
import { ASSISTIVE_MODULES, QUICK_ACTIONS } from '@/constants/modules';
import {
  MaxContentWidth,
  MIN_TOUCH_TARGET,
  Palette,
  Radius,
  Spacing,
} from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { useThemeMode } from '@/hooks/use-theme-mode';

export function HomeDashboardScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { resolvedScheme, toggleLightDark } = useThemeMode();
  const { fontScale, historyItems, userProfile } = useAccessibility();

  const visionModule = ASSISTIVE_MODULES[0];
  const hearingModule = ASSISTIVE_MODULES[1];
  const signModule = ASSISTIVE_MODULES[2];
  const safetyModule = ASSISTIVE_MODULES[3];

  const greetingName =
    userProfile.fullName === 'Guest User' ? 'AccessOne AI' : userProfile.fullName;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.headerBackground }]}>
      {/* Top Welcome Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBackground }]}>
        <View style={styles.headerLeft}>
          <BrandLogo size={46} />
          <View style={styles.headerTextBlock}>
            <Text style={styles.welcomeLabel} numberOfLines={1}>
              Welcome, {greetingName}
            </Text>
            <Text style={styles.welcomeSubtitle}>
              Multimodal Assistive Companion
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleLightDark}
            accessibilityRole="button"
            accessibilityLabel={
              resolvedScheme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            accessibilityHint="Toggles the app appearance between light and dark high-contrast themes."
            style={({ pressed }) => [
              styles.iconButton,
              { opacity: pressed ? 0.78 : 1 },
            ]}>
            {resolvedScheme === 'dark' ? (
              <Sun size={22} color={Palette.blue200} />
            ) : (
              <Moon size={22} color={Palette.blue200} />
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel="User Profile and Accessibility Settings"
            accessibilityHint="Opens your profile, accessibility settings, and account options."
            style={({ pressed }) => [
              styles.iconButton,
              { opacity: pressed ? 0.78 : 1 },
            ]}>
            <UserRound size={22} color={Palette.white} />
          </Pressable>
        </View>
      </View>

      {/* Scrollable Body */}
      <ScrollView
        style={[styles.scroll, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.innerContainer}>
          {/* Four-Module Dashboard Grid */}
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text, fontSize: 19 * fontScale },
              ]}>
              Assistive Modules
            </Text>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: theme.badgeBackground },
              ]}>
              <Text style={[styles.statusPillText, { color: theme.badgeText }]}>
                4 Core Tools
              </Text>
            </View>
          </View>

          <View style={styles.grid}>
            {/* Row 1: Vision AI | Hearing Assist */}
            <View style={styles.gridRow}>
              <ModuleCard
                module={visionModule}
                onPress={() => router.push(visionModule.route)}
              />
              <ModuleCard
                module={hearingModule}
                onPress={() => router.push(hearingModule.route)}
              />
            </View>

            {/* Row 2: Sign Bridge | Safety Assist */}
            <View style={styles.gridRow}>
              <ModuleCard
                module={signModule}
                onPress={() => router.push(signModule.route)}
              />
              <ModuleCard
                module={safetyModule}
                onPress={() => router.push(safetyModule.route)}
              />
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text, fontSize: 19 * fontScale },
              ]}>
              Quick Actions
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsRow}>
            {QUICK_ACTIONS.map((action) => (
              <QuickActionButton
                key={action.id}
                action={action}
                onPress={() => router.push(action.route)}
              />
            ))}
          </ScrollView>

          {/* Recent Activity (Mock Preview) */}
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text, fontSize: 19 * fontScale },
              ]}>
              Recent Activity
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/history')}
              accessibilityRole="button"
              accessibilityLabel="View all activity history"
              style={[
                styles.statusPill,
                { backgroundColor: theme.surfaceElevated },
              ]}>
              <Text style={[styles.statusPillText, { color: theme.accent }]}>
                View History
              </Text>
            </Pressable>
          </View>

          {historyItems.length > 0 ? (
            <View style={styles.activityList}>
              {historyItems.map((item) => (
                <RecentActivityCard key={item.id} item={item} />
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.emptyHistory,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.noticeBody, { color: theme.textSecondary }]}>
                No activity items right now. Visit History to restore preview samples.
              </Text>
            </View>
          )}

          {/* Transparency & Safety Banner */}
          <View
            accessible
            accessibilityLabel="Accessibility and Safety Notice. Vision AI assists visual understanding and does not guarantee obstacle avoidance. Safety Assist never dispatches real alerts without explicit confirmation."
            style={[
              styles.noticeCard,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              },
            ]}>
            <ShieldCheck size={22} color={theme.accent} />
            <View style={styles.noticeTextBlock}>
              <Text style={[styles.noticeTitle, { color: theme.text }]}>
                Built for Safe, Honest Assistance
              </Text>
              <Text style={[styles.noticeBody, { color: theme.textSecondary }]}>
                Vision AI helps describe scenes and read text—it does not guarantee
                obstacle avoidance. Safety SOS requires explicit confirmation before
                sending any alert.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.three,
    paddingTop: Platform.select({ android: Spacing.two, default: Spacing.one }),
    paddingBottom: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  headerTextBlock: { flex: 1, gap: 2 },
  welcomeLabel: {
    color: Palette.white,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
  },
  welcomeSubtitle: { color: Palette.blue200, fontSize: 13, fontWeight: '500' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(186, 230, 253, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    alignItems: 'center',
  },
  innerContainer: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.one,
  },
  sectionTitle: { fontWeight: '800', letterSpacing: 0.2 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  statusPillText: { fontSize: 12, fontWeight: '700' },
  grid: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  quickActionsRow: { gap: 10, paddingVertical: 2 },
  activityList: { gap: 10 },
  emptyHistory: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginTop: Spacing.one,
  },
  noticeTextBlock: { flex: 1, gap: 4 },
  noticeTitle: { fontSize: 15, fontWeight: '700' },
  noticeBody: { fontSize: 13, lineHeight: 19 },
});
