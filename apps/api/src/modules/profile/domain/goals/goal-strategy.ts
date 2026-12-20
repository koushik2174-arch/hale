import type { BodyProfile } from '../body-profile';

export interface EnergyPlan {
  /** Kcal added to (positive) or removed from (negative) maintenance. */
  adjustmentKcal: number;
  /** Grams of protein per kg of the reference weight. */
  proteinPerKg: number;
  /** Weight the protein target is based on, before the calculator's healthy-weight cap. */
  proteinReferenceKg: number;
  /** False for goals that hold weight steady: no weekly change and no target date. */
  changesWeight: boolean;
}

/**
 * One strategy per goal. Adding a goal means adding a class and registering it in
 * goals/index.ts, never editing the calculator.
 */
export interface GoalStrategy {
  plan(profile: BodyProfile): EnergyPlan;
}
