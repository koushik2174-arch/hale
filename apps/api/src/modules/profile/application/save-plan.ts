import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../../shared/application/clock';
import type { Clock } from '../../../shared/application/clock';
import { localDateIn } from '../../../shared/domain/local-date';
import { BodyProfile } from '../domain/body-profile';
import type { BodyProfileProps } from '../domain/body-profile';
import { TargetCalculator } from '../domain/target-calculator';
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
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly calculator: TargetCalculator,
  ) {}

  async execute(userId: string, name: string, answers: BodyProfileProps): Promise<PersonalPlan> {
    const today = localDateIn(answers.timezone, this.clock.now());
    const year = Number(today.slice(0, 4));

    const profile = BodyProfile.create(answers, year);
    const targets = this.calculator.calculate(profile, { year, localDate: today });

    await this.plans.save(userId, { profile, targets }, today);
    // Idempotent: if this fails, retrying the whole request completes it.
    await this.identity.completeOnboarding(userId, name);
    return { name, profile, targets };
  }
}
