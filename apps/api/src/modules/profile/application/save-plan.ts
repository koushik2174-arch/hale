import { Inject, Injectable } from '@nestjs/common';
import type { BodyProfileProps } from '../domain/body-profile';
import { PlanDrafter } from './plan-drafter';
import { IDENTITY_GATEWAY, PLAN_REPOSITORY } from './ports';
import type { IdentityGateway, PersonalPlan, PlanRepository } from './ports';

/**
 * Finishing onboarding, or editing goals later: compute fresh targets from the answers, keep
 * the arithmetic for "why", and mark the person as onboarded.
 */
@Injectable()
export class SavePlan {
  constructor(
    @Inject(PLAN_REPOSITORY) private readonly plans: PlanRepository,
    @Inject(IDENTITY_GATEWAY) private readonly identity: IdentityGateway,
    private readonly drafter: PlanDrafter,
  ) {}

  async execute(userId: string, name: string, answers: BodyProfileProps): Promise<PersonalPlan> {
    const { profile, targets, localDate } = this.drafter.draft(answers);
    await this.plans.save(userId, { profile, targets }, localDate);
    // Idempotent: if this fails, retrying the whole request completes it.
    await this.identity.completeOnboarding(userId, name);
    return { name, profile, targets };
  }
}
