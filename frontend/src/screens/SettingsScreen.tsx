import { Monitor, Moon, Server, Sun, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { MaxContentWidth, MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { useThemeMode } from '@/hooks/use-theme-mode';
import { checkBackendHealth } from '@/services/api';
import { getDefaultApiBaseUrl } from '@/services/config';
import { ThemePreference } from '@/types/module';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function SettingsScreen() {
  const theme = useTheme();
  const { preference, resolvedScheme, setPreference } = useThemeMode();
  const { clearHistory, historyItems } = useAccessibility();

  const [serverUrl, setServerUrl] = useState(
    getDefaultApiBaseUrl() || 'http://127.0.0.1:8000'
  );
  const [checking, setChecking] = useState(false);
  const [healthResult, setHealthResult] = useState<string | null>(null);
  const [clearedNotice, setClearedNotice] = useState<string | null>(null);

  const handleTestBackend = async () => {
    setChecking(true);
    setHealthResult(null);
    try {
      const res = await checkBackendHealth(serverUrl);
      setHealthResult(
        `Connected: ${res.service} v${res.version} (${res.status}, env: ${res.environment})`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach backend';
      setHealthResult(`Not reachable: ${msg}`);
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <ScreenHeader
            title="Settings"
            subtitle="Appearance, backend connectivity check, and local privacy controls."
          />

          {/* Theme Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Display Theme</Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Active appearance: {resolvedScheme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </Text>

            <View style={styles.themeRow}>
              {THEME_OPTIONS.map((option) => {
                const selected = preference === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setPreference(option.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.themeBtn,
                      {
                        backgroundColor: selected
                          ? theme.primary
                          : theme.backgroundElement,
                        borderColor: selected ? theme.primary : theme.border,
                      },
                    ]}>
                    {option.value === 'system' && (
                      <Monitor
                        size={16}
                        color={selected ? theme.textInverse : theme.text}
                      />
                    )}
                    {option.value === 'light' && (
                      <Sun size={16} color={selected ? theme.textInverse : theme.text} />
                    )}
                    {option.value === 'dark' && (
                      <Moon size={16} color={selected ? theme.textInverse : theme.text} />
                    )}
                    <Text
                      style={[
                        styles.themeBtnText,
                        { color: selected ? theme.textInverse : theme.text },
                      ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* FastAPI Backend Connectivity Check */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              FastAPI Backend Health Check
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Enter your laptop LAN IP (e.g., http://192.168.1.10:8000) when testing from
              Expo Go on your phone.
            </Text>

            <TextInput
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="http://192.168.x.x:8000"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              accessibilityLabel="FastAPI Backend URL"
              style={[
                styles.urlInput,
                {
                  color: theme.text,
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            />

            <Pressable
              onPress={handleTestBackend}
              disabled={checking}
              accessibilityRole="button"
              accessibilityLabel="Test FastAPI backend health endpoint"
              style={[styles.actionBtn, { backgroundColor: theme.primary }]}>
              {checking ? (
                <ActivityIndicator size="small" color={theme.textInverse} />
              ) : (
                <Server size={18} color={theme.textInverse} />
              )}
              <Text style={[styles.actionBtnText, { color: theme.textInverse }]}>
                {checking ? 'Checking /health...' : 'Test Backend Connection'}
              </Text>
            </Pressable>

            {healthResult ? (
              <Text style={[styles.resultText, { color: theme.accent }]}>
                {healthResult}
              </Text>
            ) : null}
          </View>

          {/* Data & Privacy Controls */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Data & Privacy Controls
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Current preview activity entries stored in memory: {historyItems.length}
            </Text>

            <Pressable
              onPress={() => {
                void clearHistory();
                setClearedNotice('Activity history cleared.');
              }}
              accessibilityRole="button"
              accessibilityLabel="Clear activity history"
              style={[
                styles.dangerBtn,
                { backgroundColor: theme.moduleAccent.safety.bg },
              ]}>
              <Trash2 size={18} color={theme.moduleAccent.safety.fg} />
              <Text style={[styles.dangerBtnText, { color: theme.moduleAccent.safety.fg }]}>
                Clear Activity History
              </Text>
            </Pressable>

            {clearedNotice ? (
              <Text style={[styles.resultText, { color: theme.textSecondary }]}>
                {clearedNotice}
              </Text>
            ) : null}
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
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 10,
  },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  cardSub: { fontSize: 13, lineHeight: 19 },
  themeRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  themeBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  themeBtnText: { fontSize: 14, fontWeight: '700' },
  urlInput: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 14,
  },
  actionBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: { fontSize: 14, fontWeight: '700' },
  resultText: { fontSize: 13, lineHeight: 19, fontWeight: '600' },
  dangerBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerBtnText: { fontSize: 14, fontWeight: '700' },
});
