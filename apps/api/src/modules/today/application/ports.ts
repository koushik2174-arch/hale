import type { DayTotal, Meal } from '../../meals';
import type { Diet } from '../domain/brief';

/** What Today needs from a person's plan. Null until onboarding is finished. */
export interface TodayPlan {
  name: string;
  timezone: string;
  diet: Diet;
  targets: { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };
}

export interface PlanSource {
  planOf(userId: string): Promise<TodayPlan | null>;
}
export const PLAN_SOURCE = Symbol('PLAN_SOURCE');

/** What Today reads from the meal log. */
export interface MealHistory {
  forDay(userId: string, localDate: string): Promise<Meal[]>;
  totalsByDay(userId: string, from: string, to: string): Promise<DayTotal[]>;
}
export const MEAL_HISTORY = Symbol('MEAL_HISTORY');

/** A food lever from a lab report, as Today tracks it: grams against a daily cap or floor. */
export interface TodayFocus {
  id: 'fat_cap' | 'carb_cap' | 'fiber_floor';
  marker: string;
  kind: 'cap' | 'floor';
  grams: number;
  nutrient: 'fatG' | 'carbsG' | 'fiberG';
}

export interface FocusSource {
  /** Today's focus numbers, derived from the person's calorie target. */
  focusFor(userId: string, kcalTarget: number): Promise<TodayFocus[]>;
}
export const FOCUS_SOURCE = Symbol('FOCUS_SOURCE');
