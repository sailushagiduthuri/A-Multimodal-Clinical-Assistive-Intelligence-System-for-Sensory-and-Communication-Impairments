import { KeyRound } from 'lucide-react-native';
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
import { validateEmail } from '@/utils/validation';

export function ForgotPasswordScreen() {
  const theme = useTheme();
  const { sendPasswordReset, supabaseConfigured } = useAccessibility();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const emailErr = validateEmail(email);
    setError(emailErr);
    if (emailErr) {
      setFeedback(null);
      setSubmitError(null);
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    setSubmitError(null);
    try {
      const result = await sendPasswordReset(email);
      if (!result.ok) {
        setSubmitError(result.message);
      } else {
        setFeedback(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <ScreenHeader
            title="Reset Password"
            subtitle="Enter your registered email to send a password recovery link."
          />

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <AccessibleInput
              label="Registered Email"
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              errorText={error}
            />

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Send password reset email"
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              {submitting ? (
                <ActivityIndicator size="small" color={theme.textInverse} />
              ) : (
                <KeyRound size={18} color={theme.textInverse} />
              )}
              <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                {submitting
                  ? 'Sending...'
                  : supabaseConfigured
                  ? 'Send Reset Link'
                  : 'Validate Reset Request'}
              </Text>
            </Pressable>

            {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

            {feedback ? (
              <View
                style={[
                  styles.feedbackBox,
                  { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
                ]}>
                <Text style={[styles.feedbackText, { color: theme.text }]}>{feedback}</Text>
              </View>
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
    gap: 14,
  },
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
  feedbackBox: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  feedbackText: { fontSize: 13, lineHeight: 19 },
});
