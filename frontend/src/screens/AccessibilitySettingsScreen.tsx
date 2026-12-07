import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { MaxContentWidth, MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { FontScalePreset } from '@/types/module';

const FONT_PRESETS: { id: FontScalePreset; label: string; sample: string }[] = [
  { id: 'standard', label: 'Standard', sample: '1.0x' },
  { id: 'large', label: 'Large', sample: '1.15x' },
  { id: 'extraLarge', label: 'Extra Large', sample: '1.3x' },
];

export function AccessibilitySettingsScreen() {
  const theme = useTheme();
  const {
    fontPreset,
    fontScale,
    highContrast,
    voiceFeedbackEnabled,
    hapticAlertsEnabled,
    setFontPreset,
    setHighContrast,
    setVoiceFeedbackEnabled,
    setHapticAlertsEnabled,
  } = useAccessibility();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <ScreenHeader
            title="Accessibility Settings"
            subtitle="Adjust text size, high-contrast outlines, voice output, and vibration feedback."
          />

          {/* Live Typography Preview */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: highContrast ? theme.borderStrong : theme.border,
                borderWidth: highContrast ? 2 : 1.5,
              },
            ]}>
            <Text style={[styles.previewBadge, { color: theme.accent }]}>
              LIVE PREVIEW ({fontScale}x)
            </Text>
            <Text
              style={[
                styles.previewHeading,
                { color: theme.text, fontSize: 20 * fontScale },
              ]}>
              Readable High-Contrast Text
            </Text>
            <Text
              style={[
                styles.previewBody,
                { color: theme.textSecondary, fontSize: 14 * fontScale },
              ]}>
              This sample updates immediately as you switch typography scale or contrast
              borders.
            </Text>
          </View>

          {/* Font Scale Picker */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Text Size Scale</Text>
            <View style={styles.presetRow}>
              {FONT_PRESETS.map((preset) => {
                const selected = fontPreset === preset.id;
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => setFontPreset(preset.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Set text size to ${preset.label} (${preset.sample})`}
                    style={[
                      styles.presetBtn,
                      {
                        backgroundColor: selected
                          ? theme.primary
                          : theme.backgroundElement,
                        borderColor: selected ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.presetLabel,
                        { color: selected ? theme.textInverse : theme.text },
                      ]}>
                      {preset.label}
                    </Text>
                    <Text
                      style={[
                        styles.presetSample,
                        { color: selected ? theme.textInverse : theme.textSecondary },
                      ]}>
                      {preset.sample}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Toggles */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={[styles.switchTitle, { color: theme.text }]}>
                  High-Contrast Card Outlines
                </Text>
                <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                  Thickens card borders for sharper visual separation.
                </Text>
              </View>
              <Switch
                value={highContrast}
                onValueChange={setHighContrast}
                accessibilityLabel="Toggle high-contrast card outlines"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={[styles.switchTitle, { color: theme.text }]}>
                  Spoken Voice Feedback
                </Text>
                <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                  Preferred default for Vision AI OCR and Sign Bridge voice output.
                </Text>
              </View>
              <Switch
                value={voiceFeedbackEnabled}
                onValueChange={setVoiceFeedbackEnabled}
                accessibilityLabel="Toggle spoken voice feedback"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={[styles.switchTitle, { color: theme.text }]}>
                  Vibration / Haptic Alerts
                </Text>
                <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                  Enables device vibration alerts in Hearing Assist & Safety Assist.
                </Text>
              </View>
              <Switch
                value={hapticAlertsEnabled}
                onValueChange={setHapticAlertsEnabled}
                accessibilityLabel="Toggle vibration and haptic alerts"
              />
            </View>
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
    gap: 12,
  },
  previewBadge: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  previewHeading: { fontWeight: '800' },
  previewBody: { lineHeight: 21 },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  presetRow: { flexDirection: 'row', gap: 10 },
  presetBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  presetLabel: { fontSize: 13, fontWeight: '700' },
  presetSample: { fontSize: 11, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: MIN_TOUCH_TARGET,
  },
  switchText: { flex: 1, gap: 2 },
  switchTitle: { fontSize: 15, fontWeight: '700' },
  switchSub: { fontSize: 13, lineHeight: 18 },
  divider: { height: 1 },
});
