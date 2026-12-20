import { ActivityIndicator, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '@/shared/theme';
import type { TextColor } from '@/shared/theme';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

const variants = {
  primary: { background: colors.primary, label: 'onPrimary' },
  secondary: { background: colors.fill, label: 'text' },
  quiet: { background: 'transparent', label: 'primary' },
} as const satisfies Record<string, { background: string; label: TextColor }>;

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: keyof typeof variants;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** When the visible title alone is ambiguous on a screen ("Log", "Remove"). */
  accessibilityLabel?: string;
}

/** Pill-shaped action. One primary per screen. */
export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const v = variants[variant];
  const inactive = disabled || loading;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={[
        {
          minHeight: 52,
          borderRadius: radius.pill,
          backgroundColor: v.background,
          paddingHorizontal: spacing.xl,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled && !loading ? 0.45 : 1,
        },
        style,
      ]}
    >
      {/* The label keeps its space while loading so the button never changes size. */}
      <Text variant="bodyStrong" color={v.label} style={{ opacity: loading ? 0 : 1 }}>
        {title}
      </Text>
      {loading ? (
        <View style={{ position: 'absolute' }}>
          <ActivityIndicator color={colors[v.label]} />
        </View>
      ) : null}
    </PressableScale>
  );
}
