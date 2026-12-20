import { describe, expect, it } from 'vitest';
import { loadConfig } from './env';

const valid = {
  DATABASE_URL: 'postgresql://hale:hale@localhost:5433/hale',
  JWT_SECRET: 'x'.repeat(32),
};

describe('loadConfig', () => {
  it('applies defaults', () => {
    const config = loadConfig(valid);
    expect(config.PORT).toBe(3000);
    expect(config.CORS_ORIGINS).toEqual(['*']);
  });

  it('splits CORS origins', () => {
    const config = loadConfig({ ...valid, CORS_ORIGINS: 'https://a.app, https://b.app' });
    expect(config.CORS_ORIGINS).toEqual(['https://a.app', 'https://b.app']);
  });

  it('refuses a short token secret', () => {
    expect(() => loadConfig({ ...valid, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('treats an empty AI key as no key, and still refuses a malformed one', () => {
    expect(loadConfig({ ...valid, GEMINI_API_KEY: '' }).GEMINI_API_KEY).toBeUndefined();
    expect(() => loadConfig({ ...valid, GEMINI_API_KEY: 'short' })).toThrow(/GEMINI_API_KEY/);
  });

  it('refuses to start without a Postgres URL', () => {
    expect(() => loadConfig({ JWT_SECRET: valid.JWT_SECRET })).toThrow(/DATABASE_URL/);
    expect(() => loadConfig({ DATABASE_URL: 'mysql://x@y/z' })).toThrow(/DATABASE_URL/);
  });
});

describe('loadConfig in production', () => {
  const prod = { ...valid, NODE_ENV: 'production' };

  it('refuses a missing or wildcard CORS origin', () => {
    expect(() => loadConfig(prod)).toThrow(/CORS_ORIGINS/);
    expect(() => loadConfig({ ...prod, CORS_ORIGINS: '*' })).toThrow(/CORS_ORIGINS/);
  });

  it('refuses the example token secret', () => {
    expect(() =>
      loadConfig({
        ...prod,
        CORS_ORIGINS: 'https://hale.app',
        JWT_SECRET: 'dev-only-secret-change-me-0123456789abcdef',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('accepts explicit origins', () => {
    expect(loadConfig({ ...prod, CORS_ORIGINS: 'https://hale.app' }).CORS_ORIGINS).toEqual([
      'https://hale.app',
    ]);
  });
});

describe('TRUST_PROXY', () => {
  it.each([
    [undefined, false],
    ['false', false],
    ['1', 1],
    ['10.0.0.0/8, 127.0.0.1', ['10.0.0.0/8', '127.0.0.1']],
  ])('%s → %o', (input, expected) => {
    expect(loadConfig({ ...valid, TRUST_PROXY: input }).TRUST_PROXY).toEqual(expected);
  });
});
