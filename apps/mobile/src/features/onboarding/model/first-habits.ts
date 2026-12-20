import type { MyPlan } from '@hale/contracts';
import { copy } from '../copy';

export interface Habit {
  title: string;
  reason: string;
}

const roundTo5 = (n: number) => Math.round(n / 5) * 5;
const n = (value: number) => value.toLocaleString('en-IN');

/**
 * Three first habits for the plan reveal, each tied to the person's own numbers. Rules, not AI:
 * the same answers always give the same habits.
 */
export function firstHabits({ profile, targets }: MyPlan): Habit[] {
  const h = copy.habits;
  const protein: Habit = {
    title: h.protein.title,
    reason: h.protein.reason(n(targets.proteinG), n(roundTo5(targets.proteinG / 3))),
  };
  const source: Habit =
    profile.diet === 'vegan' ? h.vegan : profile.diet === 'veg' ? h.veg : h.eggs;
  const goalHabit: Habit =
    profile.goal === 'lose_weight'
      ? { title: h.sabzi.title, reason: h.sabzi.reason(n(targets.kcal)) }
      : profile.goal === 'build_strength'
        ? h.snack
        : { title: h.veggies.title, reason: h.veggies.reason(n(targets.fiberG)) };
  return [protein, source, goalHabit];
}
