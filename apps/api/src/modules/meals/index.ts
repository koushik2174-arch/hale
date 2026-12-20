// Public surface of the meals module. Other modules import only from here.
export { MealsModule } from './meals.module';
export { MealLog } from './application/meal-log';
export type { DayTotal, Meal, MealSlot } from './domain/meal';
export { MAX_DAYS_BACK } from './domain/meal';
