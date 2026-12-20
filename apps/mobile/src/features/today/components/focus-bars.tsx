import type { Today } from '@hale/contracts';
import { View } from 'react-native';
import { formatNumber } from '@/shared/lib/format';
import { colors, radius, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { copy } from '../copy';

/**
 * Report focus areas as thin bars under the rings: a cap fills toward its limit (deeper shade
 * past it, never red), a floor fills toward its goal.
 */
export function FocusBars({ focus }: { focus: Today['focus'] }) {
  if (focus.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      {focus.map((area) => {
        const share = area.grams > 0 ? area.eatenG / area.grams : 0;
        const past = area.kind === 'cap' && share > 1;
        const label = copy.focus.line(
          area.id,
          area.kind,
          formatNumber(Math.round(area.eatenG)),
          formatNumber(area.grams),
        );
        return (
          <View key={area.id} accessible accessibilityLabel={label} style={{ gap: spacing.xxs }}>
            <Text variant="callout" numeric>
              {label}
            </Text>
            <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.fill }}>
              <View
                style={{
                  width: `${String(Math.min(100, share * 100))}%`,
                  height: 6,
                  borderRadius: radius.pill,
                  backgroundColor: past ? colors.text : colors.primary,
                }}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}
