import { ProfileInput, bmi, isAdultByBirthYear } from '@hale/contracts';
import type { ActivityLevel, DietStyle, GoalType, Pace, Sex } from '@hale/contracts';

/** Answers so far. Everything is optional until its step is passed. */
export interface OnboardingDraft {
  name: string;
  goal?: GoalType;
  why: string;
  sex?: Sex;
  birthYear?: number;
  /** Screened in the app only: never sent, never stored outside this device's draft. */
  pregnant?: boolean;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  pace?: Pace;
  activity?: ActivityLevel;
  diet?: DietStyle;
}

export const emptyDraft: OnboardingDraft = { name: '', why: '' };

export type StepId =
  'name' | 'goal' | 'why' | 'about' | 'measures' | 'target' | 'activity' | 'diet';

/**
 * The questions in order. Target and pace only matter when losing weight, and come after
 * activity so the live date preview already knows how active the person is.
 */
export function stepsFor(draft: OnboardingDraft): StepId[] {
  const steps: StepId[] = ['name', 'goal', 'why', 'about', 'measures', 'activity'];
  // Until a goal is picked, count the target step: the total may shrink later, never grow.
  if (draft.goal === undefined || draft.goal === 'lose_weight') steps.push('target');
  steps.push('diet');
  return steps;
}

export type StepProblem =
  | { kind: 'incomplete' }
  /** A gentle stop: Hale is not the right tool right now. */
  | { kind: 'stop'; reason: 'under18' | 'pregnant' }
  | { kind: 'invalid'; field: keyof OnboardingDraft; reason: InvalidReason };

/** Why an answer can't be used; screens map each reason to copy. */
export type InvalidReason =
  'birthYear' | 'heightRange' | 'weightRange' | 'targetNotBelow' | 'targetUnhealthy';

const MIN_TARGET_BMI = 18.5;

/** What stands between this step and the next, or null when it can be passed. */
export function stepProblem(
  step: StepId,
  draft: OnboardingDraft,
  currentYear: number,
): StepProblem | null {
  switch (step) {
    case 'name':
      return draft.name.trim() ? null : { kind: 'incomplete' };
    case 'goal':
      return draft.goal ? null : { kind: 'incomplete' };
    case 'why':
      return null; // optional
    case 'about': {
      if (!draft.sex || draft.birthYear === undefined) return { kind: 'incomplete' };
      if (draft.birthYear < 1925 || draft.birthYear > currentYear) {
        return { kind: 'invalid', field: 'birthYear', reason: 'birthYear' };
      }
      if (!isAdultByBirthYear(draft.birthYear, currentYear))
        return { kind: 'stop', reason: 'under18' };
      if (draft.sex === 'female' && draft.pregnant === undefined) return { kind: 'incomplete' };
      if (draft.pregnant) return { kind: 'stop', reason: 'pregnant' };
      return null;
    }
    case 'measures': {
      if (draft.heightCm === undefined || draft.weightKg === undefined)
        return { kind: 'incomplete' };
      if (draft.heightCm < 120 || draft.heightCm > 230) {
        return { kind: 'invalid', field: 'heightCm', reason: 'heightRange' };
      }
      if (draft.weightKg < 30 || draft.weightKg > 250) {
        return { kind: 'invalid', field: 'weightKg', reason: 'weightRange' };
      }
      return null;
    }
    case 'target': {
      if (draft.targetWeightKg === undefined || !draft.pace) return { kind: 'incomplete' };
      if (draft.weightKg !== undefined && draft.targetWeightKg >= draft.weightKg) {
        return {
          kind: 'invalid',
          field: 'targetWeightKg',
          reason: 'targetNotBelow',
        };
      }
      if (
        draft.heightCm !== undefined &&
        bmi(draft.targetWeightKg, draft.heightCm) < MIN_TARGET_BMI
      ) {
        return {
          kind: 'invalid',
          field: 'targetWeightKg',
          reason: 'targetUnhealthy',
        };
      }
      return null;
    }
    case 'activity':
      return draft.activity ? null : { kind: 'incomplete' };
    case 'diet':
      return draft.diet ? null : { kind: 'incomplete' };
  }
}

/** The lowest target weight a person of this height can pick (BMI 18.5), rounded up. */
export function lowestHealthyWeightKg(heightCm: number): number {
  const m = heightCm / 100;
  return Math.ceil(MIN_TARGET_BMI * m * m * 10) / 10;
}

/** The first step that still has a problem, or null when every answer is usable. */
export function firstProblemStep(draft: OnboardingDraft, currentYear: number): number | null {
  const index = stepsFor(draft).findIndex((step) => stepProblem(step, draft, currentYear) !== null);
  return index === -1 ? null : index;
}

/** The request body for the plan endpoints, or null if any answer is still missing. */
export function toProfileInput(draft: OnboardingDraft, timezone: string): ProfileInput | null {
  const losing = draft.goal === 'lose_weight';
  const parsed = ProfileInput.safeParse({
    name: draft.name.trim(),
    goal: draft.goal,
    ...(draft.why.trim() ? { why: draft.why.trim() } : {}),
    sex: draft.sex,
    birthYear: draft.birthYear,
    heightCm: draft.heightCm,
    weightKg: draft.weightKg,
    ...(losing ? { targetWeightKg: draft.targetWeightKg, pace: draft.pace } : {}),
    activity: draft.activity,
    diet: draft.diet,
    timezone,
  });
  // Pregnancy never leaves the device: it is not part of the contract.
  return parsed.success ? parsed.data : null;
}
