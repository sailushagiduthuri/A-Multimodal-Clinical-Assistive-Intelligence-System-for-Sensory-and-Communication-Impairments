import {
  AudioModule,
  RecordingOptions,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import {
  BookOpen,
  Camera,
  Hand,
  ImagePlus,
  Info,
  Mic,
  RefreshCw,
  Send,
  Square,
  SwitchCamera,
  Volume2,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ISLSignCard } from '@/components/ISLSignCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { HandLandmarkOverlay } from '@/components/SignPoseDiagram';
import { MaxContentWidth, MIN_TOUCH_TARGET, Palette, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';
import { AppConfig, getDefaultApiBaseUrl } from '@/services/config';
import { insertUserActivityLog } from '@/services/profileService';
import {
  fetchIslLibrary,
  recognizeSignFromImage,
  translateTextToIsl,
  translateVoiceToIsl,
} from '@/services/signService';
import {
  ISLCategory,
  ISLSignDemo,
  SignRecognizeResponse,
  SignTabMode,
  SignTextToSignResponse,
  SignVoiceToSignResponse,
} from '@/types/sign';

const TABS: { id: SignTabMode; label: string }[] = [
  { id: 'text', label: 'Text -> ISL' },
  { id: 'speech', label: 'Speech -> ISL' },
  { id: 'recognize', label: 'Sign -> Text' },
  { id: 'library', label: 'Library' },
];

const QUICK_SAMPLE_PHRASES = [
  'Hello thank you',
  'Help water please',
  'One two three',
  'Hello tomorrow station',
];

const LIBRARY_FILTERS: ('All' | ISLCategory)[] = [
  'All',
  'Greetings',
  'Daily Needs',
  'Emergency',
  'Numbers',
];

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

export function SignBridgeScreen() {
  const theme = useTheme();
  const {
    fontScale,
    hapticAlertsEnabled,
    voiceFeedbackEnabled,
    isAuthenticated,
    userProfile,
    accessToken,
    refreshHistory,
  } = useAccessibility();

  const [tab, setTab] = useState<SignTabMode>('text');
  const [backendUrl, setBackendUrl] = useState(getDefaultApiBaseUrl());
  const [errorText, setErrorText] = useState<string | null>(null);

  // Text -> ISL state
  const [typedPhrase, setTypedPhrase] = useState('Hello thank you');
  const [textLoading, setTextLoading] = useState(false);
  const [textResult, setTextResult] = useState<SignTextToSignResponse | null>(null);

  // Speech -> ISL state
  const recorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS, (status) => {
    if (status.hasError && status.error) {
      setErrorText(`Recorder error: ${status.error}`);
    }
  });
  const recorderState = useAudioRecorderState(recorder, 200);
  const [isRecordingSpeech, setIsRecordingSpeech] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceResult, setVoiceResult] = useState<SignVoiceToSignResponse | null>(null);

  // Sign -> Text (MediaPipe) state
  const cameraRef = useRef<CameraView | null>(null);
  const [cameraPerm, requestCameraPerm] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [handPhotoUri, setHandPhotoUri] = useState<string | null>(null);
  const [signLoading, setSignLoading] = useState(false);
  const [signResult, setSignResult] = useState<SignRecognizeResponse | null>(null);

  // Validated ISL Library state
  const [libraryItems, setLibraryItems] = useState<ISLSignDemo[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<'All' | ISLCategory>('All');

  useEffect(() => {
    return () => {
      Speech.stop().catch(() => {});
      if (recorder.isRecording) {
        recorder.stop().catch(() => {});
      }
    };
  }, [recorder]);

  const loadLibraryIfNeeded = () => {
    if (libraryItems.length === 0 && !libraryLoading) {
      setLibraryLoading(true);
      setErrorText(null);
      fetchIslLibrary(backendUrl)
        .then((items) => setLibraryItems(items))
        .catch((err) =>
          setErrorText(err instanceof Error ? err.message : 'Unable to load ISL library.')
        )
        .finally(() => setLibraryLoading(false));
    }
  };

  const logActivity = (actionType: string, summary: string) => {
    if (isAuthenticated && userProfile.id) {
      insertUserActivityLog(userProfile.id, 'sign', actionType, summary.slice(0, 140))
        .then(() => refreshHistory())
        .catch(() => {});
    }
  };

  const handleConvertText = async (overrideText?: string) => {
    const query = (overrideText ?? typedPhrase).trim();
    if (!query) {
      setErrorText('Enter a word or phrase to map to validated ISL signs.');
      return;
    }
    if (overrideText !== undefined) {
      setTypedPhrase(overrideText);
    }

    setTextLoading(true);
    setErrorText(null);
    try {
      const res = await translateTextToIsl(query, backendUrl, accessToken);
      setTextResult(res);
      logActivity('sign_text_to_isl', `Text->ISL: "${query}" (${res.matched_signs.length} signs)`);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Failed to match ISL vocabulary.');
    } finally {
      setTextLoading(false);
    }
  };

  const handleToggleSpeechRecord = async () => {
    if (isRecordingSpeech) {
      setIsRecordingSpeech(false);
      setVoiceLoading(true);
      setErrorText(null);
      try {
        await recorder.stop();
        await new Promise((r) => setTimeout(r, 120));
        const uri = recorder.uri;
        if (!uri) {
          setErrorText('No recorded audio URI returned.');
          return;
        }
        const res = await translateVoiceToIsl(uri, 'en-US', backendUrl, accessToken);
        setVoiceResult(res);
        if (res.transcript) {
          logActivity('sign_voice_to_isl', `Speech->ISL: "${res.transcript}"`);
        }
      } catch (err) {
        setErrorText(err instanceof Error ? err.message : 'Speech-to-ISL failed.');
      } finally {
        setVoiceLoading(false);
      }
      return;
    }

    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setErrorText('Microphone permission is needed for Speech -> ISL.');
      return;
    }

    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await new Promise((r) => setTimeout(r, 150));

    setErrorText(null);
    try {
      await recorder.prepareToRecordAsync(SPEECH_RECORDING_OPTIONS);
      recorder.record();
      setIsRecordingSpeech(true);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Unable to start recording.');
    }
  };

  const runHandRecognition = async (uri: string, base64: string, mimeType = 'image/jpeg') => {
    setHandPhotoUri(uri);
    setSignLoading(true);
    setErrorText(null);
    try {
      const res = await recognizeSignFromImage(base64, mimeType, backendUrl, accessToken);
      setSignResult(res);

      if (res.corresponding_text) {
        if (hapticAlertsEnabled) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
        if (voiceFeedbackEnabled) {
          Speech.stop().catch(() => {});
          Speech.speak(res.corresponding_text, { rate: 0.95 });
        }
        logActivity('sign_recognize', `Sign->Text: ${res.corresponding_text}`);
      }
    } catch (err) {
      setSignResult(null);
      setErrorText(err instanceof Error ? err.message : 'Sign recognition failed.');
    } finally {
      setSignLoading(false);
    }
  };

  const handleCaptureHand = async () => {
    if (!cameraRef.current || signLoading) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.75,
        base64: true,
      });
      if (!photo?.uri || !photo.base64) {
        setErrorText('Failed to capture hand photo.');
        return;
      }
      await runHandRecognition(photo.uri, photo.base64, 'image/jpeg');
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Camera capture error.');
    }
  };

  const handlePickHandPhoto = async () => {
    if (signLoading) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setErrorText('Gallery permission is needed to upload a hand photo.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
    });
    if (picked.canceled || !picked.assets?.[0]?.base64) return;
    const asset = picked.assets[0];
    await runHandRecognition(
      asset.uri,
      asset.base64!,
      asset.mimeType ?? 'image/jpeg'
    );
  };

  const filteredLibrary =
    libraryFilter === 'All'
      ? libraryItems
      : libraryItems.filter((item) => item.category === libraryFilter);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <ScreenHeader
            title="Sign Bridge (ISL)"
            subtitle="Validated Indian Sign Language demos and MediaPipe hand gesture recognition."
            backLabel="Dashboard"
          />

          {/* Mode Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}>
            {TABS.map((t) => {
              const selected = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    setTab(t.id);
                    setErrorText(null);
                    if (t.id === 'library') {
                      loadLibraryIfNeeded();
                    }
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  style={[
                    styles.tabPill,
                    {
                      backgroundColor: selected ? theme.primary : theme.surface,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}>
                  {t.id === 'text' && (
                    <Hand size={16} color={selected ? theme.textInverse : theme.text} />
                  )}
                  {t.id === 'speech' && (
                    <Mic size={16} color={selected ? theme.textInverse : theme.text} />
                  )}
                  {t.id === 'recognize' && (
                    <Camera size={16} color={selected ? theme.textInverse : theme.text} />
                  )}
                  {t.id === 'library' && (
                    <BookOpen size={16} color={selected ? theme.textInverse : theme.text} />
                  )}
                  <Text
                    style={[
                      styles.tabText,
                      { color: selected ? theme.textInverse : theme.text },
                    ]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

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
                Sign Bridge Notice
              </Text>
              <Text style={[styles.cardSub, { color: theme.moduleAccent.safety.fg }]}>
                {errorText}
              </Text>
            </View>
          ) : null}

          {/* TAB 1: TEXT -> ISL */}
          {tab === 'text' && (
            <View style={styles.section}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Type Phrase for ISL Demonstration
                </Text>
                <TextInput
                  value={typedPhrase}
                  onChangeText={setTypedPhrase}
                  placeholder="Try: Hello thank you, Help water, One two three"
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

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sampleRow}>
                  {QUICK_SAMPLE_PHRASES.map((phrase) => (
                    <Pressable
                      key={phrase}
                      onPress={() => void handleConvertText(phrase)}
                      style={[
                        styles.sampleChip,
                        {
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.border,
                        },
                      ]}>
                      <Text style={[styles.sampleText, { color: theme.accent }]}>
                        {phrase}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <Pressable
                  onPress={() => void handleConvertText()}
                  disabled={textLoading}
                  accessibilityRole="button"
                  accessibilityLabel="Show ISL sign demonstrations"
                  style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
                  {textLoading ? (
                    <ActivityIndicator size="small" color={theme.textInverse} />
                  ) : (
                    <Send size={18} color={theme.textInverse} />
                  )}
                  <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                    {textLoading ? 'Matching ISL Library...' : 'Show ISL Demonstrations'}
                  </Text>
                </Pressable>
              </View>

              {textResult ? (
                <View style={styles.section}>
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: textResult.is_partial_match
                          ? '#FEF3C7'
                          : theme.surfaceElevated,
                        borderColor: textResult.is_partial_match
                          ? '#FCD34D'
                          : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.cardSub,
                        {
                          color: textResult.is_partial_match ? '#92400E' : theme.text,
                          fontWeight: '700',
                        },
                      ]}>
                      {textResult.coverage_notice}
                    </Text>
                  </View>

                  {textResult.matched_signs.map((sign, index) => (
                    <ISLSignCard
                      key={`${sign.sign_id}-${index}`}
                      sign={sign}
                      stepNumber={index + 1}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          )}

          {/* TAB 2: SPEECH -> ISL */}
          {tab === 'speech' && (
            <View style={styles.section}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Speak to Match ISL Signs
                </Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  {isRecordingSpeech
                    ? `Recording ${(recorderState.durationMillis / 1000).toFixed(1)}s — speak words like "Hello", "Thank you", "Help", "Water"...`
                    : 'Tap Start Recording, speak a short phrase, then tap Stop & Match ISL.'}
                </Text>

                <Pressable
                  onPress={() => void handleToggleSpeechRecord()}
                  disabled={voiceLoading}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isRecordingSpeech ? 'Stop recording and match ISL' : 'Start speech recording'
                  }
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: isRecordingSpeech
                        ? Palette.red600
                        : theme.primary,
                    },
                  ]}>
                  {voiceLoading ? (
                    <ActivityIndicator size="small" color={Palette.white} />
                  ) : isRecordingSpeech ? (
                    <Square size={18} color={Palette.white} />
                  ) : (
                    <Mic size={18} color={theme.textInverse} />
                  )}
                  <Text
                    style={[
                      styles.primaryBtnText,
                      {
                        color:
                          isRecordingSpeech || voiceLoading
                            ? Palette.white
                            : theme.textInverse,
                      },
                    ]}>
                    {voiceLoading
                      ? 'Transcribing & Matching...'
                      : isRecordingSpeech
                      ? 'Stop & Match ISL'
                      : 'Record Speech'}
                  </Text>
                </Pressable>
              </View>

              {voiceResult ? (
                <View style={styles.section}>
                  <View
                    style={[
                      styles.card,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    <Text style={[styles.smallLabel, { color: theme.accent }]}>
                      RECOGNIZED SPEECH
                    </Text>
                    <Text
                      style={[
                        styles.recognizedBigText,
                        { color: theme.text, fontSize: 18 * fontScale },
                      ]}>
                      {voiceResult.transcript || '(No clear speech detected)'}
                    </Text>
                    <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                      {voiceResult.coverage_notice}
                    </Text>
                  </View>

                  {voiceResult.matched_signs.map((sign, index) => (
                    <ISLSignCard
                      key={`${sign.sign_id}-${index}`}
                      sign={sign}
                      stepNumber={index + 1}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          )}

          {/* TAB 3: SIGN -> TEXT (MEDIAPIPE) */}
          {tab === 'recognize' && (
            <View style={styles.section}>
              <View
                style={[
                  styles.previewBox,
                  { backgroundColor: Palette.navy950, borderColor: theme.border },
                ]}>
                {handPhotoUri ? (
                  <>
                    <Image
                      source={{ uri: handPhotoUri }}
                      style={styles.previewMedia}
                      contentFit="cover"
                      accessibilityLabel="Captured hand sign photo"
                    />
                    {signResult?.landmarks && signResult.landmarks.length >= 21 && (
                      <HandLandmarkOverlay landmarks={signResult.landmarks} />
                    )}
                    <Pressable
                      onPress={() => {
                        setHandPhotoUri(null);
                        setSignResult(null);
                        setErrorText(null);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Return to live camera"
                      style={styles.retakePill}>
                      <RefreshCw size={16} color={Palette.white} />
                      <Text style={styles.retakeText}>Live Camera</Text>
                    </Pressable>
                  </>
                ) : cameraPerm?.granted ? (
                  <>
                    <CameraView
                      ref={cameraRef}
                      style={styles.previewMedia}
                      facing={facing}
                    />
                    <Pressable
                      onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
                      accessibilityRole="button"
                      accessibilityLabel="Flip camera"
                      style={styles.flipPill}>
                      <SwitchCamera size={20} color={Palette.white} />
                    </Pressable>
                  </>
                ) : (
                  <View style={styles.permissionBox}>
                    <Camera size={38} color={Palette.blue200} />
                    <Text style={styles.permissionTitle}>Camera Needed for Hand Tracking</Text>
                    <Pressable
                      onPress={() => void requestCameraPerm()}
                      style={[styles.permissionBtn, { backgroundColor: Palette.blue500 }]}>
                      <Text style={styles.permissionBtnText}>Allow Camera Access</Text>
                    </Pressable>
                  </View>
                )}
              </View>

              <View style={styles.captureRow}>
                <Pressable
                  onPress={() => void handleCaptureHand()}
                  disabled={!cameraPerm?.granted || Boolean(handPhotoUri) || signLoading}
                  accessibilityRole="button"
                  accessibilityLabel="Capture hand gesture"
                  style={[
                    styles.primaryBtn,
                    {
                      flex: 2,
                      backgroundColor:
                        !cameraPerm?.granted || handPhotoUri
                          ? theme.border
                          : theme.primary,
                    },
                  ]}>
                  {signLoading ? (
                    <ActivityIndicator size="small" color={theme.textInverse} />
                  ) : (
                    <Camera size={18} color={theme.textInverse} />
                  )}
                  <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                    {signLoading ? 'Detecting Landmarks...' : 'Capture Sign'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handlePickHandPhoto()}
                  disabled={signLoading}
                  accessibilityRole="button"
                  accessibilityLabel="Upload hand photo from gallery"
                  style={[
                    styles.uploadBtn,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <ImagePlus size={18} color={theme.text} />
                  <Text style={[styles.uploadBtnText, { color: theme.text }]}>Upload</Text>
                </Pressable>
              </View>

              {signResult ? (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.smallLabel, { color: theme.accent }]}>
                      {signResult.engine.toUpperCase()}
                    </Text>
                    <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                      {signResult.hand_detected
                        ? `${signResult.handedness ?? 'Hand'} • ${signResult.landmarks.length} landmarks`
                        : 'No hand detected'}
                    </Text>
                  </View>

                  {signResult.corresponding_text ? (
                    <>
                      <Text
                        style={[
                          styles.recognizedBigText,
                          { color: theme.text, fontSize: 22 * fontScale },
                        ]}>
                        {signResult.corresponding_text}
                      </Text>
                      <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                        Gesture: {signResult.recognized_gesture} • Confidence:{' '}
                        {Math.round(signResult.confidence * 100)}%
                      </Text>

                      <Pressable
                        onPress={() => {
                          Speech.stop().catch(() => {});
                          Speech.speak(signResult.corresponding_text!, { rate: 0.95 });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Speak recognized gesture text"
                        style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
                        <Volume2 size={18} color={theme.textInverse} />
                        <Text style={[styles.primaryBtnText, { color: theme.textInverse }]}>
                          Speak Recognized Text
                        </Text>
                      </Pressable>
                    </>
                  ) : (
                    <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                      {signResult.unsupported_reason}
                    </Text>
                  )}

                  {Object.keys(signResult.finger_states).length > 0 && (
                    <View style={styles.fingerRow}>
                      {Object.entries(signResult.finger_states).map(([finger, open]) => (
                        <View
                          key={finger}
                          style={[
                            styles.fingerChip,
                            {
                              backgroundColor: open
                                ? theme.badgeBackground
                                : theme.backgroundElement,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.fingerChipText,
                              { color: open ? theme.badgeText : theme.textSecondary },
                            ]}>
                            {finger}: {open ? 'Open' : 'Curled'}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          )}

          {/* TAB 4: VALIDATED ISL LIBRARY */}
          {tab === 'library' && (
            <View style={styles.section}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.sampleRow}>
                {LIBRARY_FILTERS.map((cat) => {
                  const selected = libraryFilter === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setLibraryFilter(cat)}
                      style={[
                        styles.sampleChip,
                        {
                          backgroundColor: selected ? theme.primary : theme.surface,
                          borderColor: selected ? theme.primary : theme.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.sampleText,
                          { color: selected ? theme.textInverse : theme.text },
                        ]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {libraryLoading ? (
                <ActivityIndicator size="large" color={theme.accent} />
              ) : (
                filteredLibrary.map((sign) => (
                  <ISLSignCard key={sign.sign_id} sign={sign} />
                ))
              )}
            </View>
          )}

          {/* Honest Scope Banner */}
          <View
            style={[
              styles.disclaimerCard,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}>
            <Info size={18} color={theme.accent} />
            <Text style={[styles.cardSub, { color: theme.textSecondary, flex: 1 }]}>
              Sign Bridge starts with a validated 16-sign Indian Sign Language (ISL)
              vocabulary and static MediaPipe hand gestures. Unsupported words or poses are
              explicitly indicated rather than guessed.
            </Text>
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
  tabRow: { gap: 8 },
  tabPill: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabText: { fontSize: 13, fontWeight: '700' },
  section: { gap: Spacing.three },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 13, lineHeight: 19 },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 14,
  },
  sampleRow: { gap: 8 },
  sampleChip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  sampleText: { fontSize: 12, fontWeight: '700' },
  primaryBtn: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.three,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '800' },
  smallLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  recognizedBigText: { fontWeight: '800' },
  previewBox: {
    width: '100%',
    height: 300,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewMedia: { width: '100%', height: '100%' },
  flipPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(11, 31, 58, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retakePill: {
    position: 'absolute',
    top: 12,
    right: 12,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(11, 31, 58, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  retakeText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
  permissionBox: { padding: Spacing.four, alignItems: 'center', gap: 12 },
  permissionTitle: { color: Palette.white, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  permissionBtn: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  permissionBtnText: { color: Palette.white, fontSize: 14, fontWeight: '800' },
  captureRow: { flexDirection: 'row', gap: 10 },
  uploadBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadBtnText: { fontSize: 14, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fingerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fingerChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  fingerChipText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
});
