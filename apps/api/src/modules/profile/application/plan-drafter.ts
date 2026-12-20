import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../../shared/application/clock';
import type { Clock } from '../../../shared/application/clock';
import { localDateIn } from '../../../shared/domain/local-date';
import { BodyProfile } from '../domain/body-profile';
import type { BodyProfileProps } from '../domain/body-profile';
import { TargetCalculator } from '../domain/target-calculator';
import type { StoredPlan } from './ports';

export interface DraftedPlan extends StoredPlan {
  /** The person's own calendar day the targets start from. */
  localDate: string;
}

/** Answers → validated profile + targets, on the person's local "today". Saves nothing. */
@Injectable()
export class PlanDrafter {
  constructor(
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly calculator: TargetCalculator,
  ) {}

  draft(answers: BodyProfileProps): DraftedPlan {
    const localDate = localDateIn(answers.timezone, this.clock.now());
    const year = Number(localDate.slice(0, 4));
    const profile = BodyProfile.create(answers, year);
    const targets = this.calculator.calculate(profile, { year, localDate });
    return { profile, targets, localDate };
  }
}
