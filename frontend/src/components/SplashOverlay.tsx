import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';

import { BrandLogo } from '@/components/BrandLogo';
import { Palette, Spacing } from '@/constants/theme';

/**
 * AccessOne AI Branded Splash Overlay
 *
 * Displays immediately after native splash hides, showing the AccessOne AI emblem,
 * system subtitle, and accessible loading feedback before transitioning smoothly
 * to the Home Dashboard.
 */
export function SplashOverlay() {
  const [visible, setVisible] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => new Animated.Value(0.94));
  const startedRef = useRef(false);

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 7,
      tension: 60,
      useNativeDriver: true,
    }).start();
  }, [scale]);

  const handleLayout = () => {
    if (startedRef.current) return;
    startedRef.current = true;

    SplashScreen.hideAsync()
      .catch(() => {
        // Ignore if native splash was already hidden during fast refresh
      })
      .finally(() => {
        setTimeout(() => {
          Animated.timing(opacity, {
            toValue: 0,
            duration: 380,
            useNativeDriver: true,
          }).start(({ finished }) => {
            if (finished) {
              setVisible(false);
            }
          });
        }, 900);
      });
  };

  if (!visible) return null;

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents="none"
      style={[styles.overlay, { opacity }]}
      accessibilityViewIsModal
      accessibilityLabel="AccessOne AI is loading">
      <Animated.View style={[styles.centerContent, { transform: [{ scale }] }]}>
        <View style={styles.logoHalo}>
          <BrandLogo size={96} />
        </View>

        <Text style={styles.title}>AccessOne AI</Text>
        <Text style={styles.subtitle}>Intelligent Multimodal Assistive System</Text>

        <View style={styles.pillRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Vision</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Hearing</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Sign</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Safety</Text>
          </View>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color={Palette.blue400} />
        <Text style={styles.footerText}>Initializing accessible workspace...</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Palette.navy900,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: Spacing.four,
    zIndex: 1000,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  logoHalo: {
    padding: 12,
    borderRadius: 34,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    marginBottom: 8,
  },
  title: {
    color: Palette.white,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  subtitle: {
    color: Palette.blue200,
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 22,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  pill: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderColor: 'rgba(186, 230, 253, 0.30)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillText: {
    color: Palette.blue100,
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footerText: {
    color: Palette.slate300,
    fontSize: 14,
    fontWeight: '500',
  },
});
