import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/shared/infrastructure/database/prisma.service';
import { createTestApp } from './create-test-app';

const riya = {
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

describe('plan', () => {
  let app: NestFastifyApplication;
  let auth: { authorization: string };
  let userId: string;

  beforeAll(async () => {
    app = await createTestApp();
    const identified = await app.inject({
      method: 'POST',
      url: '/v1/auth/identify',
      payload: { phone: '9845055555' },
    });
    const body = identified.json<{ accessToken: string; user: { id: string } }>();
    auth = { authorization: `Bearer ${body.accessToken}` };
    userId = body.user.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('previews targets without saving or finishing onboarding', async () => {
    const preview = await app.inject({
      method: 'POST',
      url: '/v1/plan/preview',
      headers: auth,
      payload: riya,
    });
    expect(preview.statusCode).toBe(200);
    expect(preview.json()).toMatchObject({ kcal: 1400, explanation: { weeklyChangeKg: -0.49 } });
    const versions = await app.get(PrismaService).goalTarget.count({ where: { userId } });
    expect(versions).toBe(0);
    const me = await app.inject({ url: '/v1/me', headers: auth });
    expect(me.json()).toMatchObject({ onboarded: false });
  });

  it('has no plan before onboarding', async () => {
    const response = await app.inject({ url: '/v1/plan', headers: auth });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('computes, stores and explains the plan, and marks onboarding done', async () => {
    const saved = await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: riya,
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toMatchObject({
      profile: riya,
      targets: { kcal: 1400, proteinG: 100, explanation: { maintenanceKcal: 1939 } },
    });

    const fetched = await app.inject({ url: '/v1/plan', headers: auth });
    expect(fetched.json()).toEqual(saved.json());

    const me = await app.inject({ url: '/v1/me', headers: auth });
    expect(me.json()).toMatchObject({ name: 'Riya', onboarded: true });
  });

  it('replaces same-day edits instead of stacking versions', async () => {
    await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: { ...riya, pace: 'gentle' },
    });
    const versions = await app.get(PrismaService).goalTarget.count({ where: { userId } });
    expect(versions).toBe(1);
    const current = await app.inject({ url: '/v1/plan', headers: auth });
    expect(current.json()).toMatchObject({ profile: { pace: 'gentle' } });
  });

  it('turns unsafe answers into field messages', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: { ...riya, targetWeightKg: 45 },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({
      fields: { targetWeightKg: 'That target is below a healthy weight for your height' },
    });
  });

  it.each([
    ['a possible 17-year-old', { birthYear: new Date().getFullYear() - 18 }, 'birthYear'],
    ['weight loss without a pace', { pace: undefined }, 'pace'],
  ])('refuses %s', async (_case, override, field) => {
    const response = await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: { ...riya, ...override },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json<{ fields: Record<string, string> }>().fields).toHaveProperty(field);
  });

  it('applies the higher safety floor for men', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: {
        ...riya,
        sex: 'male',
        heightCm: 160,
        weightKg: 58,
        targetWeightKg: 55,
        pace: 'brisk',
        activity: 'sedentary',
      },
    });
    expect(response.json()).toMatchObject({
      targets: { kcal: 1500, explanation: { flooredForSafety: true } },
    });
  });

  it('needs a session', async () => {
    const response = await app.inject({ method: 'PUT', url: '/v1/plan', payload: riya });
    expect(response.statusCode).toBe(401);
  });
});
