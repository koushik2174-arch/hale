import { z } from 'zod';
import { Id, LocalDate } from './common.js';

export const MealSlot = z.enum(['breakfast', 'lunch', 'snack', 'dinner']);
export type MealSlot = z.infer<typeof MealSlot>;

export const MealSource = z.enum(['photo', 'voice', 'text', 'usual']);
export type MealSource = z.infer<typeof MealSource>;

/** Standard base64 only; anything else would reach the AI as garbage. */
const Base64 = z
  .string()
  .min(1)
  .max(4_000_000)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Expected base64');

export const PortionUnit = z.enum([
  'piece',
  'katori',
  'plate',
  'cup',
  'glass',
  'tbsp',
  'tsp',
  'slice',
  'handful',
  'scoop',
]);
export type PortionUnit = z.infer<typeof PortionUnit>;

export const Nutrition = z.object({
  kcal: z.number().min(0).max(5000),
  proteinG: z.number().min(0).max(500),
  carbsG: z.number().min(0).max(1000),
  fatG: z.number().min(0).max(500),
  fiberG: z.number().min(0).max(200),
});
export type Nutrition = z.infer<typeof Nutrition>;

/** How sure the estimate is; decides the ± range shown until the person confirms. */
export const Confidence = z.enum(['high', 'medium', 'low']);
export type Confidence = z.infer<typeof Confidence>;

/** One food in a meal, in household units. Totals are always perUnit × quantity. */
export const MealItem = z.object({
  name: z.string().trim().min(1).max(80),
  /** Set when the food came from Hale's catalog; its numbers are then the catalog's. */
  catalogId: z.string().max(60).nullable(),
  quantity: z.number().positive().max(50),
  unit: PortionUnit,
  perUnit: Nutrition,
  confidence: Confidence,
  /** True once the person changed the AI's or parser's guess. */
  edited: z.boolean(),
});
export type MealItem = z.infer<typeof MealItem>;

/** Audio formats phones and browsers record in, all readable by the AI. */
export const VoiceMimeType = z.enum([
  'audio/m4a',
  'audio/mp4',
  'audio/aac',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/wav',
]);
export type VoiceMimeType = z.infer<typeof VoiceMimeType>;

/** What to analyse. Media is base64 so one JSON request carries it; the app downsizes first. */
export const AnalyzeMealRequest = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    text: z.string().trim().min(1).max(500),
    /**
     * The person tapped "Estimate with AI" for words Hale doesn't know. Off by default:
     * typed text can hold names, so it reaches an AI only when they choose.
     */
    estimateUnknown: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal('photo'),
    imageBase64: Base64,
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  }),
  z.object({
    kind: z.literal('voice'),
    audioBase64: Base64,
    mimeType: VoiceMimeType,
  }),
]);
export type AnalyzeMealRequest = z.infer<typeof AnalyzeMealRequest>;

/** One tap-to-answer question when a guess matters, e.g. "Ghee on the roti?". */
export const ClarifyingQuestion = z.object({
  text: z.string().max(120),
  options: z
    .array(z.object({ label: z.string().max(30), addKcal: z.number().min(0).max(500) }))
    .min(2)
    .max(4),
});
export type ClarifyingQuestion = z.infer<typeof ClarifyingQuestion>;

export const MealDraft = z.object({
  items: z.array(MealItem).max(20),
  /** What was heard, for voice; editable before logging. */
  transcript: z.string().nullable(),
  question: ClarifyingQuestion.nullable(),
  /** Set when nothing edible was found, with a reason the app turns into a tip. */
  problem: z.enum(['not_food', 'unclear', 'nothing_heard']).nullable(),
  /** Words the parser couldn't place, so the person can add them by hand. */
  unmatched: z.array(z.string().max(80)).max(20),
});
export type MealDraft = z.infer<typeof MealDraft>;

export const LogMealRequest = z.object({
  localDate: LocalDate,
  slot: MealSlot,
  source: MealSource,
  items: z.array(MealItem).min(1).max(20),
});
export type LogMealRequest = z.infer<typeof LogMealRequest>;

/** A whole meal's totals; per-item limits would reject a large but real thali. */
export const MealTotals = z.object({
  kcal: z.number().min(0).max(10_000),
  proteinG: z.number().min(0).max(1_000),
  carbsG: z.number().min(0).max(1_500),
  fatG: z.number().min(0).max(1_000),
  fiberG: z.number().min(0).max(300),
});
export type MealTotals = z.infer<typeof MealTotals>;

export const Meal = LogMealRequest.extend({
  id: Id,
  totals: MealTotals,
  loggedAt: z.iso.datetime(),
});
export type Meal = z.infer<typeof Meal>;

const RANGE_BY_CONFIDENCE: Readonly<Record<Confidence, number>> = {
  high: 0.08,
  medium: 0.15,
  low: 0.25,
};

const round = (n: number) => Math.round(n * 10) / 10;

/** Sum of perUnit × quantity across items. */
export function mealTotals(items: readonly MealItem[]): Nutrition {
  const sum = (pick: (n: Nutrition) => number) =>
    round(items.reduce((total, item) => total + pick(item.perUnit) * item.quantity, 0));
  return {
    kcal: Math.round(items.reduce((t, i) => t + i.perUnit.kcal * i.quantity, 0)),
    proteinG: sum((n) => n.proteinG),
    carbsG: sum((n) => n.carbsG),
    fatG: sum((n) => n.fatG),
    fiberG: sum((n) => n.fiberG),
  };
}

/**
 * The honest "~420–520 kcal" shown for estimates. Edited items count as exact. Rounded to 10s
 * so the range never looks more precise than it is.
 */
export function kcalRange(items: readonly MealItem[]): { low: number; high: number } {
  let low = 0;
  let high = 0;
  for (const item of items) {
    const kcal = item.perUnit.kcal * item.quantity;
    const spread = item.edited ? 0 : RANGE_BY_CONFIDENCE[item.confidence];
    low += kcal * (1 - spread);
    high += kcal * (1 + spread);
  }
  return { low: Math.floor(low / 10) * 10, high: Math.ceil(high / 10) * 10 };
}
