import { Injectable } from '@nestjs/common';
import type { BodyProfileProps } from '../domain/body-profile';
import type { DailyTargets } from '../domain/daily-targets';
import { PlanDrafter } from './plan-drafter';

/**
 * The live "around 62 kg by 16 Mar" while someone picks a target and pace. Same maths and the
 * same safety rules as saving, so the preview can never promise what the plan won't give.
 */
@Injectable()
export class PreviewPlan {
  constructor(private readonly drafter: PlanDrafter) {}

  execute(answers: BodyProfileProps): DailyTargets {
    return this.drafter.draft(answers).targets;
  }
}
