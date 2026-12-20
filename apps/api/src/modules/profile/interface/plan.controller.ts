import { ProfileInput } from '@hale/contracts';
import type { MyPlan } from '@hale/contracts';
import { Body, Controller, Get, Put } from '@nestjs/common';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { CurrentUserId } from '../../identity';
import { GetMyPlan } from '../application/get-my-plan';
import type { PersonalPlan } from '../application/ports';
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

@Controller('plan')
export class PlanController {
  constructor(
    private readonly savePlan: SavePlan,
    private readonly getMyPlan: GetMyPlan,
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
    const plan = await this.savePlan.execute(userId, name, {
      ...answers,
      why: answers.why ?? null,
      targetWeightKg: answers.targetWeightKg ?? null,
      pace: answers.pace ?? null,
    });
    return toContract(plan);
  }
}
