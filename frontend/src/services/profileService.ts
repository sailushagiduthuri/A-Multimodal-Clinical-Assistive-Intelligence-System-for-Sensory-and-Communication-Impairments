import { getSupabaseClient } from '@/services/supabase';
import {
  AccessibilityNeed,
  FontScalePreset,
  ModuleId,
  RecentActivityItem,
} from '@/types/module';

export interface ProfileRow {
  id: string;
  full_name: string;
  email: string | null;
  primary_needs: AccessibilityNeed[];
  font_preset: FontScalePreset;
  high_contrast: boolean;
  voice_feedback_enabled: boolean;
  haptic_alerts_enabled: boolean;
  onboarding_completed: boolean;
}

const MODULE_LABELS: Record<ModuleId, string> = {
  vision: 'Vision AI',
  hearing: 'Hearing Assist',
  sign: 'Sign Bridge',
  safety: 'Safety Assist',
};

export async function fetchUserProfile(userId: string): Promise<ProfileRow | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, full_name, email, primary_needs, font_preset, high_contrast, voice_feedback_enabled, haptic_alerts_enabled, onboarding_completed'
    )
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return (data as ProfileRow | null) ?? null;
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<Omit<ProfileRow, 'id'>>
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    ...updates,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchUserActivityLogs(userId: string): Promise<RecentActivityItem[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('activity_logs')
    .select('id, module_id, summary, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => {
    const moduleId = row.module_id as ModuleId;
    return {
      id: String(row.id),
      moduleId,
      moduleLabel: MODULE_LABELS[moduleId] ?? 'AccessOne',
      summary: String(row.summary),
      timestampLabel: new Date(String(row.created_at)).toLocaleString(),
      isMock: false,
    };
  });
}

export async function clearUserActivityLogs(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.from('activity_logs').delete().eq('user_id', userId);
  if (error) {
    throw new Error(error.message);
  }
}

export async function insertUserActivityLog(
  userId: string,
  moduleId: ModuleId,
  actionType: string,
  summary: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.from('activity_logs').insert({
    user_id: userId,
    module_id: moduleId,
    action_type: actionType,
    summary,
    metadata,
  });

  if (error) {
    throw new Error(error.message);
  }
}
