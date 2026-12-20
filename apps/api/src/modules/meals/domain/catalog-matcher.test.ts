import { describe, expect, it } from 'vitest';
import { matchText, matchToCatalog } from './catalog-matcher';
import { totalsOf } from './meal-item';

const estimate = { kcal: 180, proteinG: 6, carbsG: 30, fatG: 4, fiberG: 3 };

describe('matchToCatalog', () => {
  it('uses the catalog’s numbers for a food it knows, with the model’s portion', () => {
    const { items } = matchToCatalog([
      { name: 'Roti', quantity: 3, unit: 'piece', estimatedPerUnit: null, confidence: 'medium' },
    ]);
    expect(items[0]).toMatchObject({ catalogId: 'roti', quantity: 3, perUnit: { kcal: 100 } });
  });

  it('converts the model’s unit into the catalog’s', () => {
    const { items } = matchToCatalog([
      { name: 'Rice', quantity: 1, unit: 'plate', estimatedPerUnit: null, confidence: 'high' },
    ]);
    expect(items[0]).toMatchObject({ catalogId: 'rice', quantity: 2, unit: 'katori' });
  });

  it('keeps the model’s estimate for a dish the catalog doesn’t know exactly', () => {
    const { items } = matchToCatalog([
      {
        name: 'Mutton biryani',
        quantity: 1,
        unit: 'plate',
        estimatedPerUnit: { ...estimate, kcal: 700 },
        confidence: 'high',
      },
    ]);
    expect(items[0]).toMatchObject({ catalogId: null, confidence: 'low', perUnit: { kcal: 700 } });
  });

  it('reports what nobody could put numbers on', () => {
    expect(
      matchToCatalog([
        { name: 'kombucha', quantity: 1, unit: null, estimatedPerUnit: null, confidence: 'low' },
      ]).unmatched,
    ).toEqual(['kombucha']);
  });
});

describe('matchText', () => {
  it('turns a typed lunch into items and totals without any AI', () => {
    const { items, unmatched } = matchText('2 roti, dal and bhindi');
    expect(unmatched).toEqual([]);
    expect(totalsOf(items)).toEqual({ kcal: 490, proteinG: 17, carbsG: 68, fatG: 17, fiberG: 13 });
  });

  it('only offers short food words to the AI, never what followed “with”', () => {
    const match = matchText('quinoa, lunch with priya and 2 roti');
    expect(match.unmatched).toEqual(['quinoa', 'priya']);
    expect(match.askable).toEqual(['quinoa']);
  });

  it('never offers words that sit next to a person or a place', () => {
    for (const text of [
      'dinner at rahul’s place',
      'meri wife ne banaya',
      'sent by mom',
      'lunch with priya',
    ]) {
      expect([text, matchText(text).askable]).toEqual([text, []]);
    }
  });
});
