import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../../shared/application/clock';
import type { Clock } from '../../../shared/application/clock';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { assertLoggable, withCatalogTruth } from '../domain/meal';
import type { DayTotal, Meal, MealEntry } from '../domain/meal';
import { MEAL_REPOSITORY } from './ports';
import type { MealRepository } from './ports';

/** Logging, editing, removing and listing a person's meals. */
@Injectable()
export class MealLog {
  constructor(
    @Inject(MEAL_REPOSITORY) private readonly meals: MealRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** The entry as it will be stored: catalog numbers applied, then checked. */
  private prepare(entry: MealEntry): MealEntry {
    const prepared = { ...entry, items: withCatalogTruth(entry.items) };
    assertLoggable(prepared, this.clock.now());
    return prepared;
  }

  log(userId: string, entry: MealEntry, idempotencyKey: string | null): Promise<Meal> {
    return this.meals.add(userId, this.prepare(entry), idempotencyKey);
  }

  async edit(userId: string, mealId: string, entry: MealEntry): Promise<Meal> {
    const meal = await this.meals.replace(userId, mealId, this.prepare(entry));
    if (!meal) throw new NotFoundError('That meal is no longer there');
    return meal;
  }

  async remove(userId: string, mealId: string): Promise<void> {
    if (!(await this.meals.remove(userId, mealId))) {
      throw new NotFoundError('That meal is no longer there');
    }
  }

  forDay(userId: string, localDate: string): Promise<Meal[]> {
    return this.meals.listForDay(userId, localDate);
  }

  totalsByDay(userId: string, from: string, to: string): Promise<DayTotal[]> {
    return this.meals.totalsByDay(userId, from, to);
  }
}
