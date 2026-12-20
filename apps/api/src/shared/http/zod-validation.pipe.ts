import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { RuleViolationError } from '../domain/domain-error';

/**
 * Parses a request part with a contract schema from @hale/contracts. Controllers receive the
 * parsed, typed value or the request is answered with VALIDATION_FAILED and per-field messages.
 */
export class ZodValidationPipe<TSchema extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: TSchema) {}

  transform(value: unknown): z.output<TSchema> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_';
      fields[key] ??= issue.message;
    }
    throw new RuleViolationError('Some fields need another look', fields);
  }
}
