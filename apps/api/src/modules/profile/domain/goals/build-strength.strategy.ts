import type { BodyProfile } from '../body-profile';
import type { EnergyPlan, GoalStrategy } from './goal-strategy';

/** A small surplus for lean gain, with the highest protein of any goal. */
export class BuildStrengthStrategy implements GoalStrategy {
  plan(profile: BodyProfile): EnergyPlan {
    return {
      adjustmentKcal: 250,
      proteinPerKg: 1.8,
      proteinReferenceKg: profile.props.weightKg,
      changesWeight: true,
    };
  }
}
