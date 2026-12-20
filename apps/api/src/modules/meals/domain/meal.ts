import { catalogById } from './food-catalog';
import type { Nutrition } from './food-catalog';
import { totalsOf } from './meal-item';
import { RuleViolationError } from '../../../shared/domain/domain-error';
import { addDays } from '../../../shared/domain/local-date';
import type { MealItem } from './meal-item';

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type MealSource = 'photo' | 'voice' | 'text' | 'usual';

export interface MealEntry {
  localDate: string;
  slot: MealSlot;
  source: MealSource;
  items: MealItem[];
}

export interface Meal extends MealEntry {
  id: string;
  totals: Nutrition;
  loggedAt: Date;
}

/**
 * Catalog foods always carry the catalog's numbers and unit, whatever the client sent: the data
 * counts, not the request. Estimated foods keep their numbers.
 */
export function withCatalogTruth(items: readonly MealItem[]): MealItem[] {
  return items.map((item) => {
    const food = item.catalogId === null ? undefined : catalogById.get(item.catalogId);
    if (!food) return { ...item, catalogId: null };
    return { ...item, name: food.name, unit: food.unit, perUnit: food.perUnit };
  });
}

/** What one day added up to: enough for a week strip and a streak. */
export interface DayTotal {
  localDate: string;
  kcal: number;
  proteinG: number;
  meals: number;
}

/** How far back a meal can be logged; older days are history, not a log. */
export const MAX_DAYS_BACK = 30;

/** Totals no single meal reaches; past these the entry is a mistake, not a feast. */
export const MEAL_TOTAL_LIMITS: Readonly<Nutrition> = {
  kcal: 10_000,
  proteinG: 1_000,
  carbsG: 1_500,
  fatG: 1_000,
  fiberG: 300,
};

/**
 * A meal's day must be a real recent day for the person. Any timezone's today is within one
 * day of UTC's, so the window is checked against UTC without knowing their zone.
 */
export function assertLoggable(entry: MealEntry, now: Date): void {
  const utcToday = now.toISOString().slice(0, 10);
  if (
    entry.localDate > addDays(utcToday, 1) ||
    entry.localDate < addDays(utcToday, -MAX_DAYS_BACK - 1)
  ) {
    throw new RuleViolationError('Meals can be logged for the last 30 days', {
      localDate: 'Pick a day in the last 30 days',
    });
  }
  const totals = totalsOf(entry.items);
  const keys = ['kcal', 'proteinG', 'carbsG', 'fatG', 'fiberG'] as const;
  if (keys.some((key) => totals[key] > MEAL_TOTAL_LIMITS[key])) {
    throw new RuleViolationError('That meal is larger than any one meal can be', {
      items: 'Check the portions',
    });
  }
}
