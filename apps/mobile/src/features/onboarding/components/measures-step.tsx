import { useState } from 'react';
import { View } from 'react-native';
import { Segmented, TextField } from '@/shared/ui';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import { cmToFeetInches, feetInchesToCm, kgToLb, lbToKg, parseAmount } from '../model/units';
import type { HeightUnit, WeightUnit } from '../model/units';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

const text = (n: number | undefined) => (n === undefined ? '' : String(n));

export function MeasuresStep({ draft, update, fieldError }: StepProps) {
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('cm');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const initialFeet = draft.heightCm ? cmToFeetInches(draft.heightCm) : undefined;
  const [cm, setCm] = useState(text(draft.heightCm));
  const [feet, setFeet] = useState(text(initialFeet?.feet));
  const [inches, setInches] = useState(text(initialFeet?.inches));
  const [weight, setWeight] = useState(text(draft.weightKg));

  const setFeetInches = (f: string, i: string) => {
    setFeet(f);
    setInches(i);
    const ft = parseAmount(f);
    const inch = i.trim() === '' ? 0 : (parseAmount(i) ?? 0);
    update({ heightCm: ft === null ? undefined : feetInchesToCm(ft, inch) });
  };

  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.measures.title} hint={copy.measures.hint} />
      <View style={{ gap: spacing.sm }}>
        <Segmented
          label={copy.measures.height}
          options={[
            { value: 'cm', label: copy.units.cm },
            { value: 'ft', label: copy.units.ftIn },
          ]}
          value={heightUnit}
          onChange={(unit) => {
            setHeightUnit(unit);
            if (unit === 'ft' && draft.heightCm) {
              const fi = cmToFeetInches(draft.heightCm);
              setFeet(String(fi.feet));
              setInches(String(fi.inches));
            }
            if (unit === 'cm') setCm(text(draft.heightCm));
          }}
        />
        {heightUnit === 'cm' ? (
          <TextField
            label={copy.withUnit(copy.measures.height, copy.units.cm)}
            value={cm}
            onChangeText={(t) => {
              setCm(t);
              update({ heightCm: parseAmount(t) ?? undefined });
            }}
            placeholder="165"
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={fieldError('heightCm')}
          />
        ) : (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <TextField
                label={copy.measures.feet}
                value={feet}
                onChangeText={(t) => {
                  setFeetInches(t, inches);
                }}
                placeholder="5"
                keyboardType="number-pad"
                inputMode="numeric"
                error={fieldError('heightCm')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label={copy.measures.inches}
                value={inches}
                onChangeText={(t) => {
                  setFeetInches(feet, t);
                }}
                placeholder="5"
                keyboardType="number-pad"
                inputMode="numeric"
              />
            </View>
          </View>
        )}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Segmented
          label={copy.measures.weight}
          options={[
            { value: 'kg', label: copy.units.kg },
            { value: 'lb', label: copy.units.lb },
          ]}
          value={weightUnit}
          onChange={(unit) => {
            setWeightUnit(unit);
            if (draft.weightKg)
              setWeight(String(unit === 'lb' ? kgToLb(draft.weightKg) : draft.weightKg));
          }}
        />
        <TextField
          label={copy.withUnit(copy.measures.weight, copy.units[weightUnit])}
          value={weight}
          onChangeText={(t) => {
            setWeight(t);
            const value = parseAmount(t);
            update({
              weightKg: value === null ? undefined : weightUnit === 'lb' ? lbToKg(value) : value,
            });
          }}
          placeholder={weightUnit === 'kg' ? '68' : '150'}
          keyboardType="decimal-pad"
          inputMode="decimal"
          error={fieldError('weightKg')}
        />
      </View>
    </View>
  );
}
