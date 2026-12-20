import { Injectable } from '@nestjs/common';
import { MealLog } from '../../meals';
import type { DayTotal, Meal } from '../../meals';
import type { MealHistory } from '../application/ports';

/** Adapter over the meals module's public use case. */
@Injectable()
export class MealLogHistory implements MealHistory {
  constructor(private readonly mealLog: MealLog) {}

  forDay(userId: string, localDate: string): Promise<Meal[]> {
    return this.mealLog.forDay(userId, localDate);
  }

  totalsByDay(userId: string, from: string, to: string): Promise<DayTotal[]> {
    return this.mealLog.totalsByDay(userId, from, to);
  }
}
