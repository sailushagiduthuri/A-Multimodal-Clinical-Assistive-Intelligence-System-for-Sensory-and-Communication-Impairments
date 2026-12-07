import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { MOCK_RECENT_ACTIVITY } from '@/constants/modules';
import {
  clearUserActivityLogs,
  fetchUserActivityLogs,
  fetchUserProfile,
  updateUserProfile,
} from '@/services/profileService';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase';
import {
  AccessibilityNeed,
  DemoUserProfile,
  FontScalePreset,
  RecentActivityItem,
} from '@/types/module';

const FONT_SCALE_MAP: Record<FontScalePreset, number> = {
  standard: 1.0,
  large: 1.15,
  extraLarge: 1.3,
};

interface AuthResult {
  ok: boolean;
  message: string;
  needsEmailConfirmation?: boolean;
}

interface AccessibilityContextValue {
  supabaseConfigured: boolean;
  authLoading: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  fontPreset: FontScalePreset;
  fontScale: number;
  highContrast: boolean;
  voiceFeedbackEnabled: boolean;
  hapticAlertsEnabled: boolean;
  onboardingCompleted: boolean;
  userProfile: DemoUserProfile;
  historyItems: RecentActivityItem[];
  setFontPreset: (preset: FontScalePreset) => void;
  setHighContrast: (enabled: boolean) => void;
  setVoiceFeedbackEnabled: (enabled: boolean) => void;
  setHapticAlertsEnabled: (enabled: boolean) => void;
  completeOnboarding: (needs: AccessibilityNeed[]) => void;
  resetOnboarding: () => void;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  register: (
    fullName: string,
    email: string,
    password: string,
    needs: AccessibilityNeed[]
  ) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  clearHistory: () => Promise<void>;
  restoreSampleHistory: () => void;
}

const DEFAULT_PROFILE: DemoUserProfile = {
  fullName: 'Guest User',
  email: 'preview@accessone.local',
  primaryNeeds: ['visual', 'hearing'],
  isPreviewSession: true,
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();

  const [authLoading, setAuthLoading] = useState<boolean>(supabaseConfigured);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [fontPreset, setFontPresetState] = useState<FontScalePreset>('standard');
  const [highContrast, setHighContrastState] = useState(false);
  const [voiceFeedbackEnabled, setVoiceFeedbackState] = useState(true);
  const [hapticAlertsEnabled, setHapticAlertsState] = useState(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState(true);
  const [userProfile, setUserProfile] = useState<DemoUserProfile>(DEFAULT_PROFILE);
  const [historyItems, setHistoryItems] = useState<RecentActivityItem[]>(
    supabaseConfigured ? [] : MOCK_RECENT_ACTIVITY
  );

  const loadSupabaseUserData = useCallback(
    async (userId: string, fallbackEmail: string, fallbackName?: string) => {
      try {
        const [profile, logs] = await Promise.all([
          fetchUserProfile(userId),
          fetchUserActivityLogs(userId),
        ]);

        if (profile) {
          setUserProfile({
            id: profile.id,
            fullName: profile.full_name || fallbackName || 'AccessOne User',
            email: profile.email || fallbackEmail,
            primaryNeeds:
              profile.primary_needs?.length > 0 ? profile.primary_needs : ['visual'],
            isPreviewSession: false,
          });
          setFontPresetState(profile.font_preset ?? 'standard');
          setHighContrastState(Boolean(profile.high_contrast));
          setVoiceFeedbackState(profile.voice_feedback_enabled ?? true);
          setHapticAlertsState(profile.haptic_alerts_enabled ?? true);
          setOnboardingCompleted(Boolean(profile.onboarding_completed));
        } else {
          setUserProfile({
            id: userId,
            fullName: fallbackName || 'AccessOne User',
            email: fallbackEmail,
            primaryNeeds: ['visual', 'hearing'],
            isPreviewSession: false,
          });
        }
        setHistoryItems(logs);
      } catch {
        setUserProfile({
          id: userId,
          fullName: fallbackName || 'AccessOne User',
          email: fallbackEmail,
          primaryNeeds: ['visual', 'hearing'],
          isPreviewSession: false,
        });
      }
    },
    []
  );

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data.session;
      if (session?.user) {
        setAccessToken(session.access_token);
        const fullName = session.user.user_metadata?.full_name as string | undefined;
        loadSupabaseUserData(session.user.id, session.user.email ?? '', fullName).finally(() => {
          if (active) setAuthLoading(false);
        });
      } else {
        setAuthLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        setAccessToken(session.access_token);
        const fullName = session.user.user_metadata?.full_name as string | undefined;
        loadSupabaseUserData(session.user.id, session.user.email ?? '', fullName);
      } else {
        setAccessToken(null);
        setUserProfile(DEFAULT_PROFILE);
        setHistoryItems([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadSupabaseUserData]);

  const syncProfilePatch = useCallback(
    (patch: Record<string, unknown>) => {
      if (userProfile.id && !userProfile.isPreviewSession) {
        updateUserProfile(userProfile.id, patch).catch(() => {
          // Local state remains responsive if network temporarily drops
        });
      }
    },
    [userProfile.id, userProfile.isPreviewSession]
  );

  const setFontPreset = useCallback(
    (preset: FontScalePreset) => {
      setFontPresetState(preset);
      syncProfilePatch({ font_preset: preset });
    },
    [syncProfilePatch]
  );

  const setHighContrast = useCallback(
    (enabled: boolean) => {
      setHighContrastState(enabled);
      syncProfilePatch({ high_contrast: enabled });
    },
    [syncProfilePatch]
  );

  const setVoiceFeedbackEnabled = useCallback(
    (enabled: boolean) => {
      setVoiceFeedbackState(enabled);
      syncProfilePatch({ voice_feedback_enabled: enabled });
    },
    [syncProfilePatch]
  );

  const setHapticAlertsEnabled = useCallback(
    (enabled: boolean) => {
      setHapticAlertsState(enabled);
      syncProfilePatch({ haptic_alerts_enabled: enabled });
    },
    [syncProfilePatch]
  );

  const completeOnboarding = useCallback(
    (needs: AccessibilityNeed[]) => {
      const nextNeeds = needs.length > 0 ? needs : userProfile.primaryNeeds;
      setUserProfile((prev) => ({ ...prev, primaryNeeds: nextNeeds }));
      setOnboardingCompleted(true);
      syncProfilePatch({ primary_needs: nextNeeds, onboarding_completed: true });
    },
    [syncProfilePatch, userProfile.primaryNeeds]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        const displayName = email.trim().split('@')[0] || 'AccessOne User';
        setUserProfile({
          fullName: displayName,
          email: email.trim(),
          primaryNeeds: userProfile.primaryNeeds,
          isPreviewSession: true,
        });
        return {
          ok: true,
          message:
            'Supabase keys are not configured in frontend/.env yet; signed in with a local preview session.',
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      if (data.session?.user) {
        setAccessToken(data.session.access_token);
        const fullName = data.session.user.user_metadata?.full_name as string | undefined;
        await loadSupabaseUserData(data.session.user.id, data.session.user.email ?? '', fullName);
      }

      return { ok: true, message: 'Signed in successfully.' };
    },
    [loadSupabaseUserData, userProfile.primaryNeeds]
  );

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      needs: AccessibilityNeed[]
    ): Promise<AuthResult> => {
      const supabase = getSupabaseClient();
      const selectedNeeds = needs.length > 0 ? needs : (['visual'] as AccessibilityNeed[]);

      if (!supabase) {
        setUserProfile({
          fullName: fullName.trim(),
          email: email.trim(),
          primaryNeeds: selectedNeeds,
          isPreviewSession: true,
        });
        return {
          ok: true,
          message:
            'Supabase keys are not configured in frontend/.env yet; created a local preview profile.',
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      if (data.user && data.session) {
        setAccessToken(data.session.access_token);
        await updateUserProfile(data.user.id, {
          full_name: fullName.trim(),
          email: email.trim(),
          primary_needs: selectedNeeds,
        });
        await loadSupabaseUserData(data.user.id, email.trim(), fullName.trim());
        return { ok: true, message: 'Account created and signed in.' };
      }

      return {
        ok: true,
        needsEmailConfirmation: true,
        message:
          'Account created! Please check your email inbox to confirm your address before signing in.',
      };
    },
    [loadSupabaseUserData]
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        ok: true,
        message: `Email "${email.trim()}" validated. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in frontend/.env to send real reset emails.`,
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      return { ok: false, message: error.message };
    }
    return {
      ok: true,
      message: `Password reset instructions have been sent to ${email.trim()}.`,
    };
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAccessToken(null);
    setUserProfile(DEFAULT_PROFILE);
    setHistoryItems(supabase ? [] : MOCK_RECENT_ACTIVITY);
  }, []);

  const refreshHistory = useCallback(async () => {
    if (userProfile.id && !userProfile.isPreviewSession) {
      const logs = await fetchUserActivityLogs(userProfile.id);
      setHistoryItems(logs);
    }
  }, [userProfile.id, userProfile.isPreviewSession]);

  const clearHistory = useCallback(async () => {
    if (userProfile.id && !userProfile.isPreviewSession) {
      await clearUserActivityLogs(userProfile.id);
    }
    setHistoryItems([]);
  }, [userProfile.id, userProfile.isPreviewSession]);

  const restoreSampleHistory = useCallback(() => {
    if (userProfile.isPreviewSession) {
      setHistoryItems(MOCK_RECENT_ACTIVITY);
    }
  }, [userProfile.isPreviewSession]);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      supabaseConfigured,
      authLoading,
      isAuthenticated: Boolean(userProfile.id && !userProfile.isPreviewSession),
      accessToken,
      fontPreset,
      fontScale: FONT_SCALE_MAP[fontPreset],
      highContrast,
      voiceFeedbackEnabled,
      hapticAlertsEnabled,
      onboardingCompleted,
      userProfile,
      historyItems,
      setFontPreset,
      setHighContrast,
      setVoiceFeedbackEnabled,
      setHapticAlertsEnabled,
      completeOnboarding,
      resetOnboarding: () => setOnboardingCompleted(false),
      signIn,
      register,
      sendPasswordReset,
      signOut,
      refreshHistory,
      clearHistory,
      restoreSampleHistory,
    }),
    [
      supabaseConfigured,
      authLoading,
      userProfile,
      accessToken,
      fontPreset,
      highContrast,
      voiceFeedbackEnabled,
      hapticAlertsEnabled,
      onboardingCompleted,
      historyItems,
      setFontPreset,
      setHighContrast,
      setVoiceFeedbackEnabled,
      setHapticAlertsEnabled,
      completeOnboarding,
      signIn,
      register,
      sendPasswordReset,
      signOut,
      refreshHistory,
      clearHistory,
      restoreSampleHistory,
    ]
  );

  return (
    <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
