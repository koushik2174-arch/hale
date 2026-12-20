import type { WeekDay } from '@hale/contracts';
import { View } from 'react-native';
import { haptics } from '@/shared/lib/haptics';
import { colors, radius, spacing } from '@/shared/theme';
import { PressableScale, Text } from '@/shared/ui';
import { copy } from '../copy';

const weekday = (localDate: string, style: 'narrow' | 'long') =>
  new Date(`${localDate}T12:00:00`).toLocaleDateString('en-IN', { weekday: style });

/** The last seven days: a dot for each logged day, tap one to look back. */
export function WeekStrip({
  days,
  selected,
  onSelect,
}: {
  days: readonly WeekDay[];
  selected: string;
  onSelect: (localDate: string) => void;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={copy.week.label}
      style={{ flexDirection: 'row', gap: spacing.xxs }}
    >
      {days.map((day) => {
        const isSelected = day.localDate === selected;
        return (
          <PressableScale
            key={day.localDate}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={copy.week.day(weekday(day.localDate, 'long'), day.logged)}
            onPress={() => {
              haptics.selection();
              onSelect(day.localDate);
            }}
            containerStyle={{ flex: 1 }}
            style={{
              alignItems: 'center',
              gap: spacing.xxs,
              paddingVertical: spacing.xs,
              borderRadius: radius.md,
              backgroundColor: isSelected ? colors.surface : 'transparent',
            }}
          >
            <Text variant="caption" color={isSelected ? 'text' : 'textMuted'}>
              {weekday(day.localDate, 'narrow')}
            </Text>
            <Text variant="calloutStrong" numeric color={isSelected ? 'text' : 'textMuted'}>
              {Number(day.localDate.slice(8))}
            </Text>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: day.logged ? colors.primary : colors.border,
              }}
            />
          </PressableScale>
        );
      })}
    </View>
  );
}
