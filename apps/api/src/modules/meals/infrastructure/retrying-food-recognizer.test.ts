import { describe, expect, it, vi } from 'vitest';
import type { FoodRecognizer } from '../application/ports';
import { AiUnavailableError } from '../domain/errors';
import type { Recognition } from '../domain/recognition';
import { RetryingFoodRecognizer } from './retrying-food-recognizer';

const ok: Recognition = { foods: [], question: null, problem: 'not_food', transcript: null };

function failingOnce(error: Error) {
  const fromNames = vi
    .fn<FoodRecognizer['fromNames']>()
    .mockRejectedValueOnce(error)
    .mockResolvedValue(ok);
  const inner: FoodRecognizer = {
    fromPhoto: () => Promise.resolve(ok),
    fromSpeech: () => Promise.resolve(ok),
    fromNames,
  };
  return { inner, fromNames };
}

describe('RetryingFoodRecognizer', () => {
  it('retries once after a retryable failure', async () => {
    const { inner, fromNames } = failingOnce(new AiUnavailableError('busy', true));
    await expect(new RetryingFoodRecognizer(inner, 20_000).fromNames(['x'])).resolves.toBe(ok);
    expect(fromNames).toHaveBeenCalledTimes(2);
  });

  it('does not retry a timeout', async () => {
    const { inner, fromNames } = failingOnce(new AiUnavailableError('slow', false));
    await expect(new RetryingFoodRecognizer(inner, 20_000).fromNames(['x'])).rejects.toThrow(
      'slow',
    );
    expect(fromNames).toHaveBeenCalledTimes(1);
  });

  it('does not retry when half the budget is already spent', async () => {
    const { inner, fromNames } = failingOnce(new AiUnavailableError('busy', true));
    const clock = vi.fn<() => number>().mockReturnValueOnce(0).mockReturnValue(15_000);
    await expect(
      new RetryingFoodRecognizer(inner, 20_000, clock).fromNames(['x']),
    ).rejects.toThrow();
    expect(fromNames).toHaveBeenCalledTimes(1);
  });
});
