import type { MarkerResult } from '@hale/contracts';
import { View } from 'react-native';
import { formatNumber, formatShortDate } from '@/shared/lib/format';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { copy } from '../copy';
import { RangeGauge } from './range-gauge';

/** One result: value and status, where it sits, and (when out of range) what it means. */
export function MarkerCard({ result, expanded }: { result: MarkerResult; expanded: boolean }) {
  const out = result.status === 'low' || result.status === 'high';
  const meaning =
    out && result.markerId
      ? copy.meaning(result.markerId, result.status === 'low' ? 'low' : 'high')
      : null;
  const value = `${formatNumber(result.value)} ${result.unit}`;
  const range = result.range ? copy.range(result.range.low, result.range.high, result.unit) : '';
  return (
    <View
      accessible={!expanded}
      accessibilityLabel={[result.name, value, copy.status[result.status], range]
        .filter(Boolean)
        .join(', ')}
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          {result.name}
        </Text>
        <Text variant="bodyStrong" numeric>
          {value}
        </Text>
      </View>
      {result.range && result.status !== 'unknown' ? (
        <RangeGauge
          value={result.value}
          low={result.range.low}
          high={result.range.high}
          out={out}
        />
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Text variant="caption" color={out ? 'warning' : 'textMuted'}>
          {copy.status[result.status]}
        </Text>
        {range ? (
          <Text variant="caption" color="textMuted">
            {range}
          </Text>
        ) : null}
        {result.previous ? (
          <Text variant="caption" color="textMuted">
            {copy.previous(result.previous.value, formatShortDate(result.previous.takenOn))}
          </Text>
        ) : null}
      </View>
      {expanded && meaning ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="callout">
            <Text variant="calloutStrong">{copy.meansLabel}: </Text>
            {meaning.means}
          </Text>
          <Text variant="callout">
            <Text variant="calloutStrong">{copy.planLabel}: </Text>
            {meaning.plan}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
