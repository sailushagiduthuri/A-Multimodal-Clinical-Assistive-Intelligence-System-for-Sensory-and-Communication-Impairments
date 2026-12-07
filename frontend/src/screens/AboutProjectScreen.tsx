import { ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/BrandLogo';
import { ScreenHeader } from '@/components/ScreenHeader';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STACK_ITEMS = [
  'Frontend: React Native, Expo SDK 58, TypeScript, Expo Router',
  'Backend: Python, FastAPI, REST APIs with Swagger (/docs)',
  'AI / ML: Google Gemini API, YOLOv8, MediaPipe, OCR, Speech-to-Text & TTS',
  'Database & Auth: Supabase PostgreSQL, Row Level Security & Storage',
];

export function AboutProjectScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <ScreenHeader
            title="About AccessOne AI"
            subtitle="Intelligent Multimodal Assistive System — B.Tech Final-Year Major Project"
          />

          <View
            style={[
              styles.heroCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <BrandLogo size={68} />
            <Text style={[styles.heroTitle, { color: theme.text }]}>
              AccessOne AI v1.0
            </Text>
            <Text style={[styles.heroBody, { color: theme.textSecondary }]}>
              Designed to unify visual understanding, speech-to-caption hearing support,
              Indian Sign Language (ISL) bridge tools, and confirmed emergency safety
              assistance in one accessible mobile experience.
            </Text>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Technology Architecture
            </Text>
            {STACK_ITEMS.map((item) => (
              <Text key={item} style={[styles.bulletText, { color: theme.textSecondary }]}>
                • {item}
              </Text>
            ))}
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
            ]}>
            <View style={styles.noticeHeader}>
              <ShieldCheck size={20} color={theme.accent} />
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Ethics, Safety & Attribution
              </Text>
            </View>
            <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
              • Vision AI assists reading and object identification; it does not guarantee
              safe physical navigation or obstacle avoidance.
            </Text>
            <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
              • Sign Bridge uses a validated starter ISL vocabulary and clearly flags
              unsupported phrases.
            </Text>
            <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
              • Functional inspiration attributed to ParmeetCS/accessone-ai, built as an
              original modular implementation with Expo Router and FastAPI.
            </Text>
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
  heroCard: {
    padding: Spacing.four,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 10,
  },
  heroTitle: { fontSize: 22, fontWeight: '800' },
  heroBody: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 8,
  },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  bulletText: { fontSize: 13, lineHeight: 20 },
  noticeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
