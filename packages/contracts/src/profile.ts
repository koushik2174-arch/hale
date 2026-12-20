import { z } from 'zod';

export const Sex = z.enum(['female', 'male']);
export type Sex = z.infer<typeof Sex>;

export const ActivityLevel = z.enum(['sedentary', 'light', 'moderate', 'very_active']);
export type ActivityLevel = z.infer<typeof ActivityLevel>;

export const GoalType = z.enum(['lose_weight', 'build_strength', 'eat_better', 'improve_marker']);
export type GoalType = z.infer<typeof GoalType>;

/** Weekly pace for weight loss: gentle 0.25 kg, steady 0.5 kg, brisk 0.75 kg. */
export const Pace = z.enum(['gentle', 'steady', 'brisk']);
export type Pace = z.infer<typeof Pace>;

export const DietStyle = z.enum(['veg', 'eggetarian', 'non_veg', 'vegan']);
export type DietStyle = z.infer<typeof DietStyle>;

export const MIN_AGE_YEARS = 18;

/**
 * Only the birth year is collected, so assume the birthday has not come yet this year: someone
 * must turn 18 at the latest last year. This turns away some 18-year-olds, never a 17-year-old.
 */
export function isAdultByBirthYear(birthYear: number, currentYear: number): boolean {
  return currentYear - birthYear - 1 >= MIN_AGE_YEARS;
}
export const MIN_TARGET_BMI = 18.5;

/** True when the runtime (Node or Hermes) knows this IANA zone. */
export function isKnownTimezone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function bmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

/**
 * What onboarding collects. Pregnancy is screened inside the app (a gentle stop with a doctor
 * note) and is never sent or stored.
 */
export const ProfileInput = z
  .object({
    name: z.string().trim().min(1).max(40),
    goal: GoalType,
    /** The user's own words for why the goal matters; quoted back in nudges. */
    why: z.string().trim().max(140).optional(),
    sex: Sex,
    birthYear: z.number().int().min(1925),
    heightCm: z.number().min(120).max(230),
    weightKg: z.number().min(30).max(250),
    targetWeightKg: z.number().min(30).max(250).optional(),
    pace: Pace.optional(),
    activity: ActivityLevel,
    diet: DietStyle,
    /** IANA zone, e.g. "Asia/Kolkata". Decides which day a meal belongs to. */
    timezone: z.string().refine(isKnownTimezone, { error: 'Unknown timezone' }),
  })
  .refine((p) => isAdultByBirthYear(p.birthYear, new Date().getFullYear()), {
    error: 'Hale is built for adults 18 and over',
    path: ['birthYear'],
  })
  .refine((p) => p.goal !== 'lose_weight' || p.targetWeightKg !== undefined, {
    error: 'Add a target weight',
    path: ['targetWeightKg'],
  })
  .refine((p) => p.goal !== 'lose_weight' || p.pace !== undefined, {
    error: 'Pick a pace',
    path: ['pace'],
  })
  .refine(
    (p) =>
      p.goal !== 'lose_weight' || p.targetWeightKg === undefined || p.targetWeightKg < p.weightKg,
    { error: 'Target should be below your current weight', path: ['targetWeightKg'] },
  )
  .refine(
    (p) => p.targetWeightKg === undefined || bmi(p.targetWeightKg, p.heightCm) >= MIN_TARGET_BMI,
    { error: 'That target is below a healthy weight for your height', path: ['targetWeightKg'] },
  );
export type ProfileInput = z.infer<typeof ProfileInput>;
