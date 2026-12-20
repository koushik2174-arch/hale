import { describe, expect, it } from 'vitest';
import type { Clock } from '../../../shared/application/clock';
import { RuleViolationError } from '../../../shared/domain/domain-error';
import { GetToday } from './get-today';
import type { FocusSource, MealHistory, PlanSource } from './ports';

const plans: PlanSource = {
  planOf: () =>
    Promise.resolve({
      name: 'Riya',
      timezone: 'Asia/Kolkata',
      diet: 'veg',
      targets: { kcal: 1400, proteinG: 100, carbsG: 150, fatG: 45, fiberG: 25 },
    }),
};

function setup(iso: string) {
  const asked: string[] = [];
  const history: MealHistory = {
    forDay: (_user, localDate) => {
      asked.push(localDate);
      return Promise.resolve([]);
    },
    totalsByDay: () =>
      Promise.resolve([{ localDate: '2026-12-20', kcal: 500, proteinG: 30, meals: 1 }]),
  };
  const clock: Clock = { now: () => new Date(iso) };
  const focus: FocusSource = {
    focusFor: () =>
      Promise.resolve([
        { id: 'fiber_floor', marker: 'ldl', kind: 'floor', grams: 30, nutrient: 'fiberG' },
      ]),
  };
  return { asked, getToday: new GetToday(plans, history, focus, clock) };
}

describe('GetToday', () => {
  it('uses the person’s date and hour when UTC is still on the day before', async () => {
    // 20:00 UTC on the 20th is 01:30 on the 21st in India.
    const { asked, getToday } = setup('2026-12-20T20:00:00Z');
    const view = await getToday.execute('u1', null);
    expect(view.localDate).toBe('2026-12-21');
    expect(view.hour).toBe(1);
    expect(asked).toEqual(['2026-12-21']);
    expect(view.week.at(-1)).toEqual({ localDate: '2026-12-21', kcal: 0, logged: false });
    expect(view.week.at(-2)).toMatchObject({ localDate: '2026-12-20', logged: true });
    // Yesterday logged, today not yet: the streak holds.
    expect(view.streak.current).toBe(1);
    expect(view.focus).toEqual([
      { id: 'fiber_floor', marker: 'ldl', kind: 'floor', grams: 30, eatenG: 0 },
    ]);
  });

  it('refuses days in the future or past the 30-day window', async () => {
    const { getToday } = setup('2026-12-20T06:00:00Z');
    await expect(getToday.execute('u1', '2026-12-21')).rejects.toBeInstanceOf(RuleViolationError);
    await expect(getToday.execute('u1', '2026-11-19')).rejects.toBeInstanceOf(RuleViolationError);
    await expect(getToday.execute('u1', '2026-11-20')).resolves.toMatchObject({ isToday: false });
  });
});
