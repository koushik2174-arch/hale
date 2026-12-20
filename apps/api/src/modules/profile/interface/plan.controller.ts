import { ProfileInput } from '@hale/contracts';
import type { DailyTargets, MyPlan } from '@hale/contracts';
import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { CurrentUserId } from '../../identity';
import { GetMyPlan } from '../application/get-my-plan';
import type { PersonalPlan } from '../application/ports';
import type { BodyProfileProps } from '../domain/body-profile';
import { PreviewPlan } from '../application/preview-plan';
import { SavePlan } from '../application/save-plan';

function toContract({ name, profile, targets }: PersonalPlan): MyPlan {
  const p = profile.props;
  return {
    profile: {
      name,
      goal: p.goal,
      sex: p.sex,
      birthYear: p.birthYear,
      heightCm: p.heightCm,
      weightKg: p.weightKg,
      activity: p.activity,
      diet: p.diet,
      timezone: p.timezone,
      ...(p.why === null ? {} : { why: p.why }),
      ...(p.targetWeightKg === null ? {} : { targetWeightKg: p.targetWeightKg }),
      ...(p.pace === null ? {} : { pace: p.pace }),
    },
    targets,
  };
}

type Answers = Omit<z.output<typeof ProfileInput>, 'name'>;

/** Optional contract fields become explicit nulls in the domain. */
function toAnswers(answers: Answers): BodyProfileProps {
  return {
    ...answers,
    why: answers.why ?? null,
    targetWeightKg: answers.targetWeightKg ?? null,
    pace: answers.pace ?? null,
  };
}

@Controller('plan')
export class PlanController {
  constructor(
    private readonly savePlan: SavePlan,
    private readonly getMyPlan: GetMyPlan,
    private readonly previewPlan: PreviewPlan,
  ) {}

  @Get()
  async current(@CurrentUserId() userId: string): Promise<MyPlan> {
    return toContract(await this.getMyPlan.execute(userId));
  }

  /** Onboarding's last step and "edit goals" both land here. Returns the recomputed plan. */
  @Put()
  async save(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(ProfileInput)) body: z.output<typeof ProfileInput>,
  ): Promise<MyPlan> {
    const { name, ...answers } = body;
    return toContract(await this.savePlan.execute(userId, name, toAnswers(answers)));
  }

  /** Targets for answers in progress. Computes only; saves nothing. */
  @Post('preview')
  @HttpCode(200)
  preview(
    @Body(new ZodValidationPipe(ProfileInput)) body: z.output<typeof ProfileInput>,
  ): DailyTargets {
    const { name: _name, ...answers } = body;
    return this.previewPlan.execute(toAnswers(answers));
  }
}
