import { describe, expect, it } from 'vitest';
import { addDays, localDateIn } from './local-date';

describe('localDateIn', () => {
  it('uses the person’s timezone, not the server’s', () => {
    // 20:00 UTC on 20 Dec is already 21 Dec in India.
    const instant = new Date('2026-12-20T20:00:00Z');
    expect(localDateIn('Asia/Kolkata', instant)).toBe('2026-12-21');
    expect(localDateIn('Europe/London', instant)).toBe('2026-12-20');
  });
});

describe('addDays', () => {
  it('crosses months and years', () => {
    expect(addDays('2026-12-20', 86)).toBe('2027-03-16');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});
