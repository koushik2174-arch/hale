import type { MyPlan } from '@hale/contracts';
import { describe, expect, it } from 'vitest';
import { firstHabits } from './first-habits';

const plan: MyPlan = {
  profile: {
    name: 'Riya',
    goal: 'lose_weight',
    sex: 'female',
    birthYear: 1998,
    heightCm: 165,
    weightKg: 68,
    targetWeightKg: 62,
    pace: 'steady',
    activity: 'light',
    diet: 'veg',
    timezone: 'Asia/Kolkata',
  },
  targets: {
    kcal: 1400,
    proteinG: 100,
    carbsG: 151,
    fatG: 44,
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
  },
};

describe('firstHabits', () => {
  it('ties each habit to the person’s own numbers and food style', () => {
    const habits = firstHabits(plan);
    expect(habits).toHaveLength(3);
    expect(habits[0]?.reason).toBe('100 g a day is about 35 g at each main meal.');
    expect(habits[1]?.title).toContain('Dal');
    expect(habits[2]?.reason).toContain('1,400 kcal');
  });

  it('keeps every reason within 20 words', () => {
    for (const diet of ['veg', 'vegan', 'eggetarian', 'non_veg'] as const) {
      for (const goal of ['lose_weight', 'build_strength', 'eat_better'] as const) {
        for (const habit of firstHabits({ ...plan, profile: { ...plan.profile, diet, goal } })) {
          expect(habit.reason.split(/\s+/).length).toBeLessThanOrEqual(20);
        }
      }
    }
  });
});
