import { describe, expect, it } from 'vitest';
import {
  emptyDraft,
  firstProblemStep,
  lowestHealthyWeightKg,
  stepProblem,
  stepsFor,
  toProfileInput,
} from './draft';
import type { OnboardingDraft } from './draft';

const YEAR = 2026;
const riya: OnboardingDraft = {
  name: ' Riya ',
  goal: 'lose_weight',
  why: '',
  sex: 'female',
  birthYear: 1998,
  pregnant: false,
  heightCm: 165,
  weightKg: 68,
  targetWeightKg: 62,
  pace: 'steady',
  activity: 'light',
  diet: 'veg',
};

describe('stepsFor', () => {
  it('asks for a target only when losing weight', () => {
    expect(stepsFor(riya)).toContain('target');
    expect(stepsFor({ ...riya, goal: 'eat_better' })).not.toContain('target');
    expect(stepsFor(emptyDraft)).toContain('target');
  });
});

describe('stepProblem', () => {
  it('needs an answer before moving on', () => {
    expect(stepProblem('name', emptyDraft, YEAR)).toEqual({ kind: 'incomplete' });
    expect(stepProblem('why', emptyDraft, YEAR)).toBeNull();
  });

  it('stops gently for anyone who might be under 18, or is pregnant', () => {
    expect(stepProblem('about', { ...riya, birthYear: 2008 }, YEAR)).toEqual({
      kind: 'stop',
      reason: 'under18',
    });
    expect(stepProblem('about', { ...riya, pregnant: true }, YEAR)).toEqual({
      kind: 'stop',
      reason: 'pregnant',
    });
  });

  it('asks women about pregnancy, not men', () => {
    expect(stepProblem('about', { ...riya, pregnant: undefined }, YEAR)).toEqual({
      kind: 'incomplete',
    });
    expect(stepProblem('about', { ...riya, sex: 'male', pregnant: undefined }, YEAR)).toBeNull();
  });

  it('refuses a target below a healthy weight', () => {
    expect(stepProblem('target', { ...riya, targetWeightKg: 48 }, YEAR)).toEqual({
      kind: 'invalid',
      field: 'targetWeightKg',
      reason: 'targetUnhealthy',
    });
    expect(lowestHealthyWeightKg(165)).toBe(50.4);
  });
});

describe('toProfileInput', () => {
  it('builds the API body and never includes pregnancy', () => {
    const input = toProfileInput(riya, 'Asia/Kolkata');
    expect(input).toMatchObject({ name: 'Riya', targetWeightKg: 62, pace: 'steady' });
    expect(input).not.toHaveProperty('pregnant');
    expect(input).not.toHaveProperty('why');
  });

  it('drops a leftover target when the goal changed away from weight loss', () => {
    const input = toProfileInput({ ...riya, goal: 'eat_better' }, 'Asia/Kolkata');
    expect(input).not.toHaveProperty('targetWeightKg');
  });

  it('is null until every answer is in', () => {
    expect(toProfileInput({ ...riya, diet: undefined }, 'Asia/Kolkata')).toBeNull();
  });
});

describe('firstProblemStep', () => {
  it('points at the first answer that still needs work', () => {
    expect(firstProblemStep(riya, YEAR)).toBeNull();
    expect(firstProblemStep({ ...riya, heightCm: undefined }, YEAR)).toBe(
      stepsFor(riya).indexOf('measures'),
    );
  });
});
