import { describe, expect, it } from 'vitest';
import { readMarkers, suggestedFocus } from './report';

const line = (
  name: string,
  value: number,
  unit: string,
  labLow: number | null = null,
  labHigh: number | null = null,
) => ({
  name,
  value,
  unit,
  labLow,
  labHigh,
});

describe('readMarkers', () => {
  it('judges known markers on Hale’s range, in Hale’s unit', () => {
    const [ldl, glucose] = readMarkers(
      [line('LDL Cholesterol', 162, 'mg/dL', 0, 100), line('Fasting Blood Sugar', 6.1, 'mmol/L')],
      'female',
    );
    expect(ldl).toMatchObject({ markerId: 'ldl', status: 'high', range: { low: null, high: 129 } });
    expect(glucose).toMatchObject({
      markerId: 'fasting_glucose',
      value: 109.9,
      unit: 'mg/dL',
      status: 'high',
    });
  });

  it('shows unknown markers and odd units as printed, without judging them', () => {
    const [vldl, ldl] = readMarkers(
      [line('VLDL', 32, 'mg/dL', 5, 40), line('LDL', 1.6, 'g/L')],
      'male',
    );
    expect(vldl).toMatchObject({ markerId: null, status: 'unknown', range: { low: 5, high: 40 } });
    expect(ldl).toMatchObject({ markerId: 'ldl', status: 'unknown', value: 1.6, unit: 'g/L' });
  });
});

describe('suggestedFocus', () => {
  it('collects each focus once, crediting the first marker', () => {
    const results = readMarkers(
      [line('LDL', 162, 'mg/dL'), line('HbA1c', 6.2, '%'), line('HDL', 38, 'mg/dL')],
      'male',
    );
    expect(suggestedFocus(results)).toEqual([
      { id: 'fat_cap', marker: 'ldl' },
      { id: 'fiber_floor', marker: 'ldl' },
      { id: 'carb_cap', marker: 'hba1c' },
    ]);
  });
});
