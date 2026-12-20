import { describe, expect, it } from 'vitest';
import { hourIn } from './local-time';

describe('hourIn', () => {
  it('reads the hour on the person’s clock, not the server’s', () => {
    const instant = new Date('2026-12-20T20:00:00Z');
    expect(hourIn(instant, 'Asia/Kolkata')).toBe(1);
    expect(hourIn(instant, 'UTC')).toBe(20);
    expect(hourIn(new Date('2026-12-20T18:29:00Z'), 'Asia/Kolkata')).toBe(23);
  });
});
