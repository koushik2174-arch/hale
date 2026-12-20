import type { Meal } from '@hale/contracts';
import { View } from 'react-native';
import { formatNumber } from '@/shared/lib/format';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Button, Text } from '@/shared/ui';
import { useDayMeals, useRemoveMeal } from '../api/use-meals';
import { copy } from '../copy';

const SLOT_ORDER = { breakfast: 0, lunch: 1, snack: 2, dinner: 3 } as const;

/** The day's meals in eating order, each removable. */
export function DayMeals({ localDate }: { localDate: string }) {
  const meals = useDayMeals(localDate);
  const remove = useRemoveMeal(localDate);

  if (meals.isPending) {
    return (
      <View style={{ gap: spacing.sm }} accessibilityElementsHidden>
        {[0, 1].map((key) => (
          <View
            key={key}
            style={{ height: 64, borderRadius: radius.lg, backgroundColor: colors.fill }}
          />
        ))}
      </View>
    );
  }
  if (meals.isError && !meals.data) {
    return (
      <View style={{ gap: spacing.xs }}>
        <Text variant="callout" color="textMuted">
          {copy.day.loadFailed}
        </Text>
        <Button
          title={copy.actions.retry}
          variant="secondary"
          onPress={() => void meals.refetch()}
        />
      </View>
    );
  }
  const list = [...meals.data].sort(
    (a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot] || a.loggedAt.localeCompare(b.loggedAt),
  );
  if (list.length === 0) {
    return (
      <Text variant="callout" color="textMuted">
        {copy.day.empty}
      </Text>
    );
  }
  return (
    <View style={{ gap: spacing.sm }}>
      {remove.isError ? (
        <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
          {copy.day.removeFailed}
        </Text>
      ) : null}
      {list.map((meal) => (
        <MealCard
          key={meal.id}
          meal={meal}
          onRemove={() => {
            remove.mutate(meal.id);
          }}
        />
      ))}
    </View>
  );
}

function MealCard({ meal, onRemove }: { meal: Meal; onRemove: () => void }) {
  const slot = copy.slots[meal.slot];
  return (
    <View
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
        <Text variant="calloutStrong">{slot}</Text>
        <Text variant="callout" color="textMuted" numberOfLines={2}>
          {meal.items.map((item) => item.name).join(', ')}
        </Text>
      </View>
      <Text variant="bodyStrong" numeric>
        {copy.day.kcal(formatNumber(meal.totals.kcal))}
      </Text>
      <Button title={copy.day.remove} variant="quiet" onPress={onRemove} />
    </View>
  );
}
