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
