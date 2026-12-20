import { z } from 'zod';

export const AskRequest = z.object({ question: z.string().trim().min(2).max(300) });
export type AskRequest = z.infer<typeof AskRequest>;

export const AskReply = z.object({
  answer: z.string().min(1).max(800),
  /** `distress` / `emergency`: fixed, human-written replies; never generated. */
  source: z.enum(['hale', 'distress', 'emergency']),
});
export type AskReply = z.infer<typeof AskReply>;
