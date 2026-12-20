import { z } from 'zod';
import { ProfileInput } from './profile.js';
import { DailyTargets } from './targets.js';

/** The user's saved answers plus the targets computed from them: what the plan reveal shows. */
export const MyPlan = z.object({
  profile: ProfileInput,
  targets: DailyTargets,
});
export type MyPlan = z.infer<typeof MyPlan>;
