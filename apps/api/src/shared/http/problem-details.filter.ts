import type { ApiProblem, ErrorCode } from '@hale/contracts';
import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { DomainError, RuleViolationError } from '../domain/domain-error';

const STATUS_BY_CODE: Readonly<Record<ErrorCode, number>> = {
  VALIDATION_FAILED: HttpStatus.UNPROCESSABLE_ENTITY,
  BAD_REQUEST: HttpStatus.BAD_REQUEST,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  RATE_LIMITED: HttpStatus.TOO_MANY_REQUESTS,
  AI_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  AI_OFF: HttpStatus.SERVICE_UNAVAILABLE,
  INTERNAL: HttpStatus.INTERNAL_SERVER_ERROR,
};

/** Framework-raised statuses we expect; anything else falls back by class (4xx / 5xx). */
const CODE_BY_HTTP_STATUS: Readonly<Partial<Record<number, ErrorCode>>> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  405: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'BAD_REQUEST',
  415: 'BAD_REQUEST',
  422: 'VALIDATION_FAILED',
  429: 'RATE_LIMITED',
};

const GENERIC_SERVER_TITLE = 'Something went wrong on our side';

function isErrorCode(code: string): code is ErrorCode {
  return code in STATUS_BY_CODE;
}

/** Builds the RFC 9457 body for any thrown value. Pure, so it is unit-tested directly. */
export function toProblem(exception: unknown): ApiProblem {
  if (exception instanceof DomainError && isErrorCode(exception.code)) {
    return {
      type: 'about:blank',
      title: exception.message,
      status: STATUS_BY_CODE[exception.code],
      code: exception.code,
      ...(exception instanceof RuleViolationError ? { fields: { ...exception.fields } } : {}),
    };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const isServerError = status >= 500;
    return {
      type: 'about:blank',
      title: isServerError ? GENERIC_SERVER_TITLE : exception.message,
      status,
      code: CODE_BY_HTTP_STATUS[status] ?? (isServerError ? 'INTERNAL' : 'BAD_REQUEST'),
    };
  }
  return {
    type: 'about:blank',
    title: GENERIC_SERVER_TITLE,
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'INTERNAL',
  };
}

/** Logs only what helps debugging; driver errors can carry user data in `detail`/`meta`. */
function describeForLog(exception: unknown): Record<string, unknown> {
  if (exception instanceof Error) {
    const code: unknown = Reflect.get(exception, 'code');
    return { name: exception.name, message: exception.message, code, stack: exception.stack };
  }
  return { value: typeof exception };
}

/** Turns every thrown error into an RFC 9457 problem with a stable `code`. Never leaks stacks. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    const problem = toProblem(exception);
    // Known domain outcomes (AI off or busy) are expected states, not incidents: no stack.
    if (exception instanceof DomainError && problem.status >= 500) {
      this.logger.warn({ code: exception.code }, problem.title);
    } else if (problem.status >= 500) {
      this.logger.error({ err: describeForLog(exception) }, problem.title);
    }
    void reply
      .status(problem.status)
      .header('content-type', 'application/problem+json')
      .send(problem);
  }
}
