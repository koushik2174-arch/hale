import { describe, expect, it } from 'vitest';
import { findBiomarker, toCanonical } from './biomarkers';
import { focusTarget, interpret } from './interpret';

describe('findBiomarker', () => {
  it('matches the names labs print, and nothing near them', () => {
    expect(findBiomarker('LDL Cholesterol (Direct)')).toBe('ldl');
    expect(findBiomarker('Glycated Haemoglobin')).toBe('hba1c');
    expect(findBiomarker('SGPT')).toBe('alt');
    expect(findBiomarker('LDL/HDL Ratio')).toBeNull();
    expect(findBiomarker('VLDL')).toBeNull();
  });
});

describe('toCanonical', () => {
  it('converts the units labs use and refuses the ones it can’t', () => {
    expect(toCanonical('fasting_glucose', 5.5, 'mmol/L')).toBe(99.09);
    expect(toCanonical('ldl', 160, 'mg/dL')).toBe(160);
    expect(toCanonical('vitamin_d', 50, 'nmol/L')).toBe(20.03);
    expect(toCanonical('ldl', 160, 'g/L')).toBeNull();
    expect(toCanonical('hba1c', 48, 'mmol/mol')).toBe(6.54);
  });

  it('reads the spellings Indian labs print', () => {
    expect(toCanonical('hemoglobin', 11.8, 'gm/dL')).toBe(11.8);
    expect(toCanonical('hemoglobin', 11.8, 'g%')).toBe(11.8);
    expect(toCanonical('hemoglobin', 11.8, 'gm%')).toBe(11.8);
    expect(toCanonical('tsh', 3.1, '\u03bcIU/mL')).toBe(3.1);
    expect(findBiomarker('Fasting Blood Glucose')).toBe('fasting_glucose');
    expect(findBiomarker('LDL Cholesterol - Calculated')).toBe('ldl');
  });

  it('never guesses a blank unit', () => {
    // Glucose 5.4 with no unit is mmol/L; judged as mg/dL it would look critically low.
    expect(toCanonical('fasting_glucose', 5.4, '')).toBeNull();
    expect(toCanonical('fasting_glucose', 5.4, '  ')).toBeNull();
  });
});

describe('interpret', () => {
  it('reads high LDL as a fat and fibre focus', () => {
    expect(interpret('ldl', 160, 'female')).toEqual({
      status: 'high',
      critical: false,
      focus: ['fat_cap', 'fiber_floor'],
    });
  });

  it('uses the range for the person’s sex', () => {
    expect(interpret('hdl', 45, 'male').status).toBe('in_range');
    expect(interpret('hdl', 45, 'female').status).toBe('low');
    expect(interpret('hemoglobin', 12.5, 'male').status).toBe('low');
  });

  it('flags values that need a doctor soon', () => {
    expect(interpret('hemoglobin', 7.2, 'female')).toMatchObject({ status: 'low', critical: true });
    expect(interpret('fasting_glucose', 92, 'female')).toEqual({
      status: 'in_range',
      critical: false,
      focus: [],
    });
  });
});

describe('focusTarget', () => {
  it('derives today’s numbers from calories', () => {
    expect(focusTarget('fat_cap', 1800)).toEqual({
      id: 'fat_cap',
      kind: 'cap',
      grams: 50,
      nutrient: 'fatG',
    });
    expect(focusTarget('carb_cap', 1800)).toMatchObject({
      id: 'carb_cap',
      kind: 'cap',
      grams: 203,
    });
    expect(focusTarget('fiber_floor', 1800)).toMatchObject({ kind: 'floor', grams: 30 });
  });
});
