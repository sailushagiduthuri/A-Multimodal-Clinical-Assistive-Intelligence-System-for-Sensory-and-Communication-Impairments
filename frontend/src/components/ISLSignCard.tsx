import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SignPoseDiagram } from '@/components/SignPoseDiagram';
import { Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { ISLSignDemo } from '@/types/sign';

interface ISLSignCardProps {
  sign: ISLSignDemo;
  stepNumber?: number;
}

export function ISLSignCard({ sign, stepNumber }: ISLSignCardProps) {
  const theme = useTheme();
  const { fontScale } = useAccessibility();

  return (
    <View
      accessible
      accessibilityLabel={`ISL Sign ${sign.gloss}. ${sign.handshape}. ${sign.steps.join(' ')}`}
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.topRow}>
        <SignPoseDiagram poseKey={sign.gesture_pose_key} size={74} />
        <View style={styles.titleBlock}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: theme.badgeBackground }]}>
              <Text style={[styles.badgeText, { color: theme.badgeText }]}>
                {stepNumber !== undefined ? `Sign #${stepNumber}` : sign.category}
              </Text>
            </View>
            {sign.supported_for_recognition && (
              <View style={[styles.badge, { backgroundColor: theme.surfaceElevated }]}>
                <Text style={[styles.badgeText, { color: theme.accent }]}>
                  Camera Detectable
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.gloss, { color: theme.text, fontSize: 17 * fontScale }]}>
            {sign.gloss}
          </Text>
          <Text
            style={[
              styles.handshape,
              { color: theme.textSecondary, fontSize: 13 * fontScale },
            ]}>
            {sign.handshape}
          </Text>
        </View>
      </View>

      <View style={[styles.stepsBox, { backgroundColor: theme.backgroundElement }]}>
        {sign.steps.map((step, idx) => (
          <Text
            key={idx}
            style={[
              styles.stepText,
              { color: theme.text, fontSize: 13 * fontScale },
            ]}>
            {idx + 1}. {step}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 12,
  },
  topRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  titleBlock: { flex: 1, gap: 4 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill },
  badgeText: { fontSize: 11, fontWeight: '700' },
  gloss: { fontWeight: '800' },
  handshape: { lineHeight: 18 },
  stepsBox: {
    padding: Spacing.two,
    borderRadius: Radius.md,
    gap: 4,
  },
  stepText: { lineHeight: 19 },
});
