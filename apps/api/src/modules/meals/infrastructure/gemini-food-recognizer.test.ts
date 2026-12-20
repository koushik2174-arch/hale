import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiFoodRecognizer } from './gemini-food-recognizer';

const config = {
  GEMINI_API_KEY: 'test-key-0123456789abcdef',
  GEMINI_MODEL: 'gemini-3.5-flash-lite',
  AI_TIMEOUT_MS: 5000,
} as const;

const reply = {
  problem: null,
  transcript: null,
  question: {
    text: 'Ghee on the roti?',
    options: [
      { label: 'None', addKcal: 0 },
      { label: '1 tsp', addKcal: 45 },
    ],
  },
  foods: [
    {
      name: 'Roti',
      quantity: 2,
      unit: 'piece',
      confidence: 'high',
      estimate: { kcal: 110, proteinG: 3, carbsG: 18, fatG: 3, fiberG: 2 },
    },
  ],
};

const geminiBody = (payload: unknown) => ({
  candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
});

function stubFetch(...responses: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const r of responses) fetch.mockResolvedValueOnce(r);
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const ok = (payload: unknown) => new Response(JSON.stringify(geminiBody(payload)), { status: 200 });
const recognizer = () => new GeminiFoodRecognizer(config);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GeminiFoodRecognizer', () => {
  it('sends the photo with the key in a header and maps the reply', async () => {
    const fetch = stubFetch(ok(reply));
    const result = await recognizer().fromPhoto({ base64: 'aW1n', mimeType: 'image/jpeg' });

    expect(result.foods[0]).toMatchObject({
      name: 'Roti',
      quantity: 2,
      estimatedPerUnit: { kcal: 110 },
    });
    expect(result.question?.options).toHaveLength(2);
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toEqual(expect.stringContaining('gemini-3.5-flash-lite:generateContent'));
    expect(url).not.toEqual(expect.stringContaining('test-key'));
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': config.GEMINI_API_KEY });
  });

  it('flags malformed output as worth one retry', async () => {
    stubFetch(ok({ foods: 'nonsense' }));
    await expect(recognizer().fromNames(['quinoa'])).rejects.toMatchObject({ retryable: true });
  });

  it('treats media the provider can’t read as unclear, not an outage', async () => {
    stubFetch(new Response('{}', { status: 400 }));
    await expect(
      recognizer().fromPhoto({ base64: 'x', mimeType: 'image/jpeg' }),
    ).resolves.toMatchObject({
      problem: 'unclear',
    });
  });

  it('reports a bad key as unavailable, never as a blurry photo', async () => {
    const body = { error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } };
    stubFetch(new Response(JSON.stringify(body), { status: 400 }));
    await expect(
      recognizer().fromPhoto({ base64: 'x', mimeType: 'image/jpeg' }),
    ).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' });
  });

  it('treats a 400 on food names as unavailable', async () => {
    stubFetch(new Response('{}', { status: 400 }));
    await expect(recognizer().fromNames(['quinoa'])).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
    });
  });

  it('turns a rate limit into a clear unavailable error', async () => {
    stubFetch(new Response('{}', { status: 429 }));
    await expect(
      recognizer().fromPhoto({ base64: 'x', mimeType: 'image/jpeg' }),
    ).rejects.toMatchObject({
      message: 'The AI is busy right now',
      retryable: true,
    });
  });

  it('never sends anything but the food input', async () => {
    const fetch = stubFetch(ok(reply));
    await recognizer().fromNames(['quinoa']);
    const body = fetch.mock.calls[0]?.[1]?.body;
    expect(body).toEqual(expect.stringContaining('quinoa'));
    expect(body).not.toEqual(expect.stringMatching(/\+91|phone|userId/i));
  });
});
