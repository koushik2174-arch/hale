import { kcalRange, mealTotals } from '@hale/contracts';
import type { MealSlot } from '@hale/contracts';
import { useState } from 'react';
import { View } from 'react-native';
import { formatNumber } from '@/shared/lib/format';
import { colors, spacing } from '@/shared/theme';
import { Button, ChoiceCard, Segmented, Text } from '@/shared/ui';
import { copy } from '../copy';
import type { MealCaptureApi } from '../hooks/use-meal-capture';
import { isLargeMeal, itemsToLog } from '../model/capture';
import type { Editing } from '../model/capture';
import { ItemRow } from './item-row';

const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

/** The draft: an honest range, editable portions, one question at most, then Log. */
export function DraftEditor({ capture, editing }: { capture: MealCaptureApi; editing: Editing }) {
  const items = itemsToLog(editing);
  const range = kcalRange(items);
  const totals = mealTotals(items);
  // A very large meal is usually a portion slip: one extra look before it counts. Any change to
  // the portions changes the total, which asks again.
  const [lookedAtKcal, setLookedAtKcal] = useState<number | null>(null);
  const large = isLargeMeal(totals.kcal);
  const checking = large && lookedAtKcal === totals.kcal;

  return (
    <View style={{ gap: spacing.lg }}>
      {editing.transcript ? (
        <Text variant="callout" color="textMuted">
          {copy.editing.heard(editing.transcript)}
        </Text>
      ) : null}

      <View accessibilityLiveRegion="polite" style={{ gap: spacing.xxs }}>
        <Text variant="title" numeric>
          {range.low === range.high
            ? copy.editing.exact(formatNumber(range.low))
            : copy.editing.estimate(formatNumber(range.low), formatNumber(range.high))}
        </Text>
        <Text variant="callout" color="textMuted" numeric>
          {copy.editing.macros(
            formatNumber(Math.round(totals.proteinG)),
            formatNumber(Math.round(totals.carbsG)),
            formatNumber(Math.round(totals.fatG)),
          )}
        </Text>
        {range.low !== range.high ? (
          <Text variant="caption" color="textMuted">
            {copy.editing.estimateHint}
          </Text>
        ) : null}
      </View>

      <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.xs }}>
        {editing.items.length === 0 ? (
          <Text variant="callout" color="textMuted">
            {copy.editing.empty}
          </Text>
        ) : (
          editing.items.map((item, index) => (
            <ItemRow
              key={`${item.name}-${String(index)}`}
              item={item}
              onStep={(direction) => {
                capture.step(index, direction);
              }}
              onRemove={() => {
                capture.remove(index);
              }}
            />
          ))
        )}
      </View>

      {editing.unmatched.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="callout" color="warning">
            {capture.estimated
              ? copy.editing.estimateFailed
              : copy.editing.unmatched(editing.unmatched.join(', '))}
          </Text>
          {editing.source === 'text' && !capture.estimated ? (
            <>
              <Button
                title={copy.editing.estimateUnknown}
                variant="secondary"
                loading={capture.estimating}
                onPress={capture.estimate}
              />
              <Text variant="caption" color="textMuted">
                {copy.editing.estimateNote}
              </Text>
            </>
          ) : null}
          {editing.source === 'text' ? (
            <Button title={copy.editing.editText} variant="quiet" onPress={capture.typeInstead} />
          ) : null}
        </View>
      ) : null}

      {editing.question ? (
        <View
          style={{ gap: spacing.xs }}
          accessibilityRole="radiogroup"
          accessibilityLabel={editing.question.text}
        >
          <Text variant="bodyStrong">{editing.question.text}</Text>
          {editing.question.options.map((option, index) => (
            <ChoiceCard
              key={option.label}
              title={option.label}
              detail={option.addKcal > 0 ? `+${formatNumber(option.addKcal)} kcal` : undefined}
              selected={editing.answer === index}
              onSelect={() => {
                capture.answer(index);
              }}
            />
          ))}
        </View>
      ) : null}

      <Segmented
        label={copy.slotLabel}
        options={SLOTS.map((slot) => ({ value: slot, label: copy.slots[slot] }))}
        value={editing.slot}
        onChange={capture.setSlot}
      />

      {capture.logFailed ? (
        <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
          {copy.editing.logFailed}
        </Text>
      ) : null}
      {checking ? (
        <Text variant="callout" color="warning" accessibilityLiveRegion="polite">
          {copy.editing.largeMeal(formatNumber(totals.kcal))}
        </Text>
      ) : null}
      {items.length > 0 ? (
        <Button
          title={checking ? copy.editing.logAnyway : copy.editing.log(copy.slots[editing.slot])}
          loading={capture.logging}
          onPress={() => {
            if (large && !checking) {
              setLookedAtKcal(totals.kcal);
              return;
            }
            capture.submit(editing);
          }}
        />
      ) : (
        <Button title={copy.actions.typeInstead} onPress={capture.typeInstead} />
      )}
    </View>
  );
}
