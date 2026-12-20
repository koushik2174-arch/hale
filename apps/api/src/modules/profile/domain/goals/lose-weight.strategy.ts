import { RuleViolationError } from '../../../../shared/domain/domain-error';
import type { BodyProfile, Pace } from '../body-profile';
import { KCAL_PER_KG_BODY_WEIGHT } from '../energy';
import type { EnergyPlan, GoalStrategy } from './goal-strategy';

const KG_PER_WEEK: Readonly<Record<Pace, number>> = { gentle: 0.25, steady: 0.5, brisk: 0.75 };

/** A steady deficit from the chosen pace; higher protein protects muscle while losing. */
export class LoseWeightStrategy implements GoalStrategy {
  plan(profile: BodyProfile): EnergyPlan {
    const { pace, targetWeightKg } = profile.props;
    if (pace === null || targetWeightKg === null) {
      throw new RuleViolationError('Losing weight needs a target and a pace');
    }
    return {
      adjustmentKcal: -Math.round((KG_PER_WEEK[pace] * KCAL_PER_KG_BODY_WEIGHT) / 7),
      proteinPerKg: 1.6,
      // The goal weight avoids inflated protein targets at higher body weights.
      proteinReferenceKg: targetWeightKg,
      changesWeight: true,
    };
  }
}
