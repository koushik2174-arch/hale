import type { PortionUnit } from './food-catalog';

/** Typical Indian household volumes. A katori is a small bowl, a plate holds about two. */
const MILLILITRES: Partial<Record<PortionUnit, number>> = {
  tsp: 5,
  tbsp: 15,
  katori: 150,
  cup: 150,
  glass: 250,
  plate: 300,
};

export const MIN_QUANTITY = 0.1;
export const MAX_QUANTITY = 50;

/**
 * Moves an amount between household units ("2 tbsp" of a food measured in tsp is 6), or
 * returns null when there's no honest conversion (a "plate" of something counted in pieces).
 */
export function convertPortion(
  quantity: number,
  from: PortionUnit,
  to: PortionUnit,
  piecesPerUnit?: number,
): number | null {
  if (from === to) return quantity;
  if (from === 'piece' && piecesPerUnit) return quantity / piecesPerUnit;
  const fromMl = MILLILITRES[from];
  const toMl = MILLILITRES[to];
  return fromMl && toMl ? (quantity * fromMl) / toMl : null;
}

/** Keeps a quantity inside what a meal can hold, to two decimals. */
export function boundedQuantity(quantity: number): { quantity: number; clamped: boolean } {
  if (!Number.isFinite(quantity)) return { quantity: 1, clamped: true };
  const bounded = Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, quantity));
  return { quantity: Math.round(bounded * 100) / 100, clamped: bounded !== quantity };
}
