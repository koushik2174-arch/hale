import { Linking } from 'react-native';

/** Whether this platform can send people to the app's permission settings. */
export function canOpenSettings(): boolean {
  return true;
}

export function openSettings(): void {
  void Linking.openSettings().catch(() => undefined);
}
