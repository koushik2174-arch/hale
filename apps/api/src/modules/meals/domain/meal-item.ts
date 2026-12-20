import type { Nutrition, PortionUnit } from './food-catalog';
import type { Confidence } from './recognition';

export interface MealItem {
  name: string;
  catalogId: string | null;
  quantity: number;
  unit: PortionUnit;
  perUnit: Nutrition;
  confidence: Confidence;
  edited: boolean;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function totalsOf(items: readonly MealItem[]): Nutrition {
  const sum = (pick: (n: Nutrition) => number) =>
    items.reduce((total, item) => total + pick(item.perUnit) * item.quantity, 0);
  return {
    kcal: Math.round(sum((n) => n.kcal)),
    proteinG: round1(sum((n) => n.proteinG)),
    carbsG: round1(sum((n) => n.carbsG)),
    fatG: round1(sum((n) => n.fatG)),
    fiberG: round1(sum((n) => n.fiberG)),
  };
}
