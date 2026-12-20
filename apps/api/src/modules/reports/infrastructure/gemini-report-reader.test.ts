import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiReportReader } from './gemini-report-reader';

const config = {
  GEMINI_API_KEY: 'test-key-0123456789abcdef',
  GEMINI_MODEL: 'gemini-3.5-flash-lite',
  AI_TIMEOUT_MS: 5000,
} as const;

const file = { base64: 'JVBERi0xLjQK', mimeType: 'application/pdf' };

const ok = (payload: unknown) =>
  new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }),
    { status: 200 },
  );

function stubFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn<typeof globalThis.fetch>().mockResolvedValue(response));
}

describe('GeminiReportReader', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps good rows, drops a bad one, and nulls a bad date', async () => {
    stubFetch(
      ok({
        problem: null,
        takenOn: '12/03/2026',
        markers: [
          { name: 'LDL Cholesterol', value: 162, unit: 'mg/dL', labLow: 0, labHigh: 100 },
          { name: '', value: 5, unit: '%' },
          { name: 'HbA1c', value: 5.9, unit: '%' },
        ],
      }),
    );
    await expect(new GeminiReportReader(config).read(file)).resolves.toEqual({
      takenOn: null,
      problem: null,
      markers: [
        { name: 'LDL Cholesterol', value: 162, unit: 'mg/dL', labLow: 0, labHigh: 100 },
        { name: 'HbA1c', value: 5.9, unit: '%', labLow: null, labHigh: null },
      ],
    });
  });

  it('calls a page with no results "not a report"', async () => {
    stubFetch(ok({ problem: null, takenOn: null, markers: [] }));
    await expect(new GeminiReportReader(config).read(file)).resolves.toMatchObject({
      problem: 'not_a_report',
    });
  });

  it('calls a rejected file unreadable', async () => {
    stubFetch(new Response('{}', { status: 400 }));
    await expect(new GeminiReportReader(config).read(file)).resolves.toMatchObject({
      problem: 'unreadable',
      markers: [],
    });
  });

  it('turns a malformed reply into a retryable AI error', async () => {
    stubFetch(ok({ rows: 'nope' }));
    await expect(new GeminiReportReader(config).read(file)).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
      retryable: true,
    });
  });
});
