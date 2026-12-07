import { useRouter } from 'expo-router';
import { Info, LogIn } from 'lucide-react-native';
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
import { validateEmail, validatePassword } from '@/utils/validation';

export function LoginScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { fontScale, supabaseConfigured, signIn } = useAccessibility();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const handleLogin = async () => {
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    setErrors({ email: emailErr, password: passwordErr });

    if (emailErr || passwordErr) {
      setStatusMessage(null);
      setStatusError(null);
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    setStatusError(null);

    try {
      const result = await signIn(email, password);
      if (!result.ok) {
        setStatusError(result.message);
        return;
      }
      setStatusMessage(result.message);
      router.replace('/(tabs)');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <ScreenHeader
            title="Sign In"
            subtitle="Access your personalized accessibility profile and saved history."
          />

          <View
            style={[
              styles.noticeCard,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}>
            <Info size={18} color={theme.accent} />
            <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
              {supabaseConfigured
                ? 'Supabase Authentication is active. Sign in with your registered email and password.'
                : 'Supabase keys are not configured in frontend/.env yet. Signing in will start a local preview session.'}
            </Text>
          </View>

          <View
            style={[
              styles.formCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <AccessibleInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              errorText={errors.email}
            />

            <AccessibleInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              isPassword
              autoComplete="password"
              errorText={errors.password}
            />

            <Pressable
              onPress={() => router.push('/auth/forgot-password')}
              accessibilityRole="button"
              accessibilityLabel="Forgot password"
              style={styles.forgotLink}>
              <Text style={[styles.linkText, { color: theme.accent, fontSize: 14 * fontScale }]}>
                Forgot Password?
              </Text>
            </Pressable>

            <Pressable
              onPress={handleLogin}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Sign In to AccessOne AI"
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              {submitting ? (
                <ActivityIndicator size="small" color={theme.textInverse} />
              ) : (
                <LogIn size={18} color={theme.textInverse} />
              )}
              <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                {submitting
                  ? 'Signing In...'
                  : supabaseConfigured
                  ? 'Sign In'
                  : 'Sign In (Preview Mode)'}
              </Text>
            </Pressable>

            {statusError ? <Text style={styles.errorText}>{statusError}</Text> : null}
            {statusMessage ? (
              <Text style={[styles.statusText, { color: theme.accent }]}>{statusMessage}</Text>
            ) : null}
          </View>

          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: theme.textSecondary }]}>
              New to AccessOne AI?
            </Text>
            <Pressable
              onPress={() => router.push('/auth/register')}
              accessibilityRole="button"
              accessibilityLabel="Create an account"
              style={styles.inlineLink}>
              <Text style={[styles.linkText, { color: theme.accent }]}>Create Account</Text>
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
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 19 },
  formCard: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 14,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  linkText: { fontWeight: '700' },
  primaryBtn: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700' },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600' },
  statusText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerText: { fontSize: 14 },
  inlineLink: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', paddingHorizontal: 4 },
});
