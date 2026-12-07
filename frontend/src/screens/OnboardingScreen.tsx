import { useRouter } from 'expo-router';
import { Check, ChevronRight, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/BrandLogo';
import { ModuleIcon } from '@/components/ModuleIcon';
import { MaxContentWidth, MIN_TOUCH_TARGET, Palette, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { AccessibilityNeed, ModuleId } from '@/types/module';

const NEED_OPTIONS: {
  id: AccessibilityNeed;
  moduleId: ModuleId;
  title: string;
  description: string;
}[] = [
  {
    id: 'visual',
    moduleId: 'vision',
    title: 'Visual Assistance',
    description: 'Read printed text aloud, identify everyday objects, and describe scenes.',
  },
  {
    id: 'hearing',
    moduleId: 'hearing',
    title: 'Hearing Assistance',
    description: 'View live speech captions and visual/vibration sound alerts.',
  },
  {
    id: 'speech',
    moduleId: 'sign',
    title: 'Sign & Speech Bridge',
    description: 'Practice validated Indian Sign Language (ISL) demonstrations.',
  },
  {
    id: 'safety',
    moduleId: 'safety',
    title: 'Safety & SOS Contacts',
    description: 'Manage trusted contacts and confirmed emergency alert workflows.',
  },
];

export function OnboardingScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { fontScale, userProfile, completeOnboarding } = useAccessibility();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedNeeds, setSelectedNeeds] = useState<AccessibilityNeed[]>(
    userProfile.primaryNeeds
  );

  const toggleNeed = (need: AccessibilityNeed) => {
    setSelectedNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need]
    );
  };

  const handleFinish = () => {
    completeOnboarding(selectedNeeds);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {/* Step Progress */}
          <View style={styles.progressRow}>
            {[1, 2, 3].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.progressBar,
                  {
                    backgroundColor: idx <= step ? theme.accent : theme.border,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
            Step {step} of 3
          </Text>

          {step === 1 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <BrandLogo size={76} />
              <Text style={[styles.title, { color: theme.text, fontSize: 26 * fontScale }]}>
                Welcome to AccessOne AI
              </Text>
              <Text
                style={[
                  styles.body,
                  { color: theme.textSecondary, fontSize: 15 * fontScale },
                ]}>
                An intelligent multimodal assistive companion uniting Vision AI, Hearing
                Assist, Sign Bridge, and Safety Assist in one accessible interface.
              </Text>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBlock}>
              <Text style={[styles.title, { color: theme.text, fontSize: 24 * fontScale }]}>
                Choose Your Focus Areas
              </Text>
              <Text
                style={[
                  styles.body,
                  { color: theme.textSecondary, fontSize: 14 * fontScale },
                ]}>
                Select the assistive tools most relevant to you. All four modules remain
                accessible anytime from the Home Dashboard.
              </Text>

              <View style={styles.optionsList}>
                {NEED_OPTIONS.map((opt) => {
                  const selected = selectedNeeds.includes(opt.id);
                  const accent = theme.moduleAccent[opt.moduleId];
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => toggleNeed(opt.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`${opt.title}. ${opt.description}`}
                      style={[
                        styles.optionCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: selected ? theme.accent : theme.border,
                        },
                      ]}>
                      <View style={[styles.optionIcon, { backgroundColor: accent.bg }]}>
                        <ModuleIcon moduleId={opt.moduleId} size={22} color={accent.fg} />
                      </View>
                      <View style={styles.optionText}>
                        <Text
                          style={[
                            styles.optionTitle,
                            { color: theme.text, fontSize: 16 * fontScale },
                          ]}>
                          {opt.title}
                        </Text>
                        <Text
                          style={[
                            styles.optionDesc,
                            { color: theme.textSecondary, fontSize: 13 * fontScale },
                          ]}>
                          {opt.description}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.checkCircle,
                          {
                            backgroundColor: selected ? theme.accent : 'transparent',
                            borderColor: selected ? theme.accent : theme.border,
                          },
                        ]}>
                        {selected && <Check size={16} color={Palette.white} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 3 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={[styles.shieldIcon, { backgroundColor: theme.accentSoft }]}>
                <ShieldCheck size={34} color={theme.accent} />
              </View>
              <Text style={[styles.title, { color: theme.text, fontSize: 24 * fontScale }]}>
                Privacy & Safety First
              </Text>
              <Text
                style={[
                  styles.body,
                  { color: theme.textSecondary, fontSize: 15 * fontScale },
                ]}>
                Camera, microphone, and location permissions are requested only when you
                actively use a module. Real SOS messages are never sent without explicit
                confirmation, and Vision AI does not replace safe physical navigation.
              </Text>
            </View>
          )}

          {/* Footer Navigation Buttons */}
          <View style={styles.footerRow}>
            {step > 1 ? (
              <Pressable
                onPress={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                accessibilityRole="button"
                accessibilityLabel="Previous step"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Back</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.replace('/(tabs)')}
                accessibilityRole="button"
                accessibilityLabel="Skip onboarding"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Skip</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                if (step < 3) {
                  setStep((prev) => (prev === 1 ? 2 : 3));
                } else {
                  handleFinish();
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={step < 3 ? 'Continue to next step' : 'Go to Dashboard'}
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                {step < 3 ? 'Continue' : 'Open Dashboard'}
              </Text>
              <ChevronRight size={18} color={theme.textInverse} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: Spacing.three, alignItems: 'center', flexGrow: 1 },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
    flex: 1,
    justifyContent: 'space-between',
  },
  progressRow: { flexDirection: 'row', gap: 8 },
  progressBar: { flex: 1, height: 6, borderRadius: Radius.pill },
  stepLabel: { fontSize: 13, fontWeight: '700' },
  stepBlock: { gap: Spacing.three },
  card: {
    padding: Spacing.four,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    gap: 14,
    alignItems: 'center',
  },
  title: { fontWeight: '800', textAlign: 'center' },
  body: { lineHeight: 22, textAlign: 'center' },
  optionsList: { gap: 12 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    minHeight: MIN_TOUCH_TARGET + 20,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { flex: 1, gap: 2 },
  optionTitle: { fontWeight: '700' },
  optionDesc: { lineHeight: 18 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldIcon: {
    width: 68,
    height: 68,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: { flexDirection: 'row', gap: 12, paddingTop: Spacing.two },
  secondaryBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 15, fontWeight: '700' },
  primaryBtn: {
    flex: 2,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700' },
});
