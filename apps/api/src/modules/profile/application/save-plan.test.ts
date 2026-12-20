import { describe, expect, it } from 'vitest';
import type { Clock } from '../../../shared/application/clock';
import { RuleViolationError } from '../../../shared/domain/domain-error';
import type { BodyProfileProps } from '../domain/body-profile';
import { GOAL_STRATEGIES } from '../domain/goals';
import { TargetCalculator } from '../domain/target-calculator';
import type { IdentityGateway, PlanRepository, StoredPlan } from './ports';
import { PlanDrafter } from './plan-drafter';
import { SavePlan } from './save-plan';

class RecordingPlans implements PlanRepository {
  saved: { userId: string; plan: StoredPlan; effectiveFrom: string }[] = [];
  findCurrent(): Promise<StoredPlan | null> {
    return Promise.resolve(this.saved.at(-1)?.plan ?? null);
  }
  save(userId: string, plan: StoredPlan, effectiveFrom: string): Promise<void> {
    this.saved.push({ userId, plan, effectiveFrom });
    return Promise.resolve();
  }
}

class RecordingIdentity implements IdentityGateway {
  completed: { userId: string; name: string }[] = [];
  nameOf(): Promise<string | null> {
    return Promise.resolve(null);
  }
  completeOnboarding(userId: string, name: string): Promise<void> {
    this.completed.push({ userId, name });
    return Promise.resolve();
  }
}

// 20:30 UTC on 20 Dec is 02:00 on 21 Dec in India.
const lateEvening: Clock = { now: () => new Date('2026-12-20T20:30:00Z') };

const answers: BodyProfileProps = {
  goal: 'lose_weight',
  why: 'Feel lighter at my sister’s wedding',
  sex: 'female',
  birthYear: 1998,
  heightCm: 165,
  weightKg: 68,
  targetWeightKg: 62,
  pace: 'steady',
  activity: 'light',
  diet: 'veg',
  timezone: 'Asia/Kolkata',
};

function setUp() {
  const plans = new RecordingPlans();
  const identity = new RecordingIdentity();
  return {
    plans,
    identity,
    savePlan: new SavePlan(
      plans,
      identity,
      new PlanDrafter(lateEvening, new TargetCalculator(GOAL_STRATEGIES)),
    ),
  };
}

describe('SavePlan', () => {
  it('saves targets effective from the person’s own today, then completes onboarding', async () => {
    const { plans, identity, savePlan } = setUp();
    const result = await savePlan.execute('user-1', 'Riya', answers);

    expect(result.targets.kcal).toBe(1400);
    expect(plans.saved).toHaveLength(1);
    expect(plans.saved[0]?.effectiveFrom).toBe('2026-12-21');
    expect(identity.completed).toEqual([{ userId: 'user-1', name: 'Riya' }]);
  });

  it('saves nothing when a safety rule fails', async () => {
    const { plans, identity, savePlan } = setUp();
    await expect(
      savePlan.execute('user-1', 'Riya', { ...answers, targetWeightKg: 45 }),
    ).rejects.toBeInstanceOf(RuleViolationError);
    expect(plans.saved).toHaveLength(0);
    expect(identity.completed).toHaveLength(0);
  });
});
