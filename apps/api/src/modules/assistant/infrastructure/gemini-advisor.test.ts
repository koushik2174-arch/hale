import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AskContext } from '../application/ports';
import { GeminiAdvisor } from './gemini-advisor';

const config = {
  GEMINI_API_KEY: 'test-key-0123456789abcdef',
  GEMINI_MODEL: 'gemini-3.5-flash-lite',
  AI_TIMEOUT_MS: 5000,
} as const;

const context: AskContext = {
  hour: 19,
  diet: 'veg',
  targets: { kcal: 1400, proteinG: 100 },
  eaten: { kcal: 650, proteinG: 21, carbsG: 117, fatG: 10 },
  meals: [{ slot: 'lunch', foods: ['Roti', 'Dal'], kcal: 350 }],
};

const ok = (payload: unknown) =>
  new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }),
    { status: 200 },
  );

function stubFetch(response: Response) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

describe('GeminiAdvisor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends numbers and foods in one part and the question in another', async () => {
    const fetch = stubFetch(ok({ answer: ' Paneer bhurji with two rotis fits tonight. ' }));
    await expect(new GeminiAdvisor(config).answer('dinner?', context)).resolves.toBe(
      'Paneer bhurji with two rotis fits tonight.',
    );
    const sent = fetch.mock.calls[0]?.[1]?.body;
    const body = typeof sent === 'string' ? sent : '';
    expect(body).toContain('Question: dinner?');
    expect(body).toContain('Roti');
    expect(body).not.toMatch(/Riya|98450/);
  });

  it.each([
    ['a rejected request', new Response('{}', { status: 400 }), false],
    ['a rate limit', new Response('{}', { status: 429 }), true],
    ['an unusable reply', ok({ nope: true }), true],
  ])('turns %s into a retryable-or-not AI_UNAVAILABLE', async (_case, response, retryable) => {
    stubFetch(response);
    await expect(new GeminiAdvisor(config).answer('dinner?', context)).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
      retryable,
    });
  });
});
