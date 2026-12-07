export type SafetyWorkflowMode = 'test_simulation' | 'live_sms_handoff';

export interface EmergencyContact {
  id: string;
  contact_name: string;
  relationship: string;
  phone_number: string;
  is_primary: boolean;
}

export interface SOSEventRecord {
  id: string;
  status: 'confirmed_test' | 'dispatched' | 'cancelled';
  message_preview: string;
  location_shared: boolean;
  latitude?: number | null;
  longitude?: number | null;
  created_at: string;
}

export interface EmergencyMessageResponse {
  status: 'confirmed_test' | 'ready_for_device_sms';
  generated_message: string;
  maps_link?: string | null;
  location_included: boolean;
  contacts_targeted: string[];
  safety_note: string;
}
