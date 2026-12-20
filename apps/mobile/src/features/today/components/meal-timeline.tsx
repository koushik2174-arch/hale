import type { Meal, MealSlot } from '@hale/contracts';
import { View } from 'react-native';
import { useRemoveMeal } from '@/features/meals';
import { formatNumber } from '@/shared/lib/format';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Button, Text } from '@/shared/ui';
import { copy } from '../copy';

const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

/** The day by meal: what was logged in each slot, and an invitation where nothing was. */
export function MealTimeline({
  localDate,
  meals,
  canLog,
  onLog,
}: {
  localDate: string;
  meals: readonly Meal[];
  canLog: boolean;
  onLog: (slot: MealSlot) => void;
}) {
  const remove = useRemoveMeal(localDate);
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="heading">{copy.timeline.title}</Text>
      {SLOTS.map((slot) => {
        const inSlot = meals.filter((m) => m.slot === slot);
        const name = copy.slots[slot];
        if (inSlot.length === 0) {
          return (
            <View
              key={slot}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 56,
                paddingHorizontal: spacing.md,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.border,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="calloutStrong">{name}</Text>
                <Text variant="caption" color="textMuted">
                  {copy.timeline.notLogged}
                </Text>
              </View>
              {canLog ? (
                <Button
                  title={copy.timeline.log}
                  variant="quiet"
                  accessibilityLabel={copy.timeline.logLabel(name)}
                  onPress={() => {
                    onLog(slot);
                  }}
                />
              ) : null}
            </View>
          );
        }
        return inSlot.map((meal) => (
          <View
            key={meal.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radius.lg,
              borderCurve: 'continuous',
              backgroundColor: colors.surface,
              boxShadow: shadows.card,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="calloutStrong">{name}</Text>
              <Text variant="callout" color="textMuted" numberOfLines={2}>
                {meal.items.map((item) => item.name).join(', ')}
              </Text>
            </View>
            <Text variant="bodyStrong" numeric>
              {formatNumber(meal.totals.kcal)}
            </Text>
            <Button
              title={copy.timeline.remove}
              variant="quiet"
              accessibilityLabel={copy.timeline.removeLabel(name)}
              onPress={() => {
                remove.mutate(meal.id);
              }}
            />
          </View>
        ));
      })}
      {remove.isError ? (
        <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
          {copy.states.removeFailed}
        </Text>
      ) : null}
    </View>
  );
}
