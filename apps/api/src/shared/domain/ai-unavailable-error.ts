import { DomainError } from './domain-error';

/**
 * The AI couldn't answer. `AI_UNAVAILABLE` is transient (timeout, rate limit, unusable reply);
 * `AI_OFF` means no AI is configured at all, so the app says so instead of offering a retry.
 */
export class AiUnavailableError extends DomainError {
  readonly code: 'AI_UNAVAILABLE' | 'AI_OFF';

  constructor(
    message: string,
    /** Worth one more try: a rate limit or a malformed reply, not a timeout. */
    readonly retryable = false,
    off = false,
  ) {
    super(message);
    this.code = off ? 'AI_OFF' : 'AI_UNAVAILABLE';
  }

  /** For the Null Objects that stand in when no key is set. */
  static off(message: string): AiUnavailableError {
    return new AiUnavailableError(message, false, true);
  }
}
