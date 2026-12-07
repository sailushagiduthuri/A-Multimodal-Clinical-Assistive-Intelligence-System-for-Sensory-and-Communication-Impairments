import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Resolves the FastAPI backend URL:
 * 1. On Web running on localhost/127.0.0.1, avoids Chrome Private Network Access
 *    blocks by using http://127.0.0.1:<port> when EXPO_PUBLIC_API_URL points to a LAN IP.
 * 2. Uses EXPO_PUBLIC_API_URL from frontend/.env when set.
 * 3. In Expo Go on a phone, extracts the laptop LAN IP from Metro's hostUri.
 */
export function getDefaultApiBaseUrl(): string {
  const configured = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

  if (Platform.OS === 'web') {
    if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ) {
      if (!configured || /^https?:\/\/(192\.168\.|10\.|172\.)/.test(configured)) {
        return 'http://127.0.0.1:8000';
      }
    }
    return configured || 'http://127.0.0.1:8000';
  }

  if (configured) {
    return configured;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:8000`;
    }
  }

  return '';
}

/**
 * Centralized environment configuration for AccessOne AI frontend.
 * All secrets stay on the backend; only public Expo variables are read here.
 */
export const AppConfig = {
  apiBaseUrl: (process.env.EXPO_PUBLIC_API_URL ?? '').trim(),
  supabaseUrl: (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim(),
  supabaseAnonKey: (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim(),
} as const;
