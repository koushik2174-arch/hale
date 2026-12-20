import { randomUUID } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JwtAccessTokens } from '../src/modules/identity/infrastructure/jwt-access-tokens';
import { createTestApp } from './create-test-app';

describe('identity', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const identify = (phone: string) =>
    app.inject({ method: 'POST', url: '/v1/auth/identify', payload: { phone } });

  it('creates a person for a new number, then recognises it', async () => {
    const first = await identify('98450 11111');
    expect(first.statusCode).toBe(200);
    const firstBody = first.json<{ isNew: boolean; accessToken: string; user: { id: string } }>();
    expect(firstBody).toMatchObject({ isNew: true, user: { name: null, onboarded: false } });

    const again = await identify('+91 98450-11111');
    expect(again.json()).toMatchObject({ isNew: false, user: { id: firstBody.user.id } });
  });

  it('creates exactly one person when the same new number arrives twice at once', async () => {
    const [a, b] = await Promise.all([identify('9845044444'), identify('9845044444')]);
    expect([a.statusCode, b.statusCode]).toEqual([200, 200]);
    const bodies = [a, b].map((r) => r.json<{ isNew: boolean; user: { id: string } }>());
    expect(bodies[0]?.user.id).toBe(bodies[1]?.user.id);
    expect(bodies.filter((body) => body.isNew)).toHaveLength(1);
  });

  it('asks a token holder whose account is gone to sign in again', async () => {
    const tokens = new JwtAccessTokens({ JWT_SECRET: process.env.JWT_SECRET ?? '' });
    const orphan = await tokens.issue(randomUUID());
    const response = await app.inject({
      url: '/v1/me',
      headers: { authorization: `Bearer ${orphan}` },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('explains an invalid number per field', async () => {
    const response = await identify('12345');
    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { phone: 'Enter a 10-digit Indian mobile number' },
    });
  });

  it('serves /me only with a valid token', async () => {
    const { accessToken } = (await identify('9845022222')).json<{ accessToken: string }>();

    const anonymous = await app.inject({ url: '/v1/me' });
    expect(anonymous.statusCode).toBe(401);
    expect(anonymous.json()).toMatchObject({ code: 'UNAUTHENTICATED' });

    const forged = await app.inject({ url: '/v1/me', headers: { authorization: 'Bearer abc' } });
    expect(forged.statusCode).toBe(401);

    const signedIn = await app.inject({
      url: '/v1/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(signedIn.statusCode).toBe(200);
    expect(signedIn.json()).toMatchObject({ name: null, onboarded: false });
  });

  it('rate-limits identify to 10 a minute per address', async () => {
    const isolated = await createTestApp();
    try {
      const statuses: number[] = [];
      for (let attempt = 0; attempt < 11; attempt++) {
        const response = await isolated.inject({
          method: 'POST',
          url: '/v1/auth/identify',
          payload: { phone: '9845033333' },
        });
        statuses.push(response.statusCode);
      }
      expect(statuses.slice(0, 10).every((status) => status === 200)).toBe(true);
      expect(statuses[10]).toBe(429);
    } finally {
      await isolated.close();
    }
  });
});
