import { describe, expect, it } from 'vitest';
import { readDraft, removeRow, setValue, toSave, typedDraft } from './draft';

describe('report draft', () => {
  it('saves only the typed values', () => {
    let draft = typedDraft('2026-12-20');
    draft = setValue(draft, 'ldl', '162');
    draft = setValue(draft, 'hba1c', '5,9');
    expect(toSave(draft)).toEqual({
      ok: true,
      takenOn: '2026-12-20',
      markers: [
        { name: 'HbA1c', value: 5.9, unit: '%', labLow: null, labHigh: null },
        { name: 'LDL cholesterol', value: 162, unit: 'mg/dL', labLow: null, labHigh: null },
      ],
    });
  });

  it('keeps typing sane: one decimal point, no letters', () => {
    const draft = setValue(typedDraft('2026-12-20'), 'ldl', '1a2.3.4');
    expect(draft.rows.find((r) => r.key === 'ldl')?.value).toBe('12.34');
  });

  it('says why it can’t save', () => {
    expect(toSave(typedDraft('2026-12-20'))).toEqual({ ok: false, problem: 'nothing' });
    expect(toSave({ ...setValue(typedDraft('x'), 'ldl', '120') })).toEqual({
      ok: false,
      problem: 'bad_date',
    });
  });

  it('starts from what was read, and lets rows go', () => {
    const draft = readDraft(
      {
        takenOn: null,
        problem: null,
        markers: [
          { name: 'LDL', value: 140, unit: 'mg/dL', labLow: 0, labHigh: 100, markerId: 'ldl' },
        ],
      },
      '2026-12-20',
    );
    expect(draft.takenOn).toBe('2026-12-20');
    expect(toSave(removeRow(draft, draft.rows[0]?.key ?? ''))).toEqual({
      ok: false,
      problem: 'nothing',
    });
  });
});
