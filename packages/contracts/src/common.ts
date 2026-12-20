import { z } from 'zod';

/** Stable, machine-readable error codes. The app maps each one to designed copy. */
export const ErrorCode = z.enum([
  'VALIDATION_FAILED',
  'BAD_REQUEST',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'AI_UNAVAILABLE',
  /** No AI is configured on this server: permanent, never worth retrying. */
  'AI_OFF',
  'INTERNAL',
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** Error body (RFC 9457 problem details) returned by every failing endpoint. */
export const ApiProblem = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  code: ErrorCode,
  detail: z.string().optional(),
  /** Field-level messages for VALIDATION_FAILED. */
  fields: z.record(z.string(), z.string()).optional(),
});
export type ApiProblem = z.infer<typeof ApiProblem>;

/** A calendar day in the user's own timezone, e.g. "2026-12-20". */
export const LocalDate = z.iso.date();
export type LocalDate = z.infer<typeof LocalDate>;

export const Id = z.uuid();
export type Id = z.infer<typeof Id>;
