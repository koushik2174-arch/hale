import { z } from 'zod';
import { LocalDate } from './common.js';

/** The daily numbers the user is aiming for, plus the arithmetic behind them. */
export const DailyTargets = z.object({
  kcal: z.number().int().positive(),
  proteinG: z.number().int().nonnegative(),
  carbsG: z.number().int().nonnegative(),
  fatG: z.number().int().nonnegative(),
  fiberG: z.number().int().nonnegative(),
  explanation: z.object({
    /** Energy burned at rest (Mifflin-St Jeor). */
    bmrKcal: z.number().int().positive(),
    /** Multiplier for daily activity, e.g. 1.375 for light activity. */
    activityFactor: z.number().positive(),
    /** Energy burned on a typical day, including activity. */
    maintenanceKcal: z.number().int().positive(),
    /** Negative for a deficit, positive for a surplus. */
    adjustmentKcal: z.number().int(),
    /** Expected weekly weight change; negative means loss. */
    weeklyChangeKg: z.number(),
    /** When the target weight is likely to be reached, if there is one. */
    expectedTargetDate: LocalDate.nullable(),
    /** True when a safety floor raised the calories above the plain arithmetic. */
    flooredForSafety: z.boolean(),
  }),
});
export type DailyTargets = z.infer<typeof DailyTargets>;
