import { Injectable } from '@nestjs/common';
import { GetToday } from '../../today';
import type { AskContext, AskContextSource } from '../application/ports';

/** Builds the advisor's context from the Today view, keeping only numbers and food names. */
@Injectable()
export class TodayContextSource implements AskContextSource {
  constructor(private readonly getToday: GetToday) {}

  async contextFor(userId: string): Promise<AskContext> {
    const today = await this.getToday.execute(userId, null);
    return {
      hour: today.hour,
      diet: today.diet,
      targets: { kcal: today.targets.kcal, proteinG: today.targets.proteinG },
      eaten: {
        kcal: today.eaten.kcal,
        proteinG: today.eaten.proteinG,
        carbsG: today.eaten.carbsG,
        fatG: today.eaten.fatG,
      },
      meals: today.meals.map((meal) => ({
        slot: meal.slot,
        foods: meal.items.map((item) => item.name),
        kcal: meal.totals.kcal,
      })),
    };
  }
}
