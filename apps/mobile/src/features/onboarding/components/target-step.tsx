import { useState } from 'react';
import { View } from 'react-native';
import { usePlanPreview } from '@/features/plan';
import { deviceTimezone, formatNumber, formatShortDate } from '@/shared/lib/format';
import { useDebounced } from '@/shared/lib/use-debounced';
import { Text, TextField } from '@/shared/ui';
import { colors, radius, spacing } from '@/shared/theme';
import { copy } from '../copy';
import { lowestHealthyWeightKg, stepProblem, toProfileInput } from '../model/draft';
import { parseAmount } from '../model/units';
import { ChoiceList } from './choice-list';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

/** Target weight and pace, with the date and calories updating live from the API's own maths. */
export function TargetStep({ draft, update, fieldError }: StepProps) {
  const [targetText, setTargetText] = useState(
    draft.targetWeightKg === undefined ? '' : String(draft.targetWeightKg),
  );
  const settled = useDebounced(draft, 350);
  // Diet doesn't change calories, so a placeholder is fine for the preview.
  const previewInput =
    stepProblem('target', settled, new Date().getFullYear()) === null
      ? toProfileInput({ ...settled, diet: settled.diet ?? 'veg' }, deviceTimezone())
      : null;
  const preview = usePlanPreview(previewInput);

  const lowest = draft.heightCm ? lowestHealthyWeightKg(draft.heightCm) : null;
  const targets = previewInput ? preview.data : undefined;

  // Never pair a number being typed with a date computed for an older one.
  const stale = settled !== draft || preview.isPlaceholderData;
  const ready = stepProblem('target', draft, new Date().getFullYear()) === null;
  let line: string | null = null;
  if (targets && !stale) {
    const kcal = formatNumber(targets.kcal);
    const date = targets.explanation.expectedTargetDate;
    line = targets.explanation.flooredForSafety
      ? copy.target.floored(kcal)
      : date && settled.targetWeightKg !== undefined
        ? copy.target.previewDate(String(settled.targetWeightKg), formatShortDate(date), kcal)
        : copy.target.previewNoDate(kcal);
  } else if (ready && preview.isError) {
    // Offline or server trouble: the plan is still computed on save, so don't block.
    line = copy.target.previewUnavailable;
  } else if (ready) {
    line = copy.target.previewing;
  }

  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.target.title} />
      <TextField
        label={copy.withUnit(copy.target.label, copy.units.kg)}
        value={targetText}
        onChangeText={(t) => {
          setTargetText(t);
          update({ targetWeightKg: parseAmount(t) ?? undefined });
        }}
        placeholder={draft.weightKg ? String(Math.round(draft.weightKg * 0.92)) : '62'}
        keyboardType="decimal-pad"
        inputMode="decimal"
        error={fieldError('targetWeightKg')}
        hint={lowest ? copy.target.lowest(String(lowest)) : undefined}
      />
      <View style={{ gap: spacing.sm }}>
        <Text variant="callout" color="textMuted">
          {copy.target.paceLabel}
        </Text>
        <ChoiceList
          options={copy.target.pace}
          value={draft.pace}
          onChange={(pace) => {
            update({ pace });
          }}
        />
      </View>
      {line ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            padding: spacing.md,
            borderLeftWidth: 3,
            borderLeftColor: colors.primary,
          }}
        >
          <Text variant="bodyStrong" numeric>
            {line}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
