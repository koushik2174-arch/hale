import { describe, expect, it } from 'vitest';
import { briefFor } from './brief';
import type { DayState, Slot } from './brief';

const day = (overrides: Partial<DayState> & { slots?: Slot[] } = {}): DayState => ({
  isToday: true,
  hour: 13,
  targets: { kcal: 1500, proteinG: 90 },
  eaten: { kcal: 0, proteinG: 0 },
  diet: 'veg',
  ...overrides,
  slotsLogged: new Set(overrides.slots ?? []),
});

describe('briefFor', () => {
  it('invites the first log of the day for the meal at hand', () => {
    expect(briefFor(day({ hour: 8 }))).toEqual({ kind: 'start_day', slot: 'breakfast' });
  });

  it('mentions a main meal once its usual time has passed', () => {
    const state = day({ hour: 16, slots: ['breakfast'], eaten: { kcal: 400, proteinG: 30 } });
    expect(briefFor(state)).toEqual({ kind: 'missing_slot', slot: 'lunch' });
  });

  it('lets a skipped lunch go once dinner is logged', () => {
    const state = day({ hour: 20, slots: ['dinner'], eaten: { kcal: 600, proteinG: 70 } });
    expect(briefFor(state).kind).not.toBe('missing_slot');
  });

  it('suggests protein in the person’s own diet when it falls behind', () => {
    const state = day({
      hour: 18,
      slots: ['breakfast', 'lunch'],
      eaten: { kcal: 900, proteinG: 25 },
    });
    expect(briefFor(state)).toEqual({
      kind: 'protein_gap',
      proteinG: 25,
      targetG: 90,
      suggestion: 'veg',
    });
  });

  it('says how far over, kindly, without a red verdict', () => {
    const state = day({
      hour: 21,
      slots: ['lunch', 'dinner'],
      eaten: { kcal: 1700, proteinG: 80 },
    });
    expect(briefFor(state)).toEqual({ kind: 'over', overKcal: 200 });
  });

  it('marks the day complete after dinner near the target', () => {
    const state = day({
      hour: 21,
      slots: ['breakfast', 'lunch', 'dinner'],
      eaten: { kcal: 1400, proteinG: 88 },
    });
    expect(briefFor(state)).toEqual({ kind: 'day_complete', proteinG: 88, targetG: 90 });
  });

  it('otherwise says what is left', () => {
    const state = day({ hour: 12, slots: ['breakfast'], eaten: { kcal: 400, proteinG: 25 } });
    expect(briefFor(state)).toEqual({ kind: 'on_track', kcalLeft: 1100, proteinLeftG: 65 });
  });

  it('summarises a past day instead of nudging about it', () => {
    expect(
      briefFor(day({ isToday: false, eaten: { kcal: 1320, proteinG: 70 }, slots: ['lunch'] })),
    ).toEqual({
      kind: 'past_day',
      kcal: 1320,
      targetKcal: 1500,
      logged: true,
    });
  });
});
