import { describe, expect, it } from 'vitest';
import { planNudges } from './plan-nudges';

const at = (h: number, m = 0) => new Date(2026, 11, 20, h, m);
const summary = (now: Date, logged: string[]) =>
  planNudges(now, new Set(logged as never[])).map((n) => `${String(n.at.getDate())} ${n.slot}`);

describe('planNudges', () => {
  it('plans today’s lunch and dinner on an empty morning, then tomorrow’s', () => {
    expect(summary(at(9), [])).toEqual(['20 lunch', '20 dinner', '21 lunch', '21 dinner']);
  });

  it('skips meals already logged and times already past', () => {
    expect(summary(at(9), ['lunch'])).toEqual(['20 dinner', '21 lunch', '21 dinner']);
    expect(summary(at(15), [])).toEqual(['20 dinner', '21 lunch', '21 dinner']);
    expect(summary(at(22), ['lunch', 'dinner'])).toEqual(['21 lunch', '21 dinner']);
  });

  it('never plans more than two for a day', () => {
    const days = planNudges(at(0, 5), new Set()).map((n) => n.at.getDate());
    expect(days.filter((d) => d === 20)).toHaveLength(2);
    expect(days.filter((d) => d === 21)).toHaveLength(2);
  });
});
