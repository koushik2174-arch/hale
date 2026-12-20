import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { IDENTITY_GATEWAY, PLAN_REPOSITORY } from './ports';
import type { IdentityGateway, PersonalPlan, PlanRepository } from './ports';

@Injectable()
export class GetMyPlan {
  constructor(
    @Inject(PLAN_REPOSITORY) private readonly plans: PlanRepository,
    @Inject(IDENTITY_GATEWAY) private readonly identity: IdentityGateway,
  ) {}

  async execute(userId: string): Promise<PersonalPlan> {
    const [plan, name] = await Promise.all([
      this.plans.findCurrent(userId),
      this.identity.nameOf(userId),
    ]);
    // No name means onboarding stopped halfway (plan saved, completion failed): resume it.
    if (!plan || name === null) throw new NotFoundError('No plan yet. Finish onboarding first');
    return { ...plan, name };
  }
}
