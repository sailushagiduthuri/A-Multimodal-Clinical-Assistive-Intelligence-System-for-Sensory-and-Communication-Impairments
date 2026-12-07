import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SplashOverlay } from '@/components/SplashOverlay';
import { AccessibilityProvider } from '@/hooks/use-accessibility';
import { ThemeModeProvider, useThemeMode } from '@/hooks/use-theme-mode';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen auto-hide prevention was already registered
});

function RootNavigator() {
  const { resolvedScheme } = useThemeMode();

  return (
    <ThemeProvider value={resolvedScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="light" />
      <SplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" />
        <Stack.Screen name="auth/forgot-password" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="accessibility" />
        <Stack.Screen name="about" />
        <Stack.Screen name="vision" />
        <Stack.Screen name="hearing" />
        <Stack.Screen name="sign" />
        <Stack.Screen name="safety" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeModeProvider>
          <AccessibilityProvider>
            <RootNavigator />
          </AccessibilityProvider>
        </ThemeModeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
