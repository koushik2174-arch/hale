import type { DayTotal, Meal, MealEntry } from '../domain/meal';
import type { Recognition } from '../domain/recognition';

export interface MediaInput {
  base64: string;
  mimeType: string;
}

/**
 * Reads foods out of a photo, speech, or unfamiliar food words. Never receives personal data.
 * Throws AiUnavailableError when it can't answer.
 */
export interface FoodRecognizer {
  fromPhoto(photo: MediaInput): Promise<Recognition>;
  fromSpeech(audio: MediaInput): Promise<Recognition>;
  /** Estimates for food names the catalog doesn't know. */
  fromNames(names: readonly string[]): Promise<Recognition>;
}
export const FOOD_RECOGNIZER = Symbol('FOOD_RECOGNIZER');

export interface MealRepository {
  /** Saves a meal; a repeated idempotency key returns the meal saved the first time. */
  add(userId: string, entry: MealEntry, idempotencyKey: string | null): Promise<Meal>;
  find(userId: string, mealId: string): Promise<Meal | null>;
  replace(userId: string, mealId: string, entry: MealEntry): Promise<Meal | null>;
  remove(userId: string, mealId: string): Promise<boolean>;
  listForDay(userId: string, localDate: string): Promise<Meal[]>;
  /** One row per day that has meals, oldest first, both ends included. */
  totalsByDay(userId: string, from: string, to: string): Promise<DayTotal[]>;
}
export const MEAL_REPOSITORY = Symbol('MEAL_REPOSITORY');
