import type { MealDraft, MealItem } from '@hale/contracts';
import { describe, expect, it } from 'vitest';
import { capture, closed, isLargeMeal, itemsToLog, retryPlan } from './capture';
import type { CaptureState } from './capture';

const roti: MealItem = {
  name: 'Roti',
  catalogId: 'roti',
  quantity: 2,
  unit: 'piece',
  perUnit: { kcal: 100, proteinG: 3, carbsG: 18, fatG: 2, fiberG: 2 },
  confidence: 'medium',
  edited: false,
};

const draft: MealDraft = {
  items: [roti],
  transcript: null,
  question: {
    text: 'Ghee on the roti?',
    options: [
      { label: 'None', addKcal: 0 },
      { label: '1 tsp', addKcal: 45 },
    ],
  },
  problem: null,
  unmatched: [],
};

const analyzing = capture(closed, { type: 'analyze', source: 'photo' });

describe('capture', () => {
  it('opens a draft for editing once analysed', () => {
    const state = capture(analyzing, {
      type: 'drafted',
      source: 'photo',
      draft,
      slot: 'lunch',
      localDate: '2026-12-20',
    });
    expect(state).toMatchObject({ step: 'editing', slot: 'lunch', answer: null });
  });

  it('shows the problem when nothing edible was found', () => {
    const state = capture(analyzing, {
      type: 'drafted',
      source: 'photo',
      draft: { ...draft, items: [], problem: 'not_food' },
      slot: 'lunch',
      localDate: '2026-12-20',
    });
    expect(state).toEqual({
      step: 'problem',
      source: 'photo',
      problem: 'not_food',
      transcript: null,
    });
  });

  it('ignores a late result after the sheet was closed', () => {
    const state = capture(closed, {
      type: 'drafted',
      source: 'photo',
      draft,
      slot: 'lunch',
      localDate: '2026-12-20',
    });
    expect(state).toBe(closed);
  });

  it('adds the answered question to what gets logged, and un-answers on a second tap', () => {
    let state: CaptureState = capture(analyzing, {
      type: 'drafted',
      source: 'photo',
      draft,
      slot: 'lunch',
      localDate: '2026-12-20',
    });
    state = capture(state, { type: 'answer', option: 1 });
    if (state.step !== 'editing') throw new Error('expected editing');
    expect(itemsToLog(state).map((i) => i.name)).toEqual(['Roti', 'Ghee on the roti: 1 tsp']);
    state = capture(state, { type: 'answer', option: 1 });
    if (state.step !== 'editing') throw new Error('expected editing');
    expect(itemsToLog(state)).toHaveLength(1);
  });

  it('reports a failure against the source that was being analysed', () => {
    expect(capture(analyzing, { type: 'failed', failure: 'ai_off' })).toEqual({
      step: 'failed',
      source: 'photo',
      failure: 'ai_off',
    });
  });

  it('adds estimates without losing portion edits', () => {
    let state: CaptureState = capture(analyzing, {
      type: 'drafted',
      source: 'text',
      draft: { ...draft, unmatched: ['quinoa'] },
      slot: 'lunch',
      localDate: '2026-12-20',
    });
    state = capture(state, { type: 'step', index: 0, direction: 1 });
    const quinoa: MealItem = { ...roti, name: 'Quinoa', catalogId: null };
    state = capture(state, {
      type: 'estimated',
      draft: { ...draft, items: [quinoa], unmatched: [] },
    });
    if (state.step !== 'editing') throw new Error('expected editing');
    expect(state.items.map((i) => [i.name, i.quantity])).toEqual([
      ['Roti', 3],
      ['Quinoa', 2],
    ]);
    expect(state.unmatched).toEqual([]);
  });

  it('won’t restart analysis over a draft being edited', () => {
    const editing = capture(analyzing, {
      type: 'drafted',
      source: 'photo',
      draft,
      slot: 'lunch',
      localDate: '2026-12-20',
    });
    expect(capture(editing, { type: 'analyze', source: 'voice' })).toBe(editing);
  });

  it('retries only what failed, never an earlier meal', () => {
    const voiceFailed: CaptureState = { step: 'failed', source: 'voice', failure: 'other' };
    expect(retryPlan(voiceFailed, false)).toBe('listen');
    expect(retryPlan({ step: 'failed', source: 'photo', failure: 'other' }, false)).toBe('none');
    expect(retryPlan({ step: 'failed', source: 'text', failure: 'offline' }, true)).toBe('rerun');
    expect(retryPlan({ step: 'failed', source: 'photo', failure: 'ai_off' }, true)).toBe('none');
  });
});

describe('isLargeMeal', () => {
  it('asks for a second look only above 2,500 kcal', () => {
    expect(isLargeMeal(2500)).toBe(false);
    expect(isLargeMeal(2501)).toBe(true);
  });
});
