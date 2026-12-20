import { describe, expect, it } from 'vitest';
import { BodyProfile } from './body-profile';
import type { BodyProfileProps } from './body-profile';
import { GOAL_STRATEGIES } from './goals';
import { basalMetabolicRate, TargetCalculator } from './target-calculator';

const TODAY = { year: 2026, localDate: '2026-12-20' };

const riya: BodyProfileProps = {
  goal: 'lose_weight',
  why: null,
  sex: 'female',
  birthYear: 1998,
  heightCm: 165,
  weightKg: 68,
  targetWeightKg: 62,
  pace: 'steady',
  activity: 'light',
  diet: 'veg',
  timezone: 'Asia/Kolkata',
};

const calculate = (props: Partial<BodyProfileProps>) =>
  new TargetCalculator(GOAL_STRATEGIES).calculate(
    BodyProfile.create({ ...riya, ...props }, TODAY.year),
    TODAY,
  );

describe('basalMetabolicRate (Mifflin-St Jeor)', () => {
  it('matches the published formula', () => {
    expect(basalMetabolicRate('female', 68, 165, 28)).toBeCloseTo(1410.25);
    expect(basalMetabolicRate('male', 80, 178, 41)).toBeCloseTo(1712.5);
  });
});

describe('TargetCalculator', () => {
  it('builds Riya’s weight-loss plan and explains it', () => {
    const targets = calculate({});
    expect(targets).toEqual({
      kcal: 1400,
      proteinG: 100,
      fatG: 44,
      carbsG: 151,
      fiberG: 25,
      explanation: {
        bmrKcal: 1410,
        activityFactor: 1.375,
        maintenanceKcal: 1939,
        adjustmentKcal: -539,
        weeklyChangeKg: -0.49,
        expectedTargetDate: '2027-03-16',
        flooredForSafety: false,
      },
    });
  });

  it('never goes below the safety floor, and says so', () => {
    const targets = calculate({
      birthYear: 1986,
      heightCm: 150,
      weightKg: 50,
      targetWeightKg: 45,
      pace: 'brisk',
      activity: 'sedentary',
    });
    expect(targets.kcal).toBe(1200);
    expect(targets.explanation.flooredForSafety).toBe(true);
    // The floor slows the pace to ~0.08 kg a week: too slow to promise a date.
    expect(targets.explanation.weeklyChangeKg).toBe(-0.08);
    expect(targets.explanation.expectedTargetDate).toBeNull();
  });

  it('uses a higher floor for men', () => {
    const targets = calculate({
      sex: 'male',
      heightCm: 160,
      weightKg: 58,
      targetWeightKg: 55,
      pace: 'brisk',
      activity: 'sedentary',
    });
    expect(targets.kcal).toBe(1500);
  });

  it('adds a surplus and more protein to build strength', () => {
    const targets = calculate({ goal: 'build_strength', targetWeightKg: null, pace: null });
    expect(targets.explanation.adjustmentKcal).toBeGreaterThan(200);
    expect(targets.proteinG).toBe(120); // 1.8 g × 68 kg ≈ 122 → nearest 5
    expect(targets.explanation.expectedTargetDate).toBeNull();
  });

  it('holds weight steady to eat better', () => {
    // A stray target weight from an earlier goal must not produce a far-off date.
    const targets = calculate({ goal: 'eat_better', targetWeightKg: 66, pace: null });
    expect(Math.abs(targets.explanation.adjustmentKcal)).toBeLessThan(30); // rounding only
    expect(targets.explanation.weeklyChangeKg).toBe(0);
    expect(targets.explanation.expectedTargetDate).toBeNull();
  });

  it('caps protein at the healthy weight for the person’s height', () => {
    // 175 cm: BMI 25 is ~76.6 kg, so 1.8 g/kg → ~138 g, not 1.8 × 140 = 252 g.
    const heavy = calculate({
      sex: 'male',
      heightCm: 175,
      weightKg: 140,
      goal: 'build_strength',
      targetWeightKg: null,
      pace: null,
    });
    expect(heavy.proteinG).toBe(140);
  });

  it('keeps macros consistent with calories', () => {
    const { kcal, proteinG, carbsG, fatG } = calculate({});
    expect(Math.abs(proteinG * 4 + carbsG * 4 + fatG * 9 - kcal)).toBeLessThan(10);
  });
});

describe('BodyProfile safety rules', () => {
  it.each([
    [{ birthYear: 2010 }, 'birthYear'],
    [{ targetWeightKg: 48 }, 'targetWeightKg'],
    [{ targetWeightKg: 70 }, 'targetWeightKg'],
    [{ pace: null }, 'pace'],
    [{ birthYear: 2008 }, 'birthYear'], // turns 18 during 2026 at the earliest; might be 17
  ] as const)('refuses %o', (override, field) => {
    expect(() => BodyProfile.create({ ...riya, ...override }, TODAY.year)).toThrow(
      expect.objectContaining({ fields: expect.objectContaining({ [field]: expect.any(String) }) }),
    );
  });
});

describe('BodyProfile.restore', () => {
  it('accepts a stored profile without re-running creation rules', () => {
    expect(BodyProfile.restore({ ...riya, birthYear: 2008 }).props.birthYear).toBe(2008);
  });
});
