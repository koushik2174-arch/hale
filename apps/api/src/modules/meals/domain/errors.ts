import { DomainError } from '../../../shared/domain/domain-error';

/** The AI could not be reached, is rate-limited, or kept returning unusable output. */
export class AiUnavailableError extends DomainError {
  readonly code = 'AI_UNAVAILABLE';

  constructor(
    message: string,
    /** Worth one more try: a rate limit or a malformed reply, not a timeout. */
    readonly retryable = false,
  ) {
    super(message);
  }
}
