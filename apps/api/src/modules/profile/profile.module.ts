import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity';
import { GetMyPlan } from './application/get-my-plan';
import { IDENTITY_GATEWAY, PLAN_REPOSITORY } from './application/ports';
import { PlanDrafter } from './application/plan-drafter';
import { PreviewPlan } from './application/preview-plan';
import { SavePlan } from './application/save-plan';
import { GOAL_STRATEGIES } from './domain/goals';
import { TargetCalculator } from './domain/target-calculator';
import { IdentityModuleGateway } from './infrastructure/identity.gateway';
import { PrismaPlanRepository } from './infrastructure/prisma-plan.repository';
import { PlanController } from './interface/plan.controller';

@Module({
  imports: [IdentityModule],
  controllers: [PlanController],
  providers: [
    PlanDrafter,
    SavePlan,
    PreviewPlan,
    GetMyPlan,
    { provide: TargetCalculator, useValue: new TargetCalculator(GOAL_STRATEGIES) },
    { provide: PLAN_REPOSITORY, useClass: PrismaPlanRepository },
    { provide: IDENTITY_GATEWAY, useClass: IdentityModuleGateway },
  ],
  exports: [GetMyPlan],
})
export class ProfileModule {}
