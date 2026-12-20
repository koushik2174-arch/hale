import type { BiomarkerId, PrintedMarker, ReportReading } from '@hale/contracts';

/** One editable row; `value` stays text while typing so "5." isn't lost. */
export interface DraftRow {
  key: string;
  name: string;
  value: string;
  unit: string;
  labLow: number | null;
  labHigh: number | null;
  markerId: BiomarkerId | null;
}

export interface ReportDraft {
  takenOn: string;
  rows: DraftRow[];
  /** `read`: from a file, so the rows exist; `typed`: a blank template to fill in. */
  origin: 'read' | 'typed';
}

/** The common panel, for typing values when there's no file or no AI. */
const TEMPLATE: readonly { markerId: BiomarkerId; name: string; unit: string }[] = [
  { markerId: 'hba1c', name: 'HbA1c', unit: '%' },
  { markerId: 'fasting_glucose', name: 'Fasting glucose', unit: 'mg/dL' },
  { markerId: 'ldl', name: 'LDL cholesterol', unit: 'mg/dL' },
  { markerId: 'hdl', name: 'HDL cholesterol', unit: 'mg/dL' },
  { markerId: 'triglycerides', name: 'Triglycerides', unit: 'mg/dL' },
  { markerId: 'hemoglobin', name: 'Haemoglobin', unit: 'g/dL' },
  { markerId: 'vitamin_d', name: 'Vitamin D', unit: 'ng/mL' },
  { markerId: 'vitamin_b12', name: 'Vitamin B12', unit: 'pg/mL' },
];

export function typedDraft(today: string): ReportDraft {
  return {
    takenOn: today,
    origin: 'typed',
    rows: TEMPLATE.map((t) => ({ ...t, key: t.markerId, value: '', labLow: null, labHigh: null })),
  };
}

export function readDraft(reading: ReportReading, today: string): ReportDraft {
  return {
    takenOn: reading.takenOn ?? today,
    origin: 'read',
    rows: reading.markers.map((m, i) => ({
      key: `${String(i)}-${m.name}`,
      name: m.name,
      value: String(m.value),
      unit: m.unit,
      labLow: m.labLow,
      labHigh: m.labHigh,
      markerId: m.markerId,
    })),
  };
}

export function setValue(draft: ReportDraft, key: string, value: string): ReportDraft {
  // Digits and one decimal point; a comma decimal ("5,6") is read as a point.
  const clean = value
    .replace(',', '.')
    .replace(/[^\d.]/g, '')
    .replace(/(\..*)\./g, '$1');
  return { ...draft, rows: draft.rows.map((r) => (r.key === key ? { ...r, value: clean } : r)) };
}

export function removeRow(draft: ReportDraft, key: string): ReportDraft {
  return { ...draft, rows: draft.rows.filter((r) => r.key !== key) };
}

export type DraftProblem = 'nothing' | 'bad_date';

/** What gets saved: rows with a usable number, or why nothing can be saved yet. */
export function toSave(
  draft: ReportDraft,
): { ok: true; takenOn: string; markers: PrintedMarker[] } | { ok: false; problem: DraftProblem } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.takenOn) || Number.isNaN(Date.parse(draft.takenOn))) {
    return { ok: false, problem: 'bad_date' };
  }
  const markers = draft.rows.flatMap((r) => {
    const value = Number(r.value);
    return r.value.trim() === '' || !Number.isFinite(value)
      ? []
      : [{ name: r.name, value, unit: r.unit, labLow: r.labLow, labHigh: r.labHigh }];
  });
  return markers.length === 0
    ? { ok: false, problem: 'nothing' }
    : { ok: true, takenOn: draft.takenOn, markers };
}
