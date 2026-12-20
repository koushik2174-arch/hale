import { describe, expect, it } from 'vitest';
import { JwtAccessTokens } from './jwt-access-tokens';

const tokens = new JwtAccessTokens({ JWT_SECRET: 'a'.repeat(32) });

describe('JwtAccessTokens', () => {
  it('round-trips the user id', async () => {
    const token = await tokens.issue('user-1');
    expect(await tokens.verify(token)).toBe('user-1');
  });

  it('rejects a token signed with another key', async () => {
    const foreign = await new JwtAccessTokens({ JWT_SECRET: 'b'.repeat(32) }).issue('user-1');
    expect(await tokens.verify(foreign)).toBeNull();
  });

  it('rejects a tampered token', async () => {
    const token = await tokens.issue('user-1');
    const [header, , signature] = token.split('.');
    const forgedBody = Buffer.from(JSON.stringify({ sub: 'user-2' })).toString('base64url');
    expect(await tokens.verify(`${header ?? ''}.${forgedBody}.${signature ?? ''}`)).toBeNull();
  });

  it('rejects garbage', async () => {
    expect(await tokens.verify('not-a-token')).toBeNull();
  });

  it('carries no personal data', async () => {
    const [, body] = (await tokens.issue('user-1')).split('.');
    expect(JSON.parse(Buffer.from(body ?? '', 'base64url').toString())).toEqual({
      sub: 'user-1',
      iss: 'hale-api',
      aud: 'hale-app',
      iat: expect.any(Number),
      exp: expect.any(Number),
    });
  });
});
