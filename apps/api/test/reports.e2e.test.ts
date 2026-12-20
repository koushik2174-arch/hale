import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from './create-test-app';

const plan = {
  name: 'Riya',
  goal: 'eat_better',
  why: 'Bring my LDL down',
  sex: 'female',
  birthYear: 1990,
  heightCm: 160,
  weightKg: 64,
  activity: 'light',
  diet: 'veg',
  timezone: 'Asia/Kolkata',
};

const row = (name: string, value: number, unit: string) => ({
  name,
  value,
  unit,
  labLow: null,
  labHigh: null,
});

describe('reports', () => {
  let app: NestFastifyApplication;
  let auth: { authorization: string };

  beforeAll(async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'POST',
      url: '/v1/auth/identify',
      payload: { phone: '9845077901' },
    });
    auth = { authorization: `Bearer ${response.json<{ accessToken: string }>().accessToken}` };
    const saved = await app.inject({
      method: 'PUT',
      url: '/v1/plan',
      headers: auth,
      payload: plan,
    });
    expect(saved.statusCode).toBe(200);
  });

  afterAll(async () => {
    await app.close();
  });

  const save = (takenOn: string, markers: unknown[]) =>
    app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: auth,
      payload: { takenOn, markers },
    });

  it('says reading is off without an AI key, and refuses non-base64', async () => {
    const off = await app.inject({
      method: 'POST',
      url: '/v1/reports/read',
      headers: auth,
      payload: { fileBase64: 'JVBERi0xLjQK', mimeType: 'application/pdf' },
    });
    expect(off.statusCode).toBe(503);
    expect(off.json()).toMatchObject({ code: 'AI_OFF' });
    const junk = await app.inject({
      method: 'POST',
      url: '/v1/reports/read',
      headers: auth,
      payload: { fileBase64: 'not base64!', mimeType: 'application/pdf' },
    });
    expect(junk.statusCode).toBe(422);
  });

  it('reads typed values, converts units and shows the trend', async () => {
    expect((await save('2026-06-02', [row('LDL Cholesterol', 4.4, 'mmol/L')])).statusCode).toBe(
      201,
    );
    const response = await save('2026-12-02', [
      row('LDL Cholesterol', 152, 'mg/dL'),
      row('HbA1c', 5.4, '%'),
      row('VLDL', 30, 'mg/dL'),
    ]);
    expect(response.statusCode).toBe(201);
    const report = response.json<{ id: string; results: unknown[]; suggestedFocus: unknown[] }>();
    expect(report.results).toEqual([
      expect.objectContaining({
        markerId: 'ldl',
        status: 'high',
        previous: { value: 170.15, takenOn: '2026-06-02' },
      }),
      expect.objectContaining({ markerId: 'hba1c', status: 'in_range' }),
      expect.objectContaining({ markerId: null, status: 'unknown' }),
    ]);
    expect(report.suggestedFocus).toEqual([
      { id: 'fat_cap', marker: 'ldl' },
      { id: 'fiber_floor', marker: 'ldl' },
    ]);

    const list = await app.inject({ url: '/v1/reports', headers: auth });
    expect(list.json()).toEqual([
      expect.objectContaining({ takenOn: '2026-12-02', needsLook: 1, inRange: 1 }),
      expect.objectContaining({ takenOn: '2026-06-02', needsLook: 1, inRange: 0 }),
    ]);
  });

  it('keeps accepted focus areas, once each', async () => {
    const put = await app.inject({
      method: 'PUT',
      url: '/v1/focus',
      headers: auth,
      payload: {
        areas: [
          { id: 'fat_cap', marker: 'ldl' },
          { id: 'fiber_floor', marker: 'ldl' },
        ],
      },
    });
    expect(put.statusCode).toBe(200);
    expect(put.json()).toEqual([
      expect.objectContaining({ id: 'fat_cap', marker: 'ldl' }),
      expect.objectContaining({ id: 'fiber_floor', marker: 'ldl' }),
    ]);
    const cleared = await app.inject({
      method: 'PUT',
      url: '/v1/focus',
      headers: auth,
      payload: { areas: [] },
    });
    expect(cleared.json()).toEqual([]);
  });

  it('refuses empty reports, odd dates and other people’s reports', async () => {
    expect((await save('2026-12-02', [])).statusCode).toBe(422);
    expect((await save('2027-06-01', [row('LDL', 120, 'mg/dL')])).statusCode).toBe(422);
    const mine = (await save('2026-12-03', [row('LDL', 120, 'mg/dL')])).json<{ id: string }>();
    const other = await app.inject({
      method: 'POST',
      url: '/v1/auth/identify',
      payload: { phone: '9845077902' },
    });
    const stranger = {
      authorization: `Bearer ${other.json<{ accessToken: string }>().accessToken}`,
    };
    expect(
      (await app.inject({ url: `/v1/reports/${mine.id}`, headers: stranger })).statusCode,
    ).toBe(404);
    expect(
      (await app.inject({ method: 'DELETE', url: `/v1/reports/${mine.id}`, headers: stranger }))
        .statusCode,
    ).toBe(404);
    expect((await app.inject({ url: '/v1/reports/not-a-uuid', headers: auth })).statusCode).toBe(
      404,
    );
    expect(
      (await app.inject({ method: 'DELETE', url: `/v1/reports/${mine.id}`, headers: auth }))
        .statusCode,
    ).toBe(204);
  });
});
