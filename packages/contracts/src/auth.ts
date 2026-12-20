import { z } from 'zod';
import { Id } from './common.js';
import { PhoneNumber } from './phone.js';

export const IdentifyRequest = z.object({ phone: PhoneNumber });
export type IdentifyRequest = z.input<typeof IdentifyRequest>;

export const SessionUser = z.object({
  id: Id,
  /** First name once onboarding has collected it. */
  name: z.string().nullable(),
  onboarded: z.boolean(),
});
export type SessionUser = z.infer<typeof SessionUser>;

export const IdentifyResponse = z.object({
  accessToken: z.string(),
  /** True when this number was seen for the first time. */
  isNew: z.boolean(),
  user: SessionUser,
});
export type IdentifyResponse = z.infer<typeof IdentifyResponse>;
