import { addDays } from '../../../shared/domain/local-date';
import type { ActivityLevel, BodyProfile, GoalType, Sex } from './body-profile';
import type { DailyTargets } from './daily-targets';
import { KCAL_PER_KG_BODY_WEIGHT } from './energy';
import type { GoalStrategy } from './goals';

export const ACTIVITY_FACTOR: Readonly<Record<ActivityLevel, number>> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
};

/** Common clinical floors: below these, intake needs medical supervision. */
const MIN_KCAL: Readonly<Record<Sex, number>> = { female: 1_200, male: 1_500 };
const FAT_SHARE_OF_KCAL = 0.28;
const FIBER_G_PER_1000_KCAL = 14;
const MIN_FIBER_G = 25;
/** Protein is never based on more than the weight at BMI 25 for the person's height. */
const PROTEIN_REFERENCE_BMI = 25;
/** Below this weekly change a target date is noise, not a forecast. */
const MIN_MEANINGFUL_KG_PER_WEEK = 0.1;
const MAX_FORECAST_DAYS = 104 * 7;

/** Mifflin-St Jeor resting energy expenditure. */
export function basalMetabolicRate(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

const roundTo = (value: number, step: number): number => Math.round(value / step) * step;

/** Turns a body profile into daily targets, with every intermediate number kept for "why". */
export class TargetCalculator {
  constructor(private readonly strategies: Readonly<Record<GoalType, GoalStrategy>>) {}

  calculate(profile: BodyProfile, today: { year: number; localDate: string }): DailyTargets {
    const p = profile.props;
    const bmr = basalMetabolicRate(p.sex, p.weightKg, p.heightCm, profile.ageIn(today.year));
    const activityFactor = ACTIVITY_FACTOR[p.activity];
    const maintenance = bmr * activityFactor;
    const energy = this.strategies[p.goal].plan(profile);

    const floor = MIN_KCAL[p.sex];
    const planned = maintenance + energy.adjustmentKcal;
    const flooredForSafety = planned < floor;
    const kcal = roundTo(Math.max(planned, floor), 50);

    // Maintain goals report no change: the 50-kcal rounding is not a plan to gain or lose.
    const exactWeeklyChangeKg = energy.changesWeight
      ? ((kcal - maintenance) * 7) / KCAL_PER_KG_BODY_WEIGHT
      : 0;

    const heightM = p.heightCm / 100;
    const proteinReferenceKg = Math.min(
      energy.proteinReferenceKg,
      PROTEIN_REFERENCE_BMI * heightM * heightM,
    );
    const proteinG = roundTo(energy.proteinPerKg * proteinReferenceKg, 5);
    const fatG = Math.round((kcal * FAT_SHARE_OF_KCAL) / 9);
    const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
    const fiberG = Math.max(MIN_FIBER_G, Math.round((kcal / 1000) * FIBER_G_PER_1000_KCAL));

    return {
      kcal,
      proteinG,
      carbsG,
      fatG,
      fiberG,
      explanation: {
        bmrKcal: Math.round(bmr),
        activityFactor,
        maintenanceKcal: Math.round(maintenance),
        adjustmentKcal: Math.round(kcal - maintenance),
        weeklyChangeKg: Math.round(exactWeeklyChangeKg * 100) / 100,
        expectedTargetDate: this.expectedDate(profile, exactWeeklyChangeKg, today.localDate),
        flooredForSafety,
      },
    };
  }

  private expectedDate(profile: BodyProfile, kgPerWeek: number, today: string): string | null {
    const { targetWeightKg, weightKg } = profile.props;
    if (targetWeightKg === null || Math.abs(kgPerWeek) < MIN_MEANINGFUL_KG_PER_WEEK) return null;
    const kgToGo = targetWeightKg - weightKg;
    // Moving away from the target (e.g. a floor turned a deficit into a surplus): no date.
    if (Math.sign(kgToGo) !== Math.sign(kgPerWeek)) return null;
    const days = Math.ceil((kgToGo / kgPerWeek) * 7);
    return days > MAX_FORECAST_DAYS ? null : addDays(today, days);
  }
}
