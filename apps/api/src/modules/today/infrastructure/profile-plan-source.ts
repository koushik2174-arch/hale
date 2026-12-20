import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { GetMyPlan } from '../../profile';
import type { PlanSource, TodayPlan } from '../application/ports';

/** Adapter over the profile module's public use case. */
@Injectable()
export class ProfilePlanSource implements PlanSource {
  constructor(private readonly getMyPlan: GetMyPlan) {}

  async planOf(userId: string): Promise<TodayPlan | null> {
    try {
      const plan = await this.getMyPlan.execute(userId);
      const { kcal, proteinG, carbsG, fatG, fiberG } = plan.targets;
      return {
        name: plan.name,
        timezone: plan.profile.props.timezone,
        diet: plan.profile.props.diet,
        targets: { kcal, proteinG, carbsG, fatG, fiberG },
      };
    } catch (error) {
      if (error instanceof NotFoundError) return null;
      throw error;
    }
  }
}
