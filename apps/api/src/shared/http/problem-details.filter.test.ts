import {
  BadGatewayException,
  ForbiddenException,
  HttpException,
  MethodNotAllowedException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { NotFoundError, RuleViolationError } from '../domain/domain-error';
import { toProblem } from './problem-details.filter';

describe('toProblem', () => {
  it('maps domain errors by their code and keeps field messages', () => {
    expect(toProblem(new NotFoundError('No such meal'))).toEqual({
      type: 'about:blank',
      title: 'No such meal',
      status: 404,
      code: 'NOT_FOUND',
    });
    expect(toProblem(new RuleViolationError('Check this', { weightKg: 'Too low' }))).toMatchObject({
      status: 422,
      code: 'VALIDATION_FAILED',
      fields: { weightKg: 'Too low' },
    });
  });

  it.each([
    [new NotFoundException(), 404, 'NOT_FOUND'],
    [new MethodNotAllowedException(), 405, 'NOT_FOUND'],
    [new ForbiddenException(), 403, 'FORBIDDEN'],
    [new HttpException('Request Timeout', 408), 408, 'BAD_REQUEST'],
  ])('maps framework 4xx %#', (exception, status, code) => {
    expect(toProblem(exception)).toMatchObject({ status, code });
  });

  it('never exposes the message of a framework 5xx', () => {
    const problem = toProblem(new BadGatewayException('upstream 10.0.0.7 refused'));
    expect(problem).toMatchObject({ status: 502, code: 'INTERNAL' });
    expect(JSON.stringify(problem)).not.toContain('10.0.0.7');
  });

  it('hides unknown errors, including their message and stack', () => {
    const leaky = new Error('Key (phone)=(+919845012345) already exists');
    const body = JSON.stringify(toProblem(leaky));
    expect(body).not.toContain('+91');
    expect(body).not.toContain('at ');
    expect(toProblem(leaky)).toMatchObject({ status: 500, code: 'INTERNAL' });
  });
});
