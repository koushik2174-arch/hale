import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from './create-test-app';

async function signIn(app: NestFastifyApplication, phone: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/auth/identify',
    payload: { phone },
  });
  return { authorization: `Bearer ${response.json<{ accessToken: string }>().accessToken}` };
}

const today = new Date().toISOString().slice(0, 10);

describe('meals', () => {
  let app: NestFastifyApplication;
  let auth: { authorization: string };

  beforeAll(async () => {
    app = await createTestApp();
    auth = await signIn(app, '9845066601');
  });

  afterAll(async () => {
    await app.close();
  });

  const analyzeText = (text: string) =>
    app.inject({
      method: 'POST',
      url: '/v1/meals/analyze',
      headers: auth,
      payload: { kind: 'text', text },
    });

  it('turns typed text into an editable draft without any AI', async () => {
    const response = await analyzeText('2 roti, dal and bhindi');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      items: [{ catalogId: 'roti', quantity: 2 }, { catalogId: 'dal' }, { catalogId: 'bhindi' }],
      unmatched: [],
      problem: null,
    });
  });

  it('explains that photos need the AI when no key is configured', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/meals/analyze',
      headers: auth,
      payload: { kind: 'photo', imageBase64: 'aW1n', mimeType: 'image/jpeg' },
    });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({ code: 'AI_UNAVAILABLE' });
  });

  it('logs once per idempotency key, lists the day, edits and deletes', async () => {
    const draft = (await analyzeText('2 roti and dal')).json<{ items: unknown[] }>();
    const body = { localDate: today, slot: 'lunch', source: 'text', items: draft.items };
    const headers = { ...auth, 'idempotency-key': 'lunch-attempt-0001' };

    const first = await app.inject({ method: 'POST', url: '/v1/meals', headers, payload: body });
    const again = await app.inject({ method: 'POST', url: '/v1/meals', headers, payload: body });
    expect(first.statusCode).toBe(201);
    expect(again.json<{ id: string }>().id).toBe(first.json<{ id: string }>().id);
    expect(first.json()).toMatchObject({ totals: { kcal: 350, proteinG: 14 } });

    const day = await app.inject({ url: `/v1/meals?date=${today}`, headers: auth });
    expect(day.json()).toHaveLength(1);

    const id = first.json<{ id: string }>().id;
    const edited = await app.inject({
      method: 'PUT',
      url: `/v1/meals/${id}`,
      headers: auth,
      payload: { ...body, slot: 'dinner' },
    });
    expect(edited.json()).toMatchObject({ slot: 'dinner' });

    const removed = await app.inject({ method: 'DELETE', url: `/v1/meals/${id}`, headers: auth });
    expect(removed.statusCode).toBe(204);
    const gone = await app.inject({ method: 'DELETE', url: `/v1/meals/${id}`, headers: auth });
    expect(gone.statusCode).toBe(404);
  });

  it('uses the catalog’s numbers for catalog foods, whatever the request says', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/meals',
      headers: auth,
      payload: {
        localDate: today,
        slot: 'snack',
        source: 'text',
        items: [
          {
            name: 'Roti',
            catalogId: 'roti',
            quantity: 1,
            unit: 'piece',
            perUnit: { kcal: 1, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 },
            confidence: 'high',
            edited: true,
          },
        ],
      },
    });
    expect(response.json()).toMatchObject({ totals: { kcal: 100 } });
  });

  it('keeps each person’s meals to themselves', async () => {
    const other = await signIn(app, '9845066602');
    const mine = await app.inject({ url: `/v1/meals?date=${today}`, headers: auth });
    const id = mine.json<{ id: string }[]>()[0]?.id ?? '';
    const response = await app.inject({ method: 'DELETE', url: `/v1/meals/${id}`, headers: other });
    expect(response.statusCode).toBe(404);
    const theirs = await app.inject({ url: `/v1/meals?date=${today}`, headers: other });
    expect(theirs.json()).toEqual([]);
  });

  it('rejects a malformed date or idempotency key', async () => {
    expect((await app.inject({ url: '/v1/meals?date=yesterday', headers: auth })).statusCode).toBe(
      422,
    );
    const response = await app.inject({
      method: 'POST',
      url: '/v1/meals',
      headers: { ...auth, 'idempotency-key': 'bad key!' },
      payload: { localDate: today, slot: 'lunch', source: 'text', items: [] },
    });
    expect(response.statusCode).toBe(422);
  });

  it('logs exactly one meal when the same attempt arrives twice at once', async () => {
    const draft = (await analyzeText('3 idli')).json<{ items: unknown[] }>();
    const body = { localDate: today, slot: 'breakfast', source: 'text', items: draft.items };
    const headers = { ...auth, 'idempotency-key': 'race-attempt-0001' };
    const [a, b] = await Promise.all([
      app.inject({ method: 'POST', url: '/v1/meals', headers, payload: body }),
      app.inject({ method: 'POST', url: '/v1/meals', headers, payload: body }),
    ]);
    expect(a.json<{ id: string }>().id).toBe(b.json<{ id: string }>().id);
    const reused = await app.inject({
      method: 'POST',
      url: '/v1/meals',
      headers,
      payload: { ...body, slot: 'dinner' },
    });
    expect(reused.statusCode).toBe(409);
  });

  it('refuses days outside the last 30, and meals no one could eat', async () => {
    const draft = (await analyzeText('roti')).json<{ items: { quantity: number }[] }>();
    const log = (payload: object) =>
      app.inject({ method: 'POST', url: '/v1/meals', headers: auth, payload });
    const base = { localDate: today, slot: 'lunch', source: 'text', items: draft.items };
    expect((await log({ ...base, localDate: '2099-01-01' })).statusCode).toBe(422);
    expect((await log({ ...base, localDate: '1990-01-01' })).statusCode).toBe(422);
    const huge = Array.from({ length: 20 }, () => ({ ...draft.items[0], quantity: 50 }));
    const response = await log({ ...base, items: huge });
    expect(response.statusCode).toBe(422);
  });

  it('never fails on odd typing: zero denominators, huge counts, endless lists', async () => {
    for (const text of ['1/0 roti', '100 roti', Array(40).fill('roti').join(', ')]) {
      const response = await analyzeText(text);
      expect([text, response.statusCode]).toEqual([text, 200]);
    }
    const listed = (await analyzeText(Array(40).fill('kombucha').join(', '))).json<{
      unmatched: string[];
    }>();
    expect(listed.unmatched.length).toBeLessThanOrEqual(20);
  });

  it('converts stated units with the catalog’s table', async () => {
    const response = await analyzeText('2 tbsp ghee, 1 plate rice');
    expect(response.json()).toMatchObject({
      items: [
        { catalogId: 'ghee', quantity: 6 },
        { catalogId: 'rice', quantity: 2 },
      ],
    });
  });

  it('rejects media that isn’t base64, and bodies over the limit', async () => {
    const bad = await app.inject({
      method: 'POST',
      url: '/v1/meals/analyze',
      headers: auth,
      payload: { kind: 'photo', imageBase64: 'not base64!', mimeType: 'image/jpeg' },
    });
    expect(bad.statusCode).toBe(422);
    const huge = await app.inject({
      method: 'POST',
      url: '/v1/meals/analyze',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: JSON.stringify({
        kind: 'photo',
        imageBase64: 'A'.repeat(7 * 1024 * 1024),
        mimeType: 'image/jpeg',
      }),
    });
    expect(huge.statusCode).toBe(413);
  });

  it('won’t let one person edit another’s meal', async () => {
    const draft = (await analyzeText('dal')).json<{ items: unknown[] }>();
    const body = { localDate: today, slot: 'lunch', source: 'text', items: draft.items };
    const mine = await app.inject({
      method: 'POST',
      url: '/v1/meals',
      headers: auth,
      payload: body,
    });
    const other = await signIn(app, '9845066603');
    const response = await app.inject({
      method: 'PUT',
      url: `/v1/meals/${mine.json<{ id: string }>().id}`,
      headers: other,
      payload: body,
    });
    expect(response.statusCode).toBe(404);
  });
});
