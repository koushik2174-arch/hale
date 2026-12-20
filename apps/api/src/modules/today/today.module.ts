import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity';
import { MealsModule } from '../meals';
import { ProfileModule } from '../profile';
import { GetToday } from './application/get-today';
import { MEAL_HISTORY, PLAN_SOURCE } from './application/ports';
import { MealLogHistory } from './infrastructure/meal-log-history';
import { ProfilePlanSource } from './infrastructure/profile-plan-source';
import { TodayController } from './interface/today.controller';

@Module({
  imports: [IdentityModule, ProfileModule, MealsModule],
  controllers: [TodayController],
  providers: [
    GetToday,
    { provide: PLAN_SOURCE, useClass: ProfilePlanSource },
    { provide: MEAL_HISTORY, useClass: MealLogHistory },
  ],
  exports: [GetToday],
})
export class TodayModule {}
