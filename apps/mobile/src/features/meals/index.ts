// Public surface of the meals feature. Other features import only from here.
export { MealCapture } from './components/meal-capture';
export { CaptureDock } from './components/capture-dock';
export { CaptureSheet } from './components/capture-sheet';
export { DayMeals } from './components/day-meals';
export { useMealCapture } from './hooks/use-meal-capture';
export type { MealCaptureApi } from './hooks/use-meal-capture';
export { DEFAULT_PHOTO_SOURCE } from './api/media';
export { mealsKey, useDayMeals, useRemoveMeal } from './api/use-meals';
export { copy as mealsCopy } from './copy';
