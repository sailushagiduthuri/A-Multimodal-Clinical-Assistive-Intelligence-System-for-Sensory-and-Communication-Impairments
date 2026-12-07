import { getDefaultApiBaseUrl } from '@/services/config';
import { getSupabaseClient } from '@/services/supabase';
import {
  EmergencyContact,
  EmergencyMessageResponse,
  SafetyWorkflowMode,
  SOSEventRecord,
} from '@/types/safety';

export async function fetchEmergencyContacts(userId: string): Promise<EmergencyContact[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('emergency_contacts')
    .select('id, contact_name, relationship, phone_number, is_primary')
    .eq('user_id', userId)
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as EmergencyContact[];
}

export async function addEmergencyContact(
  userId: string,
  contact: Omit<EmergencyContact, 'id'>
): Promise<EmergencyContact> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('emergency_contacts')
    .insert({
      user_id: userId,
      contact_name: contact.contact_name,
      relationship: contact.relationship,
      phone_number: contact.phone_number,
      is_primary: contact.is_primary,
    })
    .select('id, contact_name, relationship, phone_number, is_primary')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as EmergencyContact;
}

export async function deleteEmergencyContact(userId: string, contactId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase
    .from('emergency_contacts')
    .delete()
    .eq('id', contactId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchSosHistory(userId: string): Promise<SOSEventRecord[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('sos_events')
    .select('id, status, message_preview, location_shared, latitude, longitude, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as SOSEventRecord[];
}

export async function insertSosEvent(
  userId: string,
  event: Omit<SOSEventRecord, 'id' | 'created_at'>
): Promise<SOSEventRecord> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('sos_events')
    .insert({
      user_id: userId,
      status: event.status,
      message_preview: event.message_preview,
      location_shared: event.location_shared,
      latitude: event.latitude ?? null,
      longitude: event.longitude ?? null,
    })
    .select('id, status, message_preview, location_shared, latitude, longitude, created_at')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as SOSEventRecord;
}

export async function clearSosHistory(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.from('sos_events').delete().eq('user_id', userId);
  if (error) {
    throw new Error(error.message);
  }
}

export async function prepareSosMessageOnBackend(params: {
  userName: string;
  contactNames: string[];
  customNote?: string;
  locationConsented: boolean;
  location?: { latitude: number; longitude: number; accuracy_meters?: number } | null;
  mode: SafetyWorkflowMode;
  userConfirmed: boolean;
  backendUrl?: string;
  accessToken?: string | null;
}): Promise<EmergencyMessageResponse> {
  const baseUrl = (params.backendUrl?.trim() || getDefaultApiBaseUrl()).replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('FastAPI Backend URL is not set.');
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.accessToken) {
    headers.Authorization = `Bearer ${params.accessToken}`;
  }

  const response = await fetch(`${baseUrl}/api/v1/safety/prepare-sos`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      user_name: params.userName,
      contact_names: params.contactNames,
      custom_note: params.customNote || null,
      location_consented: params.locationConsented,
      location: params.location ?? null,
      mode: params.mode,
      user_confirmed: params.userConfirmed,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      typeof payload?.detail === 'string'
        ? payload.detail
        : `Backend error (HTTP ${response.status})`;
    throw new Error(detail);
  }
  return payload as EmergencyMessageResponse;
}
