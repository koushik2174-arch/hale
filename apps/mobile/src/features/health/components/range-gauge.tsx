import { View } from 'react-native';
import { colors, radius } from '@/shared/theme';

/**
 * Where a value sits against its range: a track, the healthy band, and a dot.
 * Decorative: the card states the value, status and range in words for screen readers.
 */
export function RangeGauge({
  value,
  low,
  high,
  out,
}: {
  value: number;
  low: number | null;
  high: number | null;
  out: boolean;
}) {
  const top = Math.max(high ?? (low ?? value) * 2, value) * 1.25;
  const bottom = low !== null ? Math.min(low, value) * 0.6 : 0;
  const at = (n: number) =>
    `${String(Math.min(100, Math.max(0, ((n - bottom) / (top - bottom)) * 100)))}%` as const;
  const bandStart = low !== null ? at(low) : '0%';
  const bandEnd = high !== null ? at(high) : '100%';
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: 14, justifyContent: 'center' }}
    >
      <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.fill }} />
      <View
        style={{
          position: 'absolute',
          left: bandStart,
          right: `${String(100 - Number.parseFloat(bandEnd))}%`,
          height: 6,
          borderRadius: radius.pill,
          backgroundColor: colors.primary,
          opacity: 0.35,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: at(value),
          width: 14,
          height: 14,
          marginLeft: -7,
          borderRadius: 7,
          borderWidth: 2,
          borderColor: colors.surface,
          backgroundColor: out ? colors.warning : colors.primary,
        }}
      />
    </View>
  );
}
