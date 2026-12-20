import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from './create-test-app';

describe('ask', () => {
  let app: NestFastifyApplication;
  let auth: { authorization: string };

  beforeAll(async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'POST',
      url: '/v1/auth/identify',
      payload: { phone: '9845077801' },
    });
    auth = { authorization: `Bearer ${response.json<{ accessToken: string }>().accessToken}` };
  });

  afterAll(async () => {
    await app.close();
  });

  const ask = (question: unknown) =>
    app.inject({ method: 'POST', url: '/v1/ask', headers: auth, payload: { question } });

  it('meets distress with a person to call, even with no AI and no plan', async () => {
    const response = await ask('how do I starve myself before the wedding');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      source: 'distress',
      answer: expect.stringContaining('14416'),
    });
  });

  it('needs a plan for context before any AI call', async () => {
    expect((await ask('what should I eat tonight?')).statusCode).toBe(404);
  });

  it('says the AI is off rather than guessing when no key is set', async () => {
    await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: {
        name: 'Riya',
        goal: 'lose_weight',
        why: 'Feel lighter',
        sex: 'female',
        birthYear: 1998,
        heightCm: 165,
        weightKg: 68,
        targetWeightKg: 62,
        pace: 'steady',
        activity: 'light',
        diet: 'veg',
        timezone: 'Asia/Kolkata',
      },
    });
    const response = await ask('what should I eat tonight?');
    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({ code: 'AI_OFF' });
  });

  it('rejects empty and oversized questions', async () => {
    expect((await ask(' ')).statusCode).toBe(422);
    expect((await ask('x'.repeat(301))).statusCode).toBe(422);
  });

  it('needs a signed-in person', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/ask',
      payload: { question: 'what should I eat?' },
    });
    expect(response.statusCode).toBe(401);
  });
});
