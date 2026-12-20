import * as Haptics from 'expo-haptics';

/**
 * The three haptics the app uses (docs/DESIGN.md). Always paired with a visual change, never
 * on scroll or on recoverable errors.
 */
export const haptics = {
  selection: () => void Haptics.selectionAsync().catch(() => undefined),
  tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined),
  success: () =>
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
};
