import { DomainError } from '../../../shared/domain/domain-error';

export class UnauthenticatedError extends DomainError {
  readonly code = 'UNAUTHENTICATED';

  constructor(message = 'Please sign in again') {
    super(message);
  }
}

/** The verifier said no (e.g. a wrong OTP once OTP exists). */
export class IdentityNotVerifiedError extends DomainError {
  readonly code = 'UNAUTHENTICATED';

  constructor() {
    super('We could not confirm this number');
  }
}
