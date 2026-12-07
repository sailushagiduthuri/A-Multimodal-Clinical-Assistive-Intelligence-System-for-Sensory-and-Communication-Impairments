import {
  AudioModule,
  RecordingOptions,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  BellRing,
  Check,
  Copy,
  Mic,
  Radio,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { MaxContentWidth, MIN_TOUCH_TARGET, Palette, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { AppConfig, getDefaultApiBaseUrl } from '@/services/config';
import { transcribeAudioClip } from '@/services/hearingService';
import { insertUserActivityLog } from '@/services/profileService';
import { CaptionEntry, CaptionSizePreset, SoundEvent } from '@/types/hearing';

const LANGUAGES = [
  { code: 'en-US', label: 'English' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'auto', label: 'Auto' },
];

const CAPTION_FONT_SIZES: Record<CaptionSizePreset, number> = {
  md: 20,
  lg: 26,
  xl: 32,
};

const CHUNK_DURATION_MS = 3800;

const SPEECH_RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64000,
  isMeteringEnabled: true,
  android: {
    extension: '.m4a',
    sampleRate: 44100,
    outputFormat: 'mpeg4',
    audioEncoder: 'aac',
    audioSource: 'mic',
  },
};

export function HearingScreen() {
  const theme = useTheme();
  const {
    fontScale,
    hapticAlertsEnabled,
    isAuthenticated,
    userProfile,
    accessToken,
    refreshHistory,
  } = useAccessibility();

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [language, setLanguage] = useState('en-US');
  const [captionSize, setCaptionSize] = useState<CaptionSizePreset>('lg');
  const [vibrateOnAlert, setVibrateOnAlert] = useState(hapticAlertsEnabled);
  const [backendUrl, setBackendUrl] = useState(getDefaultApiBaseUrl());

  const [isLiveMode, setIsLiveMode] = useState(false);
  const [isSingleRecording, setIsSingleRecording] = useState(false);
  const [processingCount, setProcessingCount] = useState(0);

  const [liveCaption, setLiveCaption] = useState('');
  const [activeAlert, setActiveAlert] = useState<SoundEvent | null>(null);
  const [recentCaptions, setRecentCaptions] = useState<CaptionEntry[]>([]);
  const [rmsDb, setRmsDb] = useState<number | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const liveModeRef = useRef(false);
  const chunkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startChunkCycleRef = useRef<() => Promise<void>>(async () => {});

  const recorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS, (status) => {
    if (status.hasError && status.error) {
      setErrorText(`Recorder error: ${status.error}`);
    }
  });
  const recorderState = useAudioRecorderState(recorder, 200);

  useEffect(() => {
    AudioModule.getRecordingPermissionsAsync()
      .then((perm) => setHasPermission(perm.granted))
      .catch(() => setHasPermission(false));

    return () => {
      liveModeRef.current = false;
      if (chunkTimerRef.current) {
        clearTimeout(chunkTimerRef.current);
      }
      if (recorder.isRecording) {
        recorder.stop().catch(() => {});
      }
    };
  }, [recorder]);

  const requestMicPermission = async (): Promise<boolean> => {
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      setHasPermission(perm.granted);
      if (!perm.granted) {
        setErrorText('Microphone permission is required for Hearing Assist.');
      } else {
        setErrorText(null);
      }
      return perm.granted;
    } catch {
      setErrorText('Unable to request microphone permission on this device.');
      return false;
    }
  };

  const triggerAlertFeedback = useCallback(
    (events: SoundEvent[]) => {
      const urgent =
        events.find((e) => e.severity === 'critical') ??
        events.find((e) => e.severity === 'warning') ??
        events[0] ??
        null;

      if (!urgent) return;
      setActiveAlert(urgent);

      if (vibrateOnAlert && urgent.should_vibrate) {
        if (Platform.OS !== 'web') {
          Vibration.vibrate([0, 220, 120, 220]);
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }
    },
    [vibrateOnAlert]
  );

  const processRecordedUri = useCallback(
    async (uri: string) => {
      setProcessingCount((c) => c + 1);
      setErrorText(null);

      try {
        const res = await transcribeAudioClip({
          uri,
          language,
          backendUrl,
          accessToken,
        });

        setRmsDb(res.rms_db);
        if (res.sound_events.length > 0) {
          triggerAlertFeedback(res.sound_events);
        }

        const cleaned = res.transcript.trim();
        if (cleaned) {
          setLiveCaption(cleaned);
          const entry: CaptionEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text: cleaned,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            soundEvents: res.sound_events,
          };
          setRecentCaptions((prev) => [entry, ...prev].slice(0, 25));

          if (isAuthenticated && userProfile.id) {
            insertUserActivityLog(
              userProfile.id,
              'hearing',
              'hearing_caption',
              cleaned.slice(0, 140),
              { language: res.language, events: res.sound_events.map((e) => e.label) }
            )
              .then(() => refreshHistory())
              .catch(() => {});
          }
        }
      } catch (err) {
        setErrorText(err instanceof Error ? err.message : 'Audio analysis failed.');
      } finally {
        setProcessingCount((c) => Math.max(0, c - 1));
      }
    },
    [
      accessToken,
      backendUrl,
      isAuthenticated,
      language,
      refreshHistory,
      triggerAlertFeedback,
      userProfile.id,
    ]
  );

  const startChunkCycle = useCallback(async () => {
    if (!liveModeRef.current) return;

    try {
      await recorder.prepareToRecordAsync(SPEECH_RECORDING_OPTIONS);
      recorder.record();
    } catch (err) {
      liveModeRef.current = false;
      setIsLiveMode(false);
      setErrorText(err instanceof Error ? err.message : 'Failed to start microphone.');
      return;
    }

    chunkTimerRef.current = setTimeout(async () => {
      if (!liveModeRef.current) return;
      try {
        await recorder.stop();
        await new Promise((r) => setTimeout(r, 120));
        const finishedUri = recorder.uri;
        if (finishedUri) {
          void processRecordedUri(finishedUri);
        }
      } catch {
        // Ignore transient stop error between chunks
      }

      if (liveModeRef.current) {
        void startChunkCycleRef.current();
      }
    }, CHUNK_DURATION_MS);
  }, [processRecordedUri, recorder]);

  useEffect(() => {
    startChunkCycleRef.current = startChunkCycle;
  }, [startChunkCycle]);

  const handleToggleLiveMode = async () => {
    if (isLiveMode) {
      liveModeRef.current = false;
      setIsLiveMode(false);
      if (chunkTimerRef.current) {
        clearTimeout(chunkTimerRef.current);
        chunkTimerRef.current = null;
      }
      if (recorder.isRecording) {
        try {
          await recorder.stop();
          await new Promise((r) => setTimeout(r, 120));
          const finalUri = recorder.uri;
          if (finalUri) {
            void processRecordedUri(finalUri);
          }
        } catch {
          // Ignore stop error on shutdown
        }
      }
      return;
    }

    if (isSingleRecording) return;
    const granted = hasPermission ? true : await requestMicPermission();
    if (!granted) return;

    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    });
    await new Promise((r) => setTimeout(r, 150));

    setErrorText(null);
    liveModeRef.current = true;
    setIsLiveMode(true);
    void startChunkCycle();
  };

  const handleToggleSingleRecording = async () => {
    if (isLiveMode) return;

    if (isSingleRecording) {
      setIsSingleRecording(false);
      try {
        await recorder.stop();
        await new Promise((r) => setTimeout(r, 120));
        const uri = recorder.uri;
        if (uri) {
          await processRecordedUri(uri);
        }
      } catch (err) {
        setErrorText(err instanceof Error ? err.message : 'Failed to stop recording.');
      }
      return;
    }

    const granted = hasPermission ? true : await requestMicPermission();
    if (!granted) return;

    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    });
    await new Promise((r) => setTimeout(r, 150));

    setErrorText(null);
    try {
      await recorder.prepareToRecordAsync(SPEECH_RECORDING_OPTIONS);
      recorder.record();
      setIsSingleRecording(true);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Could not start recording.');
    }
  };

  const handleCopyCaptions = async () => {
    const combined =
      recentCaptions.length > 0
        ? recentCaptions
            .slice()
            .reverse()
            .map((c) => `[${c.timestamp}] ${c.text}`)
            .join('\n')
        : liveCaption;
    if (!combined.trim()) return;
    await Clipboard.setStringAsync(combined);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 1800);
  };

  // Normalize Expo metering (-60 dB .. 0 dB) into 0..100% meter bar
  const meterDb = recorderState.metering ?? -60;
  const meterPercent = Math.max(4, Math.min(100, Math.round(((meterDb + 60) / 60) * 100)));

  const alertColors =
    activeAlert?.severity === 'critical'
      ? theme.moduleAccent.safety
      : activeAlert?.severity === 'warning'
      ? { bg: '#FEF3C7', fg: '#92400E', border: '#FCD34D' }
      : theme.moduleAccent.hearing;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <ScreenHeader
            title="Hearing Assist"
            subtitle="Live speech captions and environmental sound notifications."
            backLabel="Dashboard"
          />

          {/* Microphone Permission Banner */}
          {hasPermission === false && (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.moduleAccent.safety.bg,
                  borderColor: theme.moduleAccent.safety.border,
                },
              ]}>
              <Text style={[styles.cardTitle, { color: theme.moduleAccent.safety.fg }]}>
                Microphone Permission Required
              </Text>
              <Text style={[styles.cardSub, { color: theme.moduleAccent.safety.fg }]}>
                Allow microphone access so Hearing Assist can transcribe speech and monitor
                environmental sounds.
              </Text>
              <Pressable
                onPress={() => void requestMicPermission()}
                accessibilityRole="button"
                accessibilityLabel="Allow Microphone Access"
                style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
                <Mic size={18} color={theme.textInverse} />
                <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                  Allow Microphone Access
                </Text>
              </Pressable>
            </View>
          )}

          {/* Language & Caption Size Controls */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Language</Text>
              <View style={styles.chipRow}>
                {LANGUAGES.map((lang) => {
                  const selected = language === lang.code;
                  return (
                    <Pressable
                      key={lang.code}
                      onPress={() => setLanguage(lang.code)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: selected
                            ? theme.primary
                            : theme.backgroundElement,
                          borderColor: selected ? theme.primary : theme.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.smallChipText,
                          { color: selected ? theme.textInverse : theme.text },
                        ]}>
                        {lang.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Caption Size</Text>
              <View style={styles.chipRow}>
                {(['md', 'lg', 'xl'] as CaptionSizePreset[]).map((sz) => {
                  const selected = captionSize === sz;
                  return (
                    <Pressable
                      key={sz}
                      onPress={() => setCaptionSize(sz)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: selected
                            ? theme.primary
                            : theme.backgroundElement,
                          borderColor: selected ? theme.primary : theme.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.smallChipText,
                          { color: selected ? theme.textInverse : theme.text },
                        ]}>
                        {sz.toUpperCase()}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.rowBetween}>
              <View style={styles.switchText}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Vibration Alerts
                </Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  Vibrate on alarms, sirens, horns, or door knocks.
                </Text>
              </View>
              <Switch
                value={vibrateOnAlert}
                onValueChange={setVibrateOnAlert}
                accessibilityLabel="Toggle vibration alerts for urgent sounds"
              />
            </View>
          </View>

          {/* Listening Controls & Live Meter */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.rowBetween}>
              <View style={styles.meterLabelRow}>
                <Volume2 size={18} color={theme.accent} />
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {isLiveMode
                    ? 'Listening (Near-Real-Time)'
                    : isSingleRecording
                    ? 'Recording Single Clip'
                    : 'Microphone Standby'}
                </Text>
              </View>
              {processingCount > 0 && (
                <ActivityIndicator size="small" color={theme.accent} />
              )}
            </View>

            <View
              style={[
                styles.meterTrack,
                { backgroundColor: theme.backgroundElement },
              ]}>
              <View
                style={[
                  styles.meterFill,
                  {
                    width: `${recorderState.isRecording ? meterPercent : 4}%`,
                    backgroundColor: recorderState.isRecording
                      ? theme.accent
                      : theme.border,
                  },
                ]}
              />
            </View>

            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {recorderState.isRecording
                ? `Recording ${(recorderState.durationMillis / 1000).toFixed(1)}s • Level: ${Math.round(meterDb)} dB`
                : rmsDb !== null
                ? `Last clip RMS: ${rmsDb} dB`
                : 'Tap Start Live Captions for continuous 4-second caption updates.'}
            </Text>

            <View style={styles.controlsRow}>
              <Pressable
                onPress={() => void handleToggleLiveMode()}
                disabled={isSingleRecording}
                accessibilityRole="button"
                accessibilityLabel={
                  isLiveMode ? 'Stop live captions' : 'Start live captions'
                }
                style={[
                  styles.primaryBtn,
                  {
                    flex: 1.4,
                    backgroundColor: isLiveMode
                      ? Palette.red600
                      : isSingleRecording
                      ? theme.border
                      : theme.primary,
                  },
                ]}>
                {isLiveMode ? (
                  <Square size={18} color={Palette.white} />
                ) : (
                  <Radio size={18} color={theme.textInverse} />
                )}
                <Text
                  style={[
                    styles.primaryBtnText,
                    { color: isLiveMode ? Palette.white : theme.textInverse },
                  ]}>
                  {isLiveMode ? 'Stop Live' : 'Start Live Captions'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleToggleSingleRecording()}
                disabled={isLiveMode}
                accessibilityRole="button"
                accessibilityLabel={
                  isSingleRecording ? 'Stop and transcribe clip' : 'Record single clip'
                }
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: isSingleRecording
                      ? Palette.red600
                      : theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}>
                <Mic
                  size={18}
                  color={isSingleRecording ? Palette.white : theme.text}
                />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: isSingleRecording ? Palette.white : theme.text },
                  ]}>
                  {isSingleRecording ? 'Stop Clip' : 'Single Clip'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Visual Sound Alert Banner */}
          {activeAlert ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.alertCard,
                {
                  backgroundColor: alertColors.bg,
                  borderColor: alertColors.border,
                },
              ]}>
              <BellRing size={22} color={alertColors.fg} />
              <View style={styles.alertTextBlock}>
                <Text style={[styles.alertTitle, { color: alertColors.fg }]}>
                  Sound Detected: {activeAlert.label}
                </Text>
                <Text style={[styles.alertSub, { color: alertColors.fg }]}>
                  Confidence: {Math.round(activeAlert.confidence * 100)}% •{' '}
                  {activeAlert.should_vibrate ? 'Urgent Vibration Alert' : 'Informational'}
                </Text>
              </View>
            </View>
          ) : null}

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
                  styles.urlInput,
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
                Audio Processing Error
              </Text>
              <Text style={[styles.cardSub, { color: theme.moduleAccent.safety.fg }]}>
                {errorText}
              </Text>
            </View>
          ) : null}

          {/* Large Readable Live Caption Box */}
          <View
            style={[
              styles.captionBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderStrong,
              },
            ]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.captionBadge, { color: theme.accent }]}>
                LIVE CAPTIONS
              </Text>
              <View style={styles.captionTools}>
                <Pressable
                  onPress={() => void handleCopyCaptions()}
                  accessibilityRole="button"
                  accessibilityLabel="Copy captions to clipboard"
                  style={[
                    styles.toolBtn,
                    { backgroundColor: theme.backgroundElement },
                  ]}>
                  {copiedNotice ? (
                    <Check size={16} color={theme.accent} />
                  ) : (
                    <Copy size={16} color={theme.text} />
                  )}
                  <Text style={[styles.toolText, { color: theme.text }]}>
                    {copiedNotice ? 'Copied' : 'Copy'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setLiveCaption('');
                    setRecentCaptions([]);
                    setActiveAlert(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Clear captions"
                  style={[
                    styles.toolBtn,
                    { backgroundColor: theme.backgroundElement },
                  ]}>
                  <Trash2 size={16} color={theme.text} />
                  <Text style={[styles.toolText, { color: theme.text }]}>Clear</Text>
                </Pressable>
              </View>
            </View>

            <Text
              selectable
              style={[
                styles.captionText,
                {
                  color: liveCaption ? theme.text : theme.textSecondary,
                  fontSize: CAPTION_FONT_SIZES[captionSize] * fontScale,
                  lineHeight: CAPTION_FONT_SIZES[captionSize] * fontScale * 1.32,
                },
              ]}>
              {liveCaption ||
                'Speak near your microphone after starting Live Captions or Single Clip to view large readable text here.'}
            </Text>
          </View>

          {/* Recent Transcriptions */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Recent Transcriptions ({recentCaptions.length})
            </Text>
            {recentCaptions.length === 0 ? (
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                No speech segments transcribed in this session yet.
              </Text>
            ) : (
              <View style={styles.historyList}>
                {recentCaptions.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.historyItem,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Text style={[styles.historyTime, { color: theme.accent }]}>
                      {item.timestamp}
                    </Text>
                    <Text
                      style={[
                        styles.historyText,
                        { color: theme.text, fontSize: 15 * fontScale },
                      ]}>
                      {item.text}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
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
  chipRow: { flexDirection: 'row', gap: 6 },
  smallChip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  smallChipText: { fontSize: 12, fontWeight: '700' },
  switchText: { flex: 1, gap: 2 },
  meterLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meterTrack: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: Radius.pill },
  controlsRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    minHeight: MIN_TOUCH_TARGET + 6,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.three,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '800' },
  secondaryBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 6,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.two,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
  },
  alertTextBlock: { flex: 1, gap: 2 },
  alertTitle: { fontSize: 15, fontWeight: '800' },
  alertSub: { fontSize: 12, fontWeight: '600' },
  urlInput: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 14,
  },
  captionBox: {
    minHeight: 190,
    padding: Spacing.three,
    borderRadius: Radius.xl,
    borderWidth: 2,
    gap: 12,
  },
  captionBadge: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  captionTools: { flexDirection: 'row', gap: 8 },
  toolBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toolText: { fontSize: 12, fontWeight: '700' },
  captionText: { fontWeight: '700' },
  historyList: { gap: 8 },
  historyItem: {
    padding: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  historyTime: { fontSize: 11, fontWeight: '700' },
  historyText: { lineHeight: 21 },
});
