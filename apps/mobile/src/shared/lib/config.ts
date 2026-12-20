import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 3000;

/**
 * Where the API lives. EXPO_PUBLIC_API_URL wins (release builds set it). In development the
 * API runs on the same machine as the Metro bundler, so reuse the host the app was loaded from.
 */
function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (Platform.OS === 'web') return `http://localhost:${String(API_PORT)}`;
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${devHost ?? '10.0.2.2'}:${String(API_PORT)}`;
}

export const config = { apiUrl: resolveApiUrl() } as const;
