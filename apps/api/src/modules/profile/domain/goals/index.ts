import type { GoalType } from '../body-profile';
import { BuildStrengthStrategy } from './build-strength.strategy';
import type { GoalStrategy } from './goal-strategy';
import { LoseWeightStrategy } from './lose-weight.strategy';
import { MaintainStrategy } from './maintain.strategy';

export type { EnergyPlan, GoalStrategy } from './goal-strategy';

/** The registry: a new goal is one new class plus one line here. */
export const GOAL_STRATEGIES: Readonly<Record<GoalType, GoalStrategy>> = {
  lose_weight: new LoseWeightStrategy(),
  build_strength: new BuildStrengthStrategy(),
  eat_better: new MaintainStrategy(),
  improve_marker: new MaintainStrategy(),
};
