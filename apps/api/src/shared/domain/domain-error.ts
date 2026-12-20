/**
 * Base for errors that are part of the domain's vocabulary ("not food", "report unreadable").
 * Each subclass carries a stable code; the HTTP layer decides the status. Domain code never
 * knows about HTTP.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';
}

export class ConflictError extends DomainError {
  readonly code = 'CONFLICT';
}

/** Input that is well-formed but breaks a business rule, with messages per field. */
export class RuleViolationError extends DomainError {
  readonly code = 'VALIDATION_FAILED';

  constructor(
    message: string,
    readonly fields: Readonly<Record<string, string>> = {},
  ) {
    super(message);
  }
}
