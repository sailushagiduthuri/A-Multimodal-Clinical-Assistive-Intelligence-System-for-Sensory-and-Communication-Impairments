import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  MessageSquareWarning,
  PhoneCall,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { MaxContentWidth, MIN_TOUCH_TARGET, Palette, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { AppConfig, getDefaultApiBaseUrl } from '@/services/config';
import { insertUserActivityLog } from '@/services/profileService';
import {
  addEmergencyContact,
  clearSosHistory,
  deleteEmergencyContact,
  fetchEmergencyContacts,
  fetchSosHistory,
  insertSosEvent,
  prepareSosMessageOnBackend,
} from '@/services/safetyService';
import {
  EmergencyContact,
  EmergencyMessageResponse,
  SafetyWorkflowMode,
  SOSEventRecord,
} from '@/types/safety';

export function SafetyScreen() {
  const theme = useTheme();
  const {
    fontScale,
    hapticAlertsEnabled,
    isAuthenticated,
    userProfile,
    accessToken,
    refreshHistory,
  } = useAccessibility();

  const [backendUrl, setBackendUrl] = useState(getDefaultApiBaseUrl());
  const [workflowMode, setWorkflowMode] = useState<SafetyWorkflowMode>('test_simulation');
  const [customNote, setCustomNote] = useState('');

  // Location & Consent State
  const [locationPerm, setLocationPerm] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [locationConsent, setLocationConsent] = useState(false);
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy_meters?: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);

  // Trusted Contacts State
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [contactName, setContactName] = useState('');
  const [contactRelation, setContactRelation] = useState('Family');
  const [contactPhone, setContactPhone] = useState('');
  const [isPrimaryContact, setIsPrimaryContact] = useState(true);
  const [savingContact, setSavingContact] = useState(false);

  // SOS Confirmation & History State
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [preparingSos, setPreparingSos] = useState(false);
  const [sosResult, setSosResult] = useState<EmergencyMessageResponse | null>(null);
  const [sosHistory, setSosHistory] = useState<SOSEventRecord[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Location.getForegroundPermissionsAsync()
      .then((res) => {
        if (active) setLocationPerm(res.granted ? 'granted' : 'denied');
      })
      .catch(() => {
        if (active) setLocationPerm('denied');
      });

    if (isAuthenticated && userProfile.id) {
      Promise.all([
        fetchEmergencyContacts(userProfile.id),
        fetchSosHistory(userProfile.id),
      ])
        .then(([cList, historyList]) => {
          if (!active) return;
          setContacts(cList);
          setSosHistory(historyList);
        })
        .catch(() => {
          // Keep UI interactive if initial load fails
        });
    }

    return () => {
      active = false;
    };
  }, [isAuthenticated, userProfile.id]);

  const requestLocationAccess = async (): Promise<boolean> => {
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      setLocationPerm(res.granted ? 'granted' : 'denied');
      if (!res.granted) {
        setLocationConsent(false);
        setErrorText('Location permission was denied. SOS will run without GPS coordinates.');
      } else {
        setErrorText(null);
      }
      return res.granted;
    } catch {
      setErrorText('Could not request location permission on this device.');
      return false;
    }
  };

  const fetchCurrentCoordinates = async () => {
    const granted = locationPerm === 'granted' ? true : await requestLocationAccess();
    if (!granted) return null;

    setLocating(true);
    setErrorText(null);
    try {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const next = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy_meters: pos.coords.accuracy ?? undefined,
      };
      setCoords(next);
      return next;
    } catch {
      setErrorText('Unable to read GPS location right now. Ensure device Location is turned on.');
      return null;
    } finally {
      setLocating(false);
    }
  };

  const handleToggleLocationConsent = async (enabled: boolean) => {
    if (!enabled) {
      setLocationConsent(false);
      return;
    }
    const granted = locationPerm === 'granted' ? true : await requestLocationAccess();
    if (!granted) return;
    setLocationConsent(true);
    await fetchCurrentCoordinates();
  };

  const handleAddContact = async () => {
    const cleanName = contactName.trim();
    const cleanPhone = contactPhone.trim();
    if (cleanName.length < 2) {
      setErrorText('Enter a valid contact name (at least 2 characters).');
      return;
    }
    if (cleanPhone.replace(/[^\d+]/g, '').length < 7) {
      setErrorText('Enter a valid phone number (at least 7 digits).');
      return;
    }

    setSavingContact(true);
    setErrorText(null);
    try {
      if (isAuthenticated && userProfile.id) {
        const created = await addEmergencyContact(userProfile.id, {
          contact_name: cleanName,
          relationship: contactRelation.trim() || 'Family',
          phone_number: cleanPhone,
          is_primary: isPrimaryContact,
        });
        setContacts((prev) => [created, ...prev]);
      } else {
        setContacts((prev) => [
          {
            id: `local-${Date.now()}`,
            contact_name: cleanName,
            relationship: contactRelation.trim() || 'Family',
            phone_number: cleanPhone,
            is_primary: isPrimaryContact,
          },
          ...prev,
        ]);
      }
      setContactName('');
      setContactPhone('');
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Failed to save emergency contact.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleRemoveContact = async (contactId: string) => {
    try {
      if (isAuthenticated && userProfile.id && !contactId.startsWith('local-')) {
        await deleteEmergencyContact(userProfile.id, contactId);
      }
      setContacts((prev) => prev.filter((c) => c.id !== contactId));
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Could not delete contact.');
    }
  };

  const handleConfirmSos = async () => {
    setConfirmModalVisible(false);
    setPreparingSos(true);
    setErrorText(null);

    try {
      let activeLocation = coords;
      if (locationConsent && !activeLocation) {
        activeLocation = await fetchCurrentCoordinates();
      }

      const response = await prepareSosMessageOnBackend({
        userName: userProfile.fullName,
        contactNames: contacts.map((c) => `${c.contact_name} (${c.phone_number})`),
        customNote: customNote.trim(),
        locationConsented: locationConsent && Boolean(activeLocation),
        location: locationConsent ? activeLocation : null,
        mode: workflowMode,
        userConfirmed: true,
        backendUrl,
        accessToken,
      });

      setSosResult(response);

      if (hapticAlertsEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }

      if (workflowMode === 'live_sms_handoff' && Platform.OS !== 'web') {
        void handleOpenDeviceSms(response.generated_message);
      }

      const recordStatus =
        workflowMode === 'test_simulation' ? 'confirmed_test' : 'dispatched';

      if (isAuthenticated && userProfile.id) {
        const savedEvent = await insertSosEvent(userProfile.id, {
          status: recordStatus,
          message_preview: response.generated_message,
          location_shared: response.location_included,
          latitude: response.location_included ? activeLocation?.latitude : null,
          longitude: response.location_included ? activeLocation?.longitude : null,
        });
        setSosHistory((prev) => [savedEvent, ...prev]);

        insertUserActivityLog(
          userProfile.id,
          'safety',
          `safety_${recordStatus}`,
          response.safety_note.slice(0, 140)
        )
          .then(() => refreshHistory())
          .catch(() => {});
      } else {
        setSosHistory((prev) => [
          {
            id: `local-sos-${Date.now()}`,
            status: recordStatus,
            message_preview: response.generated_message,
            location_shared: response.location_included,
            latitude: response.location_included ? activeLocation?.latitude : null,
            longitude: response.location_included ? activeLocation?.longitude : null,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Failed to prepare SOS workflow.');
    } finally {
      setPreparingSos(false);
    }
  };

  const buildSmsUrl = (message: string): string => {
    const cleanNumbers = contacts
      .map((c) => c.phone_number.replace(/[^\d+]/g, ''))
      .filter(Boolean);
    const recipients = cleanNumbers.join(Platform.OS === 'android' ? ',' : ',');
    const separator = Platform.OS === 'ios' ? '&' : '?';
    return `sms:${recipients}${separator}body=${encodeURIComponent(message)}`;
  };

  const handleOpenDeviceSms = async (messageOverride?: string) => {
    const message = messageOverride ?? sosResult?.generated_message;
    if (!message) return;
    const smsUrl = buildSmsUrl(message);
    try {
      await Linking.openURL(smsUrl);
    } catch {
      setErrorText(
        'Could not open the SMS app directly. Use "Share via WhatsApp / Apps" below to send the SOS message.'
      );
    }
  };

  const handleShareSosMessage = async () => {
    if (!sosResult?.generated_message) return;
    try {
      await Share.share({
        message: sosResult.generated_message,
        title: 'AccessOne AI Emergency SOS',
      });
    } catch {
      setErrorText('Unable to open share sheet on this device.');
    }
  };

  const handleClearSosHistory = async () => {
    if (isAuthenticated && userProfile.id) {
      await clearSosHistory(userProfile.id);
    }
    setSosHistory([]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <ScreenHeader
            title="Safety Assist"
            subtitle="Trusted emergency contacts, consented GPS sharing, and confirmed SOS alerts."
            backLabel="Dashboard"
          />

          {/* Emergency SOS Trigger Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: theme.moduleAccent.safety.border,
              },
            ]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                SOS Workflow Mode
              </Text>
              <View style={[styles.badge, { backgroundColor: theme.badgeBackground }]}>
                <Text style={[styles.badgeText, { color: theme.badgeText }]}>
                  {workflowMode === 'test_simulation' ? 'Safe Test Mode' : 'SMS App Handoff'}
                </Text>
              </View>
            </View>

            <View style={styles.modeRow}>
              <Pressable
                onPress={() => setWorkflowMode('test_simulation')}
                accessibilityRole="button"
                accessibilityState={{ selected: workflowMode === 'test_simulation' }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor:
                      workflowMode === 'test_simulation'
                        ? theme.primary
                        : theme.backgroundElement,
                    borderColor:
                      workflowMode === 'test_simulation' ? theme.primary : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color:
                        workflowMode === 'test_simulation'
                          ? theme.textInverse
                          : theme.text,
                    },
                  ]}>
                  Safe Test Mode
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setWorkflowMode('live_sms_handoff')}
                accessibilityRole="button"
                accessibilityState={{ selected: workflowMode === 'live_sms_handoff' }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor:
                      workflowMode === 'live_sms_handoff'
                        ? Palette.red600
                        : theme.backgroundElement,
                    borderColor:
                      workflowMode === 'live_sms_handoff' ? Palette.red600 : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color:
                        workflowMode === 'live_sms_handoff'
                          ? Palette.white
                          : theme.text,
                    },
                  ]}>
                  SMS Handoff Mode
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={customNote}
              onChangeText={setCustomNote}
              placeholder="Optional emergency note (e.g., Need medical assistance)"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                {
                  color: theme.text,
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            />

            <Pressable
              onPress={() => setConfirmModalVisible(true)}
              disabled={preparingSos}
              accessibilityRole="button"
              accessibilityLabel="Emergency SOS. Opens confirmation dialog before preparing alert."
              style={({ pressed }) => [
                styles.sosButton,
                { opacity: pressed ? 0.88 : 1 },
              ]}>
              {preparingSos ? (
                <ActivityIndicator size="small" color={Palette.white} />
              ) : (
                <ShieldAlert size={28} color={Palette.white} />
              )}
              <View>
                <Text style={styles.sosTitle}>
                  {preparingSos ? 'Preparing SOS...' : 'EMERGENCY SOS'}
                </Text>
                <Text style={styles.sosSub}>
                  Tap for 2-step confirmation ({workflowMode === 'test_simulation' ? 'No real alert sent' : 'Prepares SMS'})
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Consented Location Sharing */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.rowBetween}>
              <View style={styles.switchText}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Consented Location Sharing
                </Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  Permission: {locationPerm === 'granted' ? 'Granted' : 'Not Granted'}
                </Text>
              </View>
              <Switch
                value={locationConsent}
                onValueChange={(v) => void handleToggleLocationConsent(v)}
                accessibilityLabel="Toggle user-consented location sharing"
              />
            </View>

            <View style={styles.locationActions}>
              <Pressable
                onPress={() => void fetchCurrentCoordinates()}
                disabled={locating}
                accessibilityRole="button"
                accessibilityLabel="Check current GPS coordinates"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                ]}>
                {locating ? (
                  <ActivityIndicator size="small" color={theme.accent} />
                ) : (
                  <MapPin size={16} color={theme.accent} />
                )}
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                  {locating ? 'Locating...' : 'Refresh GPS Preview'}
                </Text>
              </Pressable>
            </View>

            {coords ? (
              <Text style={[styles.cardSub, { color: theme.accent, fontWeight: '600' }]}>
                Current coordinates: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                {locationConsent
                  ? ' (will be included when confirmed)'
                  : ' (sharing consent is OFF)'}
              </Text>
            ) : null}
          </View>

          {!AppConfig.apiBaseUrl && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                FastAPI Backend URL:
              </Text>
              <TextInput
                value={backendUrl}
                onChangeText={setBackendUrl}
                placeholder="http://192.168.1.4:8000"
                placeholderTextColor={theme.textSecondary}
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
              />
            </View>
          )}

          {errorText ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.card,
                {
                  backgroundColor: theme.moduleAccent.safety.bg,
                  borderColor: theme.moduleAccent.safety.border,
                },
              ]}>
              <Text style={[styles.cardTitle, { color: theme.moduleAccent.safety.fg }]}>
                Safety Assist Notice
              </Text>
              <Text style={[styles.cardSub, { color: theme.moduleAccent.safety.fg }]}>
                {errorText}
              </Text>
            </View>
          ) : null}

          {/* Generated SOS Output Card */}
          {sosResult ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.accent },
              ]}>
              <View style={styles.rowBetween}>
                <View style={styles.inlineRow}>
                  <CheckCircle2 size={18} color={theme.accent} />
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {sosResult.status === 'confirmed_test'
                      ? 'Confirmed Test Completed'
                      : 'SOS Message Ready'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                {sosResult.safety_note}
              </Text>
              <View
                style={[
                  styles.messageBox,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text
                  selectable
                  style={[
                    styles.messageText,
                    { color: theme.text, fontSize: 14 * fontScale },
                  ]}>
                  {sosResult.generated_message}
                </Text>
              </View>

              {sosResult.status === 'ready_for_device_sms' && (
                <View style={styles.handoffActions}>
                  <Pressable
                    onPress={() => void handleOpenDeviceSms()}
                    accessibilityRole="button"
                    accessibilityLabel="Open phone SMS app with prepared emergency message"
                    style={[styles.smsBtn, { backgroundColor: Palette.red600 }]}>
                    <PhoneCall size={18} color={Palette.white} />
                    <Text style={styles.smsBtnText}>Open Phone SMS App</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => void handleShareSosMessage()}
                    accessibilityRole="button"
                    accessibilityLabel="Share emergency message via WhatsApp or other apps"
                    style={[
                      styles.secondaryBtn,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                      Share via WhatsApp / Other Apps
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : null}

          {/* Trusted Emergency Contacts */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.inlineRow}>
              <UserPlus size={18} color={theme.accent} />
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Trusted Emergency Contacts ({contacts.length})
              </Text>
            </View>

            <TextInput
              value={contactName}
              onChangeText={setContactName}
              placeholder="Contact full name"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                {
                  color: theme.text,
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            />
            <View style={styles.contactInputRow}>
              <TextInput
                value={contactRelation}
                onChangeText={setContactRelation}
                placeholder="Relation (e.g. Parent)"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
              />
              <TextInput
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="Phone number"
                placeholderTextColor={theme.textSecondary}
                keyboardType="phone-pad"
                style={[
                  styles.input,
                  {
                    flex: 1.4,
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
              />
            </View>

            <View style={styles.rowBetween}>
              <Text style={[styles.cardSub, { color: theme.text }]}>
                Mark as Primary Contact
              </Text>
              <Switch
                value={isPrimaryContact}
                onValueChange={setIsPrimaryContact}
                accessibilityLabel="Mark as primary emergency contact"
              />
            </View>

            <Pressable
              onPress={() => void handleAddContact()}
              disabled={savingContact}
              accessibilityRole="button"
              accessibilityLabel="Add emergency contact"
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Plus size={18} color={theme.textInverse} />
              <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                {savingContact ? 'Saving...' : 'Add Trusted Contact'}
              </Text>
            </Pressable>

            {contacts.length === 0 ? (
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                No emergency contacts added yet.
              </Text>
            ) : (
              <View style={styles.listGap}>
                {contacts.map((c) => (
                  <View
                    key={c.id}
                    style={[
                      styles.contactItem,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.border,
                      },
                    ]}>
                    <View style={styles.contactInfo}>
                      <Text style={[styles.contactName, { color: theme.text }]}>
                        {c.contact_name} ({c.relationship})
                      </Text>
                      <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                        {c.phone_number} {c.is_primary ? '• Primary' : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void handleRemoveContact(c.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${c.contact_name}`}
                      style={styles.deleteIconBtn}>
                      <Trash2 size={18} color={Palette.red600} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* SOS History */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Emergency Workflow History ({sosHistory.length})
              </Text>
              {sosHistory.length > 0 && (
                <Pressable
                  onPress={() => void handleClearSosHistory()}
                  accessibilityRole="button"
                  accessibilityLabel="Clear SOS history">
                  <Text style={[styles.clearText, { color: Palette.red600 }]}>Clear</Text>
                </Pressable>
              )}
            </View>

            {sosHistory.length === 0 ? (
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                No SOS tests or alerts recorded yet.
              </Text>
            ) : (
              <View style={styles.listGap}>
                {sosHistory.map((ev) => (
                  <View
                    key={ev.id}
                    style={[
                      styles.historyCard,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Text style={[styles.historyStatus, { color: theme.accent }]}>
                      {ev.status === 'confirmed_test' ? 'TEST SIMULATION' : 'SMS PREPARED'} •{' '}
                      {new Date(ev.created_at).toLocaleString()}
                    </Text>
                    <Text style={[styles.cardSub, { color: theme.text }]} numberOfLines={3}>
                      {ev.message_preview}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Safety Assurance Notice */}
          <View
            style={[
              styles.disclaimerCard,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}>
            <ShieldCheck size={18} color={theme.accent} />
            <Text style={[styles.cardSub, { color: theme.textSecondary, flex: 1 }]}>
              Safety Assist requires explicit 2-step confirmation before preparing an SOS
              message and never sends real emergency messages during testing.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Two-Step Accidental-Activation Confirmation Modal */}
      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View
            accessibilityViewIsModal
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.inlineRow}>
              <AlertTriangle size={24} color={Palette.red600} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Confirm Emergency SOS?
              </Text>
            </View>

            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {workflowMode === 'test_simulation'
                ? 'Mode: SAFE TEST SIMULATION — This will generate a preview message and log a test entry. No real SMS or emergency dispatch will be sent.'
                : 'Mode: DEVICE SMS HANDOFF — This will prepare your emergency message and let you open your phone SMS app to review and send.'}
            </Text>

            <View
              style={[
                styles.modalSummary,
                { backgroundColor: theme.backgroundElement },
              ]}>
              <MessageSquareWarning size={16} color={theme.accent} />
              <Text style={[styles.cardSub, { color: theme.text, flex: 1 }]}>
                Contacts: {contacts.length}{' '}
                {contacts.length === 0 ? '(Add a contact first to pre-fill SMS)' : ''} •
                Location sharing:{' '}
                {locationConsent
                  ? 'ON (GPS link included)'
                  : 'OFF (turn on Consented Location Sharing to include GPS)'}
              </Text>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setConfirmModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancel SOS activation"
                style={[
                  styles.modalCancelBtn,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                ]}>
                <Text style={[styles.modalBtnText, { color: theme.text }]}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={() => void handleConfirmSos()}
                accessibilityRole="button"
                accessibilityLabel="Confirm and run SOS workflow"
                style={[styles.modalConfirmBtn, { backgroundColor: Palette.red600 }]}>
                <Text style={[styles.modalBtnText, { color: Palette.white }]}>
                  Confirm SOS
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: Spacing.three, alignItems: 'center', paddingBottom: Spacing.five },
  container: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 13, lineHeight: 19 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  badgeText: { fontSize: 11, fontWeight: '700' },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET - 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  modeBtnText: { fontSize: 13, fontWeight: '700' },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 14,
  },
  sosButton: {
    minHeight: 76,
    borderRadius: Radius.xl,
    backgroundColor: Palette.red600,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: Spacing.three,
  },
  sosTitle: { color: Palette.white, fontSize: 18, fontWeight: '900', letterSpacing: 0.6 },
  sosSub: { color: '#FEE2E2', fontSize: 12, fontWeight: '600' },
  switchText: { flex: 1, gap: 2 },
  locationActions: { flexDirection: 'row', gap: 8 },
  secondaryBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
  messageBox: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  messageText: { lineHeight: 20 },
  handoffActions: { gap: 8 },
  smsBtn: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  smsBtnText: { color: Palette.white, fontSize: 15, fontWeight: '800' },
  contactInputRow: { flexDirection: 'row', gap: 8 },
  primaryBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
  listGap: { gap: 8 },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 8,
  },
  contactInfo: { flex: 1, gap: 2 },
  contactName: { fontSize: 14, fontWeight: '700' },
  deleteIconBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { fontSize: 13, fontWeight: '700' },
  historyCard: {
    padding: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  historyStatus: { fontSize: 11, fontWeight: '800' },
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(7, 20, 38, 0.72)',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    padding: Spacing.four,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    gap: 14,
  },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  modalSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.two,
    borderRadius: Radius.md,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancelBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmBtn: {
    flex: 1.2,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: { fontSize: 15, fontWeight: '800' },
});
