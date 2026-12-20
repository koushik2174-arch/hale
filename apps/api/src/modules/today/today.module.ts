import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity';
import { MealsModule } from '../meals';
import { ProfileModule } from '../profile';
import { ReportsModule } from '../reports';
import { GetToday } from './application/get-today';
import { FOCUS_SOURCE, MEAL_HISTORY, PLAN_SOURCE } from './application/ports';
import { ReportFocusSource } from './infrastructure/report-focus-source';
import { MealLogHistory } from './infrastructure/meal-log-history';
import { ProfilePlanSource } from './infrastructure/profile-plan-source';
import { TodayController } from './interface/today.controller';

@Module({
  imports: [IdentityModule, ProfileModule, MealsModule, ReportsModule],
  controllers: [TodayController],
  providers: [
    GetToday,
    { provide: PLAN_SOURCE, useClass: ProfilePlanSource },
    { provide: MEAL_HISTORY, useClass: MealLogHistory },
    { provide: FOCUS_SOURCE, useClass: ReportFocusSource },
  ],
  exports: [GetToday],
})
export class TodayModule {}
