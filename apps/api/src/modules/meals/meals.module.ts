import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env';
import { IdentityModule } from '../identity';
import { AnalyzeMeal } from './application/analyze-meal';
import { MealLog } from './application/meal-log';
import { FOOD_RECOGNIZER, MEAL_REPOSITORY } from './application/ports';
import { GeminiFoodRecognizer } from './infrastructure/gemini-food-recognizer';
import { RetryingFoodRecognizer } from './infrastructure/retrying-food-recognizer';
import { PrismaMealRepository } from './infrastructure/prisma-meal.repository';
import { UnavailableFoodRecognizer } from './infrastructure/unavailable-food-recognizer';
import { MealsController } from './interface/meals.controller';

@Module({
  imports: [IdentityModule],
  controllers: [MealsController],
  providers: [
    AnalyzeMeal,
    MealLog,
    { provide: MEAL_REPOSITORY, useClass: PrismaMealRepository },
    {
      // Chosen once from config; with no key, a Null Object refuses every call the same way.
      // The retry decorator wraps whichever provider is in use; with the budget equal to one
      // timeout, one analysis takes at most 1.5 timeouts (a retry only starts in the first half).
      provide: FOOD_RECOGNIZER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.GEMINI_API_KEY
          ? new RetryingFoodRecognizer(new GeminiFoodRecognizer(config), config.AI_TIMEOUT_MS)
          : new UnavailableFoodRecognizer(),
    },
  ],
  exports: [MealLog],
})
export class MealsModule {}
