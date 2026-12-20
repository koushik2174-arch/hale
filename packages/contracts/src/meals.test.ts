import { describe, expect, it } from 'vitest';
import { kcalRange, mealTotals } from './meals.js';
import type { MealItem } from './meals.js';

const roti: MealItem = {
  name: 'Roti',
  catalogId: 'roti',
  quantity: 2,
  unit: 'piece',
  perUnit: { kcal: 100, proteinG: 3, carbsG: 18, fatG: 2, fiberG: 2 },
  confidence: 'medium',
  edited: false,
};
const dal: MealItem = {
  ...roti,
  name: 'Dal',
  catalogId: 'dal',
  quantity: 1,
  unit: 'katori',
  perUnit: { kcal: 150, proteinG: 8, carbsG: 20, fatG: 4, fiberG: 4 },
};

describe('mealTotals', () => {
  it('multiplies per-unit values by quantity', () => {
    expect(mealTotals([roti, dal])).toEqual({
      kcal: 350,
      proteinG: 14,
      carbsG: 56,
      fatG: 8,
      fiberG: 8,
    });
  });
});

describe('kcalRange', () => {
  it('widens with uncertainty and narrows once edited', () => {
    expect(kcalRange([roti, dal])).toEqual({ low: 290, high: 410 });
    expect(kcalRange([{ ...roti, edited: true }])).toEqual({ low: 200, high: 200 });
  });
});
