import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localDateIn } from '../src/shared/domain/local-date';
import { createTestApp } from './create-test-app';

const plan = {
  name: 'Riya',
  goal: 'lose_weight',
  why: 'Feel lighter at my sister’s wedding',
  sex: 'female',
  birthYear: 1998,
  heightCm: 165,
  weightKg: 68,
  targetWeightKg: 62,
  pace: 'steady',
  activity: 'light',
  diet: 'veg',
  timezone: 'Asia/Kolkata',
};

async function signIn(app: NestFastifyApplication, phone: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/auth/identify',
    payload: { phone },
  });
  return { authorization: `Bearer ${response.json<{ accessToken: string }>().accessToken}` };
}

describe('today', () => {
  let app: NestFastifyApplication;
  let auth: { authorization: string };
  const today = localDateIn('Asia/Kolkata', new Date());

  beforeAll(async () => {
    app = await createTestApp();
    auth = await signIn(app, '9845077701');
    await app.inject({ method: 'PUT', url: '/v1/plan', headers: auth, payload: plan });
  });

  afterAll(async () => {
    await app.close();
  });

  const logLunch = async (text: string) => {
    const draft = await app.inject({
      method: 'POST',
      url: '/v1/meals/analyze',
      headers: auth,
      payload: { kind: 'text', text },
    });
    return app.inject({
      method: 'POST',
      url: '/v1/meals',
      headers: auth,
      payload: {
        localDate: today,
        slot: 'lunch',
        source: 'text',
        items: draft.json<{ items: unknown[] }>().items,
      },
    });
  };

  it('needs a finished plan', async () => {
    const stranger = await signIn(app, '9845077702');
    const response = await app.inject({ url: '/v1/today', headers: stranger });
    expect(response.statusCode).toBe(404);
  });

  it('starts a new day with a brief to log the first meal', async () => {
    const response = await app.inject({ url: '/v1/today', headers: auth });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      localDate: today,
      isToday: true,
      name: 'Riya',
      targets: { kcal: 1400 },
      eaten: { kcal: 0 },
      meals: [],
      streak: { current: 0, loggedToday: false },
      brief: { kind: 'start_day' },
    });
    expect(response.json<{ week: unknown[] }>().week).toHaveLength(7);
  });

  it('adds up what was eaten and counts the day for the streak', async () => {
    expect((await logLunch('2 roti, dal and bhindi')).statusCode).toBe(201);
    const body = (await app.inject({ url: '/v1/today', headers: auth })).json<{
      eaten: { kcal: number };
      meals: unknown[];
      streak: { current: number; loggedToday: boolean };
      week: { localDate: string; logged: boolean }[];
      brief: { kind: string };
    }>();
    expect(body.eaten.kcal).toBe(490);
    expect(body.meals).toHaveLength(1);
    expect(body.streak).toMatchObject({ current: 1, loggedToday: true });
    expect(body.week.at(-1)).toMatchObject({ localDate: today, logged: true });
    expect(body.brief.kind).not.toBe('start_day');
  });

  it('looks back at an earlier day, but not ahead or too far back', async () => {
    const yesterday = new Date(`${today}T00:00:00Z`);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const date = yesterday.toISOString().slice(0, 10);
    const past = await app.inject({ url: `/v1/today?date=${date}`, headers: auth });
    expect(past.json()).toMatchObject({
      isToday: false,
      brief: { kind: 'past_day', logged: false },
    });
    expect((await app.inject({ url: '/v1/today?date=2099-01-01', headers: auth })).statusCode).toBe(
      422,
    );
    expect((await app.inject({ url: '/v1/today?date=2020-01-01', headers: auth })).statusCode).toBe(
      422,
    );
    expect((await app.inject({ url: '/v1/today?date=soon', headers: auth })).statusCode).toBe(422);
  });
});
