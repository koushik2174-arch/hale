import { IdentifyRequest } from '@hale/contracts';
import { describe, expect, it } from 'vitest';
import { RuleViolationError } from '../domain/domain-error';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(IdentifyRequest);

  it('returns the parsed contract value', () => {
    expect(pipe.transform({ phone: '98450 12345' })).toEqual({ phone: '+919845012345' });
  });

  it('reports the first message per field', () => {
    const attempt = (): unknown => pipe.transform({ phone: '12' });
    expect(attempt).toThrow(RuleViolationError);
    expect(attempt).toThrow(
      expect.objectContaining({ fields: { phone: 'Enter a 10-digit Indian mobile number' } }),
    );
  });
});
