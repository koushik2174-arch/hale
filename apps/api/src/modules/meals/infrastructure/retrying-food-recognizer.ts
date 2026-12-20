import type { FoodRecognizer, MediaInput } from '../application/ports';
import { AiUnavailableError } from '../domain/errors';
import type { Recognition } from '../domain/recognition';

/**
 * Decorator: one more try when the AI was rate-limited or answered with something unusable,
 * as long as the first attempt left time for it. Keeps retry policy out of the adapter.
 */
export class RetryingFoodRecognizer implements FoodRecognizer {
  constructor(
    private readonly inner: FoodRecognizer,
    /** The whole budget for one analysis; no retry starts after half of it is spent. */
    private readonly budgetMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  fromPhoto(photo: MediaInput): Promise<Recognition> {
    return this.withRetry(() => this.inner.fromPhoto(photo));
  }

  fromSpeech(audio: MediaInput): Promise<Recognition> {
    return this.withRetry(() => this.inner.fromSpeech(audio));
  }

  fromNames(names: readonly string[]): Promise<Recognition> {
    return this.withRetry(() => this.inner.fromNames(names));
  }

  private async withRetry(attempt: () => Promise<Recognition>): Promise<Recognition> {
    const started = this.now();
    try {
      return await attempt();
    } catch (error) {
      const worthIt =
        error instanceof AiUnavailableError &&
        error.retryable &&
        this.now() - started < this.budgetMs / 2;
      if (!worthIt) throw error;
      return attempt();
    }
  }
}
