import { describe, expect, it } from 'vitest';
import { addDays } from '../../../shared/domain/local-date';
import { streakOn } from './streak';

const today = '2026-12-20'; // a Sunday
const days = (...offsets: number[]) => new Set(offsets.map((o) => addDays(today, -o)));

describe('streakOn', () => {
  it('counts consecutive logged days', () => {
    expect(streakOn(today, days(0, 1, 2))).toEqual({ current: 3, frozen: [], loggedToday: true });
  });

  it('doesn’t break before today’s first meal', () => {
    expect(streakOn(today, days(1, 2))).toMatchObject({ current: 2, loggedToday: false });
  });

  it('covers one missed day a week', () => {
    expect(streakOn(today, days(0, 1, 3, 4))).toEqual({
      current: 4,
      frozen: ['2026-12-18'],
      loggedToday: true,
    });
  });

  it('covers only one missed day per week, and never two in a row', () => {
    expect(streakOn(today, days(0, 2, 4))).toMatchObject({ current: 2, frozen: ['2026-12-19'] });
    expect(streakOn(today, days(0, 3, 4))).toMatchObject({ current: 1, frozen: [] });
  });

  it('starts at zero for someone new', () => {
    expect(streakOn(today, new Set())).toEqual({ current: 0, frozen: [], loggedToday: false });
  });
  it('keeps the streak on a morning after one missed day, before anything is logged', () => {
    // Thu 17 and Fri 18 logged, Sat 19 missed, Sun 20 morning.
    const streak = streakOn('2026-12-20', new Set(['2026-12-17', '2026-12-18']));
    expect(streak).toEqual({ current: 2, frozen: ['2026-12-19'], loggedToday: false });
    // The same data once Sunday is logged: the freeze still covers Saturday.
    expect(
      streakOn('2026-12-20', new Set(['2026-12-17', '2026-12-18', '2026-12-20'])).current,
    ).toBe(3);
  });
});
