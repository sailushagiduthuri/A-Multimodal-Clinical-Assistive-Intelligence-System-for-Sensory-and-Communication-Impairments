import { useRouter } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccessibleInput } from '@/components/AccessibleInput';
import { ScreenHeader } from '@/components/ScreenHeader';
import { MaxContentWidth, MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { AccessibilityNeed } from '@/types/module';
import {
  validateEmail,
  validatePassword,
  validateRequiredName,
} from '@/utils/validation';

const FOCUS_CHIPS: { id: AccessibilityNeed; label: string }[] = [
  { id: 'visual', label: 'Visual' },
  { id: 'hearing', label: 'Hearing' },
  { id: 'speech', label: 'Sign & Speech' },
  { id: 'safety', label: 'Safety' },
];

export function RegisterScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { supabaseConfigured, register } = useAccessibility();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [needs, setNeeds] = useState<AccessibilityNeed[]>(['visual']);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const toggleNeed = (id: AccessibilityNeed) => {
    setNeeds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleRegister = async () => {
    const nameErr = validateRequiredName(fullName);
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    const confirmErr =
      confirmPassword !== password ? 'Passwords do not match.' : undefined;

    setErrors({
      fullName: nameErr,
      email: emailErr,
      password: passwordErr,
      confirmPassword: confirmErr,
    });

    if (nameErr || emailErr || passwordErr || confirmErr) return;

    setSubmitting(true);
    setStatusMessage(null);
    setStatusError(null);

    try {
      const result = await register(fullName, email, password, needs);
      if (!result.ok) {
        setStatusError(result.message);
        return;
      }
      if (result.needsEmailConfirmation) {
        setStatusMessage(result.message);
        return;
      }
      router.replace('/onboarding');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <ScreenHeader
            title="Create Account"
            subtitle={
              supabaseConfigured
                ? 'Register your AccessOne AI account with Supabase Auth.'
                : 'Preview registration (connect Supabase in frontend/.env for cloud sync).'
            }
          />

          <View
            style={[
              styles.formCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <AccessibleInput
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              errorText={errors.fullName}
            />

            <AccessibleInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              errorText={errors.email}
            />

            <AccessibleInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              isPassword
              errorText={errors.password}
            />

            <AccessibleInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              isPassword
              errorText={errors.confirmPassword}
            />

            <View style={styles.chipSection}>
              <Text style={[styles.chipLabel, { color: theme.text }]}>
                Accessibility Preferences
              </Text>
              <View style={styles.chipRow}>
                {FOCUS_CHIPS.map((chip) => {
                  const selected = needs.includes(chip.id);
                  return (
                    <Pressable
                      key={chip.id}
                      onPress={() => toggleNeed(chip.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected
                            ? theme.primary
                            : theme.backgroundElement,
                          borderColor: selected ? theme.primary : theme.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.chipText,
                          { color: selected ? theme.textInverse : theme.text },
                        ]}>
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleRegister}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Create Account"
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              {submitting ? (
                <ActivityIndicator size="small" color={theme.textInverse} />
              ) : (
                <UserPlus size={18} color={theme.textInverse} />
              )}
              <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                {submitting
                  ? 'Creating Account...'
                  : supabaseConfigured
                  ? 'Create Account'
                  : 'Create Account (Preview)'}
              </Text>
            </Pressable>

            {statusError ? <Text style={styles.errorText}>{statusError}</Text> : null}
            {statusMessage ? (
              <Text style={[styles.statusText, { color: theme.accent }]}>{statusMessage}</Text>
            ) : null}
          </View>

          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: theme.textSecondary }]}>
              Already have an account?
            </Text>
            <Pressable
              onPress={() => router.replace('/auth/login')}
              accessibilityRole="button"
              accessibilityLabel="Go to Sign In"
              style={styles.inlineLink}>
              <Text style={[styles.linkText, { color: theme.accent }]}>Sign In</Text>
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
  formCard: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 14,
  },
  chipSection: { gap: 8 },
  chipLabel: { fontSize: 14, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: MIN_TOUCH_TARGET - 4,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  primaryBtn: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700' },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600' },
  statusText: { fontSize: 13, lineHeight: 19, fontWeight: '600' },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerText: { fontSize: 14 },
  inlineLink: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', paddingHorizontal: 4 },
  linkText: { fontWeight: '700' },
});
