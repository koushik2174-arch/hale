import { useState } from 'react';
import { View } from 'react-native';
import { Segmented, Text, TextField } from '@/shared/ui';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import { parseAmount } from '../model/units';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

export function AboutStep({ draft, update, fieldError, next }: StepProps) {
  const [yearText, setYearText] = useState(draft.birthYear ? String(draft.birthYear) : '');
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.about.title} />
      <View style={{ gap: spacing.xs }}>
        <Text variant="callout" color="textMuted">
          {copy.about.sexLabel}
        </Text>
        <Segmented
          label={copy.about.sexLabel}
          options={[
            { value: 'female', label: copy.about.sex.female },
            { value: 'male', label: copy.about.sex.male },
          ]}
          value={draft.sex}
          onChange={(sex) => {
            update({ sex, ...(sex === 'male' ? { pregnant: undefined } : {}) });
          }}
        />
        <Text variant="caption" color="textMuted">
          {copy.about.sexHint}
        </Text>
      </View>
      <TextField
        label={copy.about.yearLabel}
        value={yearText}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, 4);
          setYearText(digits);
          const year = digits.length === 4 ? parseAmount(digits) : null;
          update({ birthYear: year ?? undefined });
        }}
        placeholder={copy.about.yearPlaceholder}
        keyboardType="number-pad"
        inputMode="numeric"
        error={fieldError('birthYear')}
        returnKeyType="done"
        onSubmitEditing={next}
      />
      {draft.sex === 'female' ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="callout" color="textMuted">
            {copy.about.pregnantLabel}
          </Text>
          <Segmented
            label={copy.about.pregnantLabel}
            options={[
              { value: 'no', label: copy.about.no },
              { value: 'yes', label: copy.about.yes },
            ]}
            value={draft.pregnant === undefined ? undefined : draft.pregnant ? 'yes' : 'no'}
            onChange={(answer) => {
              update({ pregnant: answer === 'yes' });
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
