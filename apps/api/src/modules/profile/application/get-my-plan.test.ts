import { describe, expect, it } from 'vitest';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { BodyProfile } from '../domain/body-profile';
import type { DailyTargets } from '../domain/daily-targets';
import { GetMyPlan } from './get-my-plan';
import type { IdentityGateway, PlanRepository } from './ports';

const targets: DailyTargets = {
  kcal: 1700,
  proteinG: 70,
  carbsG: 230,
  fatG: 53,
  fiberG: 25,
  explanation: {
    bmrKcal: 1300,
    activityFactor: 1.375,
    maintenanceKcal: 1788,
    adjustmentKcal: -88,
    weeklyChangeKg: 0,
    expectedTargetDate: null,
    flooredForSafety: false,
  },
};

const storedPlan = {
  profile: BodyProfile.restore({
    goal: 'eat_better',
    why: null,
    sex: 'female',
    birthYear: 1990,
    heightCm: 160,
    weightKg: 60,
    targetWeightKg: null,
    pace: null,
    activity: 'light',
    diet: 'veg',
    timezone: 'Asia/Kolkata',
  }),
  targets,
};

const plans: PlanRepository = {
  findCurrent: () => Promise.resolve(storedPlan),
  save: () => Promise.resolve(),
};

const identityWithName = (name: string | null): IdentityGateway => ({
  nameOf: () => Promise.resolve(name),
  completeOnboarding: () => Promise.resolve(),
});

describe('GetMyPlan', () => {
  it('returns the plan with the person’s name', async () => {
    const plan = await new GetMyPlan(plans, identityWithName('Meera')).execute('user-1');
    expect(plan.name).toBe('Meera');
  });

  it('treats a saved plan without a name as unfinished onboarding', async () => {
    await expect(
      new GetMyPlan(plans, identityWithName(null)).execute('user-1'),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
