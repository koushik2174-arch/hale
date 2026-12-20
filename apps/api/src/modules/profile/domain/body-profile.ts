import { RuleViolationError } from '../../../shared/domain/domain-error';

export type Sex = 'female' | 'male';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active';
export type GoalType = 'lose_weight' | 'build_strength' | 'eat_better' | 'improve_marker';
export type Pace = 'gentle' | 'steady' | 'brisk';
export type DietStyle = 'veg' | 'eggetarian' | 'non_veg' | 'vegan';

export interface BodyProfileProps {
  goal: GoalType;
  why: string | null;
  sex: Sex;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number | null;
  pace: Pace | null;
  activity: ActivityLevel;
  diet: DietStyle;
  timezone: string;
}

const MIN_AGE_YEARS = 18;
const MIN_TARGET_BMI = 18.5;

/**
 * What a person told us about their body and goal during onboarding (their name belongs to
 * identity). The constructor enforces the
 * safety rules from the plan even if a caller skipped request validation.
 */
export class BodyProfile {
  private constructor(readonly props: Readonly<BodyProfileProps>) {}

  static create(props: BodyProfileProps, currentYear: number): BodyProfile {
    // Only the birth year is known: assume this year's birthday has not happened yet.
    if (currentYear - props.birthYear - 1 < MIN_AGE_YEARS) {
      throw new RuleViolationError('Hale is built for adults', {
        birthYear: 'Hale is built for adults 18 and over',
      });
    }
    if (props.goal === 'lose_weight') {
      if (props.targetWeightKg === null) {
        throw new RuleViolationError('Losing weight needs a target', {
          targetWeightKg: 'Add a target weight',
        });
      }
      if (props.pace === null) {
        throw new RuleViolationError('Losing weight needs a pace', { pace: 'Pick a pace' });
      }
      if (props.targetWeightKg >= props.weightKg) {
        throw new RuleViolationError('Target should be below your current weight', {
          targetWeightKg: 'Target should be below your current weight',
        });
      }
    }
    if (
      props.targetWeightKg !== null &&
      bmi(props.targetWeightKg, props.heightCm) < MIN_TARGET_BMI
    ) {
      throw new RuleViolationError('That target is below a healthy weight', {
        targetWeightKg: 'That target is below a healthy weight for your height',
      });
    }
    return new BodyProfile(Object.freeze({ ...props }));
  }

  /** Rebuilds a stored profile. Rules were checked when it was created (age moves on, rows don't). */
  static restore(props: BodyProfileProps): BodyProfile {
    return new BodyProfile(Object.freeze({ ...props }));
  }

  ageIn(year: number): number {
    return year - this.props.birthYear;
  }
}

export function bmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}
