import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import {
  Camera,
  FileText,
  ImagePlus,
  Info,
  RefreshCw,
  ScanEye,
  Shapes,
  Square,
  SwitchCamera,
  Volume2,
  Zap,
  ZapOff,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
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
import { analyzeVisionImage } from '@/services/visionService';
import { VisionAnalysisResponse, VisionMode } from '@/types/vision';

const VISION_MODES: { id: VisionMode; label: string }[] = [
  { id: 'describe', label: 'Describe' },
  { id: 'ocr', label: 'Read Text' },
  { id: 'objects', label: 'Objects' },
];

export function VisionScreen() {
  const theme = useTheme();
  const {
    fontScale,
    voiceFeedbackEnabled,
    hapticAlertsEnabled,
    isAuthenticated,
    userProfile,
    accessToken,
    refreshHistory,
  } = useAccessibility();

  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();

  const [mode, setMode] = useState<VisionMode>('describe');
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [torchOn, setTorchOn] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(voiceFeedbackEnabled);

  const [backendUrl, setBackendUrl] = useState(getDefaultApiBaseUrl());
  const [capturedImage, setCapturedImage] = useState<{
    uri: string;
    base64?: string | null;
    mimeType: string;
  } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [result, setResult] = useState<VisionAnalysisResponse | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      Speech.stop().catch(() => {
        // Ignore cleanup stop errors
      });
    };
  }, []);

  const speakText = (textToSpeak: string) => {
    const clean = textToSpeak.trim();
    if (!clean) return;

    Speech.stop().catch(() => {});
    setIsSpeaking(true);
    Speech.speak(clean, {
      rate: 0.95,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const stopSpeech = () => {
    Speech.stop().catch(() => {});
    setIsSpeaking(false);
  };

  const runAnalysis = async (
    imageData: { uri: string; base64?: string | null; mimeType?: string },
    selectedMode: VisionMode
  ) => {
    setAnalyzing(true);
    setErrorText(null);
    stopSpeech();

    try {
      const response = await analyzeVisionImage({
        uri: imageData.uri,
        base64: imageData.base64,
        mimeType: imageData.mimeType ?? 'image/jpeg',
        mode: selectedMode,
        backendUrl,
        accessToken,
      });

      setResult(response);

      if (hapticAlertsEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      const spokenOutput =
        response.mode === 'ocr' && response.extracted_text
          ? response.extracted_text
          : response.summary;

      if (autoSpeak && spokenOutput) {
        speakText(spokenOutput);
      }

      if (isAuthenticated && userProfile.id) {
        insertUserActivityLog(
          userProfile.id,
          'vision',
          `vision_${selectedMode}`,
          response.summary.slice(0, 140),
          { engines: response.engines_used }
        )
          .then(() => refreshHistory())
          .catch(() => {
            // Do not fail Vision result display if background log sync fails
          });
      }
    } catch (err) {
      if (hapticAlertsEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
      setResult(null);
      setErrorText(err instanceof Error ? err.message : 'Unable to analyze image.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCapture = async () => {
    if (!cameraRef.current || analyzing) return;
    if (hapticAlertsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.75,
        base64: true,
        skipProcessing: false,
      });
      if (!photo?.uri) {
        setErrorText('Failed to capture image from camera.');
        return;
      }
      const nextImage = {
        uri: photo.uri,
        base64: photo.base64 ?? null,
        mimeType: 'image/jpeg',
      };
      setCapturedImage(nextImage);
      await runAnalysis(nextImage, mode);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Camera capture failed.');
    }
  };

  const handlePickImage = async () => {
    if (analyzing) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setErrorText('Gallery permission is needed to upload a photo.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
      allowsEditing: false,
    });

    if (picked.canceled || !picked.assets?.[0]) {
      return;
    }

    const asset = picked.assets[0];
    const nextImage = {
      uri: asset.uri,
      base64: asset.base64 ?? null,
      mimeType: asset.mimeType ?? 'image/jpeg',
    };
    setCapturedImage(nextImage);
    await runAnalysis(nextImage, mode);
  };

  const handleResetToLiveCamera = () => {
    stopSpeech();
    setCapturedImage(null);
    setResult(null);
    setErrorText(null);
  };

  const readableText =
    result?.mode === 'ocr' && result.extracted_text
      ? result.extracted_text
      : result?.summary ?? '';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <ScreenHeader
            title="Vision AI"
            subtitle="Describe scenes, detect everyday objects, and read printed text aloud."
            backLabel="Dashboard"
          />

          {/* Mode Selector */}
          <View
            style={[
              styles.modeBar,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            {VISION_MODES.map((m) => {
              const selected = mode === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setMode(m.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${m.label} mode`}
                  style={[
                    styles.modeTab,
                    {
                      backgroundColor: selected ? theme.primary : 'transparent',
                    },
                  ]}>
                  {m.id === 'describe' && (
                    <ScanEye
                      size={16}
                      color={selected ? theme.textInverse : theme.textSecondary}
                    />
                  )}
                  {m.id === 'ocr' && (
                    <FileText
                      size={16}
                      color={selected ? theme.textInverse : theme.textSecondary}
                    />
                  )}
                  {m.id === 'objects' && (
                    <Shapes
                      size={16}
                      color={selected ? theme.textInverse : theme.textSecondary}
                    />
                  )}
                  <Text
                    style={[
                      styles.modeText,
                      {
                        color: selected ? theme.textInverse : theme.text,
                        fontSize: 13 * fontScale,
                      },
                    ]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Camera Preview or Captured Photo */}
          <View
            style={[
              styles.previewBox,
              { backgroundColor: Palette.navy950, borderColor: theme.border },
            ]}>
            {capturedImage ? (
              <>
                <Image
                  source={{ uri: capturedImage.uri }}
                  style={styles.previewMedia}
                  contentFit="cover"
                  accessibilityLabel="Captured or uploaded photograph preview"
                />
                <Pressable
                  onPress={handleResetToLiveCamera}
                  accessibilityRole="button"
                  accessibilityLabel="Retake photo or return to live camera"
                  style={styles.retakePill}>
                  <RefreshCw size={16} color={Palette.white} />
                  <Text style={styles.retakeText}>Live Camera</Text>
                </Pressable>
              </>
            ) : permission?.granted ? (
              <>
                <CameraView
                  ref={cameraRef}
                  style={styles.previewMedia}
                  facing={facing}
                  enableTorch={torchOn}
                />
                <View style={styles.cameraOverlayControls}>
                  <Pressable
                    onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
                    accessibilityRole="button"
                    accessibilityLabel="Switch front or back camera"
                    style={styles.overlayIconBtn}>
                    <SwitchCamera size={20} color={Palette.white} />
                  </Pressable>
                  <Pressable
                    onPress={() => setTorchOn((t) => !t)}
                    accessibilityRole="button"
                    accessibilityLabel={torchOn ? 'Turn flash off' : 'Turn flash on'}
                    style={styles.overlayIconBtn}>
                    {torchOn ? (
                      <Zap size={20} color={Palette.blue400} />
                    ) : (
                      <ZapOff size={20} color={Palette.white} />
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={styles.permissionBox}>
                <Camera size={40} color={Palette.blue200} />
                <Text style={styles.permissionTitle}>Camera Access Needed</Text>
                <Text style={styles.permissionSub}>
                  Grant camera permission to capture scenes and documents, or upload a photo
                  from your gallery.
                </Text>
                <Pressable
                  onPress={() => void requestPermission()}
                  accessibilityRole="button"
                  accessibilityLabel="Allow Camera Access"
                  style={[styles.permissionBtn, { backgroundColor: Palette.blue500 }]}>
                  <Text style={styles.permissionBtnText}>Allow Camera Access</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Primary Capture & Upload Controls */}
          <View style={styles.captureRow}>
            <Pressable
              onPress={() => void handleCapture()}
              disabled={!permission?.granted || Boolean(capturedImage) || analyzing}
              accessibilityRole="button"
              accessibilityLabel="Capture photo and analyze"
              style={[
                styles.captureBtn,
                {
                  backgroundColor:
                    !permission?.granted || capturedImage ? theme.border : theme.primary,
                },
              ]}>
              {analyzing ? (
                <ActivityIndicator size="small" color={theme.textInverse} />
              ) : (
                <Camera size={20} color={theme.textInverse} />
              )}
              <Text style={[styles.captureBtnText, { color: theme.textInverse }]}>
                {analyzing ? 'Analyzing...' : 'Capture & Analyze'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handlePickImage()}
              disabled={analyzing}
              accessibilityRole="button"
              accessibilityLabel="Upload image from gallery"
              style={[
                styles.uploadBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ImagePlus size={20} color={theme.text} />
              <Text style={[styles.uploadBtnText, { color: theme.text }]}>Upload</Text>
            </Pressable>
          </View>

          {capturedImage && !analyzing && (
            <Pressable
              onPress={() => void runAnalysis(capturedImage, mode)}
              accessibilityRole="button"
              accessibilityLabel="Re-analyze this photo with selected mode"
              style={[
                styles.reanalyzeBtn,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
              ]}>
              <RefreshCw size={16} color={theme.accent} />
              <Text style={[styles.reanalyzeText, { color: theme.accent }]}>
                Re-analyze Photo in {VISION_MODES.find((m) => m.id === mode)?.label} Mode
              </Text>
            </Pressable>
          )}

          {/* Audio Feedback Settings & Backend URL Fallback */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.switchRow}>
              <View style={styles.switchTextBlock}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Auto-Speak Results
                </Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  Automatically reads descriptions and OCR text aloud.
                </Text>
              </View>
              <Switch
                value={autoSpeak}
                onValueChange={setAutoSpeak}
                accessibilityLabel="Toggle auto-speak results"
              />
            </View>

            {!AppConfig.apiBaseUrl && (
              <View style={styles.urlFieldBlock}>
                <Text style={[styles.urlLabel, { color: theme.textSecondary }]}>
                  FastAPI Backend URL (set EXPO_PUBLIC_API_URL in frontend/.env to save):
                </Text>
                <TextInput
                  value={backendUrl}
                  onChangeText={setBackendUrl}
                  placeholder="http://192.168.1.10:8000"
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
          </View>

          {/* Error Panel */}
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
                Analysis Error
              </Text>
              <Text style={[styles.bodyText, { color: theme.moduleAccent.safety.fg }]}>
                {errorText}
              </Text>
            </View>
          ) : null}

          {/* Results Panel */}
          {result ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.resultHeader}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Vision AI Results
                </Text>
                <View style={[styles.badge, { backgroundColor: theme.badgeBackground }]}>
                  <Text style={[styles.badgeText, { color: theme.badgeText }]}>
                    {result.engines_used.join(' + ') || 'FastAPI'}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.resultSummary,
                  { color: theme.text, fontSize: 16 * fontScale },
                ]}>
                {result.summary}
              </Text>

              {result.extracted_text ? (
                <View
                  style={[
                    styles.ocrBox,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                    },
                  ]}>
                  <Text style={[styles.ocrLabel, { color: theme.accent }]}>
                    EXTRACTED DOCUMENT TEXT
                  </Text>
                  <Text
                    selectable
                    style={[
                      styles.ocrContent,
                      { color: theme.text, fontSize: 15 * fontScale },
                    ]}>
                    {result.extracted_text}
                  </Text>
                </View>
              ) : null}

              {result.detected_objects.length > 0 ? (
                <View style={styles.objectsBlock}>
                  <Text style={[styles.ocrLabel, { color: theme.accent }]}>
                    DETECTED OBJECTS
                  </Text>
                  <View style={styles.objectChips}>
                    {result.detected_objects.map((obj, idx) => (
                      <View
                        key={`${obj.label}-${idx}`}
                        style={[
                          styles.objectChip,
                          {
                            backgroundColor: theme.surfaceElevated,
                            borderColor: theme.border,
                          },
                        ]}>
                        <Text style={[styles.objectChipText, { color: theme.text }]}>
                          {obj.label} • {Math.round(obj.confidence * 100)}% ({obj.position})
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Audio Playback Controls */}
              <View style={styles.audioRow}>
                <Pressable
                  onPress={() => speakText(readableText)}
                  disabled={!readableText}
                  accessibilityRole="button"
                  accessibilityLabel="Read result aloud"
                  style={[styles.audioBtn, { backgroundColor: theme.primary }]}>
                  <Volume2 size={18} color={theme.textInverse} />
                  <Text style={[styles.audioBtnText, { color: theme.textInverse }]}>
                    {isSpeaking ? 'Replay Aloud' : 'Read Aloud'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={stopSpeech}
                  accessibilityRole="button"
                  accessibilityLabel="Stop voice playback"
                  style={[
                    styles.stopBtn,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                    },
                  ]}>
                  <Square size={16} color={theme.text} />
                  <Text style={[styles.audioBtnText, { color: theme.text }]}>Stop</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Honest Safety Disclaimer */}
          <View
            style={[
              styles.disclaimerCard,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}>
            <Info size={18} color={theme.accent} />
            <Text style={[styles.cardSub, { color: theme.textSecondary, flex: 1 }]}>
              Vision AI assists with object identification, scene understanding, and text
              reading. It does not guarantee safe navigation or obstacle avoidance.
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
  modeBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modeText: { fontWeight: '700' },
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
  cameraOverlayControls: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  overlayIconBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(11, 31, 58, 0.72)',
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
    backgroundColor: 'rgba(11, 31, 58, 0.84)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  retakeText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
  permissionBox: { padding: Spacing.four, alignItems: 'center', gap: 10 },
  permissionTitle: { color: Palette.white, fontSize: 18, fontWeight: '800' },
  permissionSub: {
    color: Palette.blue200,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  permissionBtn: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    marginTop: 4,
  },
  permissionBtnText: { color: Palette.white, fontSize: 14, fontWeight: '800' },
  captureRow: { flexDirection: 'row', gap: 10 },
  captureBtn: {
    flex: 2,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  captureBtnText: { fontSize: 15, fontWeight: '800' },
  uploadBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadBtnText: { fontSize: 14, fontWeight: '700' },
  reanalyzeBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  reanalyzeText: { fontSize: 13, fontWeight: '700' },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTextBlock: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 13, lineHeight: 18 },
  urlFieldBlock: { gap: 6 },
  urlLabel: { fontSize: 12, fontWeight: '600' },
  urlInput: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 14,
  },
  bodyText: { fontSize: 14, lineHeight: 20 },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  badgeText: { fontSize: 11, fontWeight: '700' },
  resultSummary: { lineHeight: 23, fontWeight: '500' },
  ocrBox: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 6,
  },
  ocrLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  ocrContent: { lineHeight: 22 },
  objectsBlock: { gap: 8 },
  objectChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  objectChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  objectChipText: { fontSize: 12, fontWeight: '700' },
  audioRow: { flexDirection: 'row', gap: 10 },
  audioBtn: {
    flex: 2,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stopBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  audioBtnText: { fontSize: 14, fontWeight: '700' },
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
});
