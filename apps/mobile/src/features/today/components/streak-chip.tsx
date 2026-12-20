import type { Today } from '@hale/contracts';
import { View } from 'react-native';
import { colors, radius, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { copy } from '../copy';

/** Days in a row. Quiet until there is one; never a guilt counter. */
export function StreakChip({ streak }: { streak: Today['streak'] }) {
  if (streak.current === 0) return null;
  return (
    <View
      accessible
      accessibilityLabel={copy.streakLabel(streak.current, streak.frozen.length)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xxs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: radius.pill,
        backgroundColor: colors.fill,
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: streak.loggedToday ? colors.primary : colors.border,
        }}
      />
      <Text variant="calloutStrong" numeric>
        {copy.streak(streak.current)}
      </Text>
    </View>
  );
}
