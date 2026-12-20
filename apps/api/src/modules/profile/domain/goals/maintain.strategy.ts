import type { BodyProfile } from '../body-profile';
import type { EnergyPlan, GoalStrategy } from './goal-strategy';

/** Eat better / improve a marker: keep weight steady; reports add focus areas on top. */
export class MaintainStrategy implements GoalStrategy {
  plan(profile: BodyProfile): EnergyPlan {
    return {
      adjustmentKcal: 0,
      proteinPerKg: 1.2,
      proteinReferenceKg: profile.props.weightKg,
      changesWeight: false,
    };
  }
}
