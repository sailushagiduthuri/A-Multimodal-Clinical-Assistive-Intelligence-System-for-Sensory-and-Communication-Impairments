import { useRouter } from 'expo-router';
import {
  Accessibility,
  ChevronRight,
  Compass,
  History,
  Info,
  LogIn,
  LogOut,
  Settings,
  UserRound,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MaxContentWidth, MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';

interface NavRowProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onPress: () => void;
}

function ProfileNavRow({ title, subtitle, icon, onPress }: NavRowProps) {
  const theme = useTheme();
  const { fontScale } = useAccessibility();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      style={({ pressed }) => [
        styles.navRow,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.86 : 1,
        },
      ]}>
      <View style={[styles.navIconBox, { backgroundColor: theme.primaryMuted }]}>{icon}</View>
      <View style={styles.navTextBlock}>
        <Text style={[styles.navTitle, { color: theme.text, fontSize: 16 * fontScale }]}>
          {title}
        </Text>
        <Text
          style={[
            styles.navSubtitle,
            { color: theme.textSecondary, fontSize: 13 * fontScale },
          ]}>
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={20} color={theme.textSecondary} />
    </Pressable>
  );
}

export function ProfileScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { fontScale, isAuthenticated, supabaseConfigured, userProfile, signOut } =
    useAccessibility();

  const sessionBadge = isAuthenticated
    ? 'Supabase Verified'
    : supabaseConfigured
    ? 'Signed Out (Guest)'
    : 'Preview Session';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <Text style={[styles.pageTitle, { color: theme.text, fontSize: 26 * fontScale }]}>
            Profile & Hub
          </Text>

          {/* Active Profile Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.profileRow}>
              <View style={[styles.avatar, { backgroundColor: theme.primaryMuted }]}>
                <UserRound size={28} color={theme.primary} />
              </View>
              <View style={styles.profileText}>
                <Text style={[styles.profileName, { color: theme.text }]}>
                  {userProfile.fullName}
                </Text>
                <Text style={[styles.profileSub, { color: theme.textSecondary }]}>
                  {userProfile.email}
                </Text>
                <View style={[styles.badge, { backgroundColor: theme.badgeBackground }]}>
                  <Text style={[styles.badgeText, { color: theme.badgeText }]}>
                    {sessionBadge} • Focus: {userProfile.primaryNeeds.join(', ')}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.authActionRow}>
              <Pressable
                onPress={() => router.push('/auth/login')}
                accessibilityRole="button"
                accessibilityLabel="Open Sign In screen"
                style={[styles.authBtn, { backgroundColor: theme.primary }]}>
                <LogIn size={16} color={theme.textInverse} />
                <Text style={[styles.authBtnText, { color: theme.textInverse }]}>
                  {isAuthenticated ? 'Switch Account' : 'Sign In'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void signOut()}
                accessibilityRole="button"
                accessibilityLabel="Sign out of session"
                style={[
                  styles.authBtnSecondary,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                ]}>
                <LogOut size={16} color={theme.text} />
                <Text style={[styles.authBtnText, { color: theme.text }]}>
                  {isAuthenticated ? 'Sign Out' : 'Reset Guest'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Navigation Rows */}
          <View style={styles.navList}>
            <ProfileNavRow
              title="Accessibility Settings"
              subtitle="Font scale, high contrast, voice & haptic preferences"
              icon={<Accessibility size={20} color={theme.primary} />}
              onPress={() => router.push('/accessibility')}
            />
            <ProfileNavRow
              title="App Settings & Backend Check"
              subtitle="Theme mode, FastAPI server health check & data controls"
              icon={<Settings size={20} color={theme.primary} />}
              onPress={() => router.push('/settings')}
            />
            <ProfileNavRow
              title="Activity History"
              subtitle="Review and clear recent assistive activity logs"
              icon={<History size={20} color={theme.primary} />}
              onPress={() => router.push('/(tabs)/history')}
            />
            <ProfileNavRow
              title="Guided Onboarding"
              subtitle="Replay the 3-step AccessOne AI setup walkthrough"
              icon={<Compass size={20} color={theme.primary} />}
              onPress={() => router.push('/onboarding')}
            />
            <ProfileNavRow
              title="About AccessOne AI"
              subtitle="Architecture, ethics notice & project attributions"
              icon={<Info size={20} color={theme.primary} />}
              onPress={() => router.push('/about')}
            />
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
  pageTitle: { fontWeight: '800' },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 14,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { flex: 1, gap: 4 },
  profileName: { fontSize: 18, fontWeight: '800' },
  profileSub: { fontSize: 13 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    marginTop: 2,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  authActionRow: { flexDirection: 'row', gap: 10 },
  authBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  authBtnSecondary: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  authBtnText: { fontSize: 14, fontWeight: '700' },
  navList: { gap: 10 },
  navRow: {
    minHeight: MIN_TOUCH_TARGET + 18,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navIconBox: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTextBlock: { flex: 1, gap: 2 },
  navTitle: { fontWeight: '700' },
  navSubtitle: { lineHeight: 18 },
});
