import { z } from 'zod';
import { LocalDate } from './common.js';
import { Meal, MealSlot, MealTotals } from './meals.js';
import { BiomarkerId, FocusId } from './reports.js';

const Diet = z.enum(['veg', 'eggetarian', 'non_veg', 'vegan']);

/** The top-of-Today message as data; the app owns the words. */
export const Brief = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('start_day'), slot: MealSlot }),
  z.object({ kind: z.literal('missing_slot'), slot: MealSlot }),
  z.object({
    kind: z.literal('protein_gap'),
    proteinG: z.number(),
    targetG: z.number(),
    suggestion: Diet,
  }),
  z.object({ kind: z.literal('over'), overKcal: z.number() }),
  z.object({ kind: z.literal('day_complete'), proteinG: z.number(), targetG: z.number() }),
  z.object({ kind: z.literal('on_track'), kcalLeft: z.number(), proteinLeftG: z.number() }),
  z.object({
    kind: z.literal('past_day'),
    kcal: z.number(),
    targetKcal: z.number(),
    logged: z.boolean(),
  }),
]);
export type Brief = z.infer<typeof Brief>;

export const WeekDay = z.object({
  localDate: LocalDate,
  kcal: z.number(),
  logged: z.boolean(),
});
export type WeekDay = z.infer<typeof WeekDay>;

/** Everything the home screen shows, in one call. */
export const Today = z.object({
  localDate: LocalDate,
  isToday: z.boolean(),
  name: z.string(),
  targets: z.object({
    kcal: z.number(),
    proteinG: z.number(),
    carbsG: z.number(),
    fatG: z.number(),
    fiberG: z.number(),
  }),
  eaten: MealTotals,
  meals: z.array(Meal),
  /** The seven days ending on `localDate`, oldest first. */
  week: z.array(WeekDay).length(7),
  streak: z.object({
    current: z.number().int().min(0),
    frozen: z.array(LocalDate),
    loggedToday: z.boolean(),
  }),
  brief: Brief,
  /** Hour on the person's clock (their plan's timezone), for the greeting. */
  hour: z.number().int().min(0).max(23),
  /** Report focus areas, each a daily cap or floor in grams with what's eaten so far. */
  focus: z.array(
    z.object({
      id: FocusId,
      marker: BiomarkerId,
      kind: z.enum(['cap', 'floor']),
      grams: z.number(),
      eatenG: z.number(),
    }),
  ),
});
export type Today = z.infer<typeof Today>;
