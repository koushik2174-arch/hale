import type { MealItem } from '@hale/contracts';
import { describe, expect, it } from 'vitest';
import { changeQuantity, extraItem, formatQuantity, slotForTime } from './portions';

const dal: MealItem = {
  name: 'Dal',
  catalogId: 'dal',
  quantity: 1,
  unit: 'katori',
  perUnit: { kcal: 150, proteinG: 8, carbsG: 20, fatG: 4, fiberG: 4 },
  confidence: 'medium',
  edited: false,
};

describe('changeQuantity', () => {
  it('moves by the unit’s step and marks the item edited', () => {
    expect(changeQuantity([dal], 0, 1)[0]).toMatchObject({ quantity: 1.5, edited: true });
  });

  it('never goes below one step', () => {
    const half = changeQuantity([{ ...dal, quantity: 0.5 }], 0, -1)[0];
    expect(half).toMatchObject({ quantity: 0.5, edited: false });
  });
});

describe('slotForTime', () => {
  it('guesses the meal from the hour', () => {
    const at = (h: number) => new Date(2026, 11, 20, h);
    expect([at(8), at(13), at(17), at(21), at(2)].map(slotForTime)).toEqual([
      'breakfast',
      'lunch',
      'snack',
      'dinner',
      'dinner',
    ]);
  });
});

describe('extraItem', () => {
  const question = {
    text: 'Ghee on the roti?',
    options: [
      { label: 'None', addKcal: 0 },
      { label: '1 tsp', addKcal: 45 },
    ],
  };

  it('turns a calorie-adding answer into its own line', () => {
    expect(extraItem(question, { label: '1 tsp', addKcal: 45 })).toMatchObject({
      name: 'Ghee on the roti: 1 tsp',
      perUnit: { kcal: 45, fatG: 5 },
    });
    expect(extraItem(question, { label: 'None', addKcal: 0 })).toBeNull();
  });
});

describe('formatQuantity', () => {
  it('writes halves the way people say them', () => {
    expect([0.5, 1, 1.5, 2.25, 1.3].map(formatQuantity)).toEqual(['½', '1', '1½', '2¼', '1.3']);
  });
});
