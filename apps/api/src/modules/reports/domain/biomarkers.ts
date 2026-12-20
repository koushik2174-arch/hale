/**
 * The markers Hale reads, with the ranges and units it trusts. The AI only reads names and
 * numbers off the page; status, meaning and focus areas come from here.
 * Ranges are common adult reference ranges (Indian lab panels); a lab's own range is shown
 * alongside but never overrides these, so two labs read the same way.
 */
export const BIOMARKER_IDS = [
  'hba1c',
  'fasting_glucose',
  'total_cholesterol',
  'ldl',
  'hdl',
  'triglycerides',
  'hemoglobin',
  'ferritin',
  'vitamin_d',
  'vitamin_b12',
  'tsh',
  'creatinine',
  'uric_acid',
  'alt',
] as const;
export type BiomarkerId = (typeof BIOMARKER_IDS)[number];

export type Sex = 'female' | 'male';

interface Range {
  low: number | null;
  high: number | null;
}

/** Food levers a result can turn on: each is trackable with nutrients meals already carry. */
export const FOCUS_IDS = ['fat_cap', 'carb_cap', 'fiber_floor'] as const;
export type FocusId = (typeof FOCUS_IDS)[number];

export interface Biomarker {
  id: BiomarkerId;
  name: string;
  /** Lower-case names labs print, matched exactly after normalising spaces and punctuation. */
  aliases: readonly string[];
  unit: string;
  /** Other units labs use: a multiplier into `unit`, or a formula when it isn't linear. */
  convert?: Readonly<Record<string, number | ((value: number) => number)>>;
  range: Range | Readonly<Record<Sex, Range>>;
  /** Values past these are flagged to see a doctor soon. */
  critical?: Range;
  /** Focus areas worth offering when the value is out of range in that direction. */
  focus?: { high?: readonly FocusId[]; low?: readonly FocusId[] };
}

export const BIOMARKERS: Readonly<Record<BiomarkerId, Biomarker>> = {
  hba1c: {
    id: 'hba1c',
    name: 'HbA1c',
    aliases: [
      'hba1c',
      'glycated haemoglobin',
      'glycated hemoglobin',
      'glycosylated hemoglobin',
      'a1c',
    ],
    unit: '%',
    // IFCC units: % = mmol/mol ÷ 10.929 + 2.15.
    convert: { 'mmol/mol': (v) => v / 10.929 + 2.15 },
    range: { low: null, high: 5.6 },
    critical: { low: null, high: 10 },
    focus: { high: ['carb_cap', 'fiber_floor'] },
  },
  fasting_glucose: {
    id: 'fasting_glucose',
    name: 'Fasting glucose',
    aliases: [
      'fasting glucose',
      'fasting blood sugar',
      'fasting blood glucose',
      'glucose fasting f',
      'fbs',
      'glucose fasting',
      'fasting plasma glucose',
      'fpg',
    ],
    unit: 'mg/dL',
    convert: { 'mmol/l': 18.016 },
    range: { low: 70, high: 99 },
    critical: { low: 54, high: 250 },
    focus: { high: ['carb_cap', 'fiber_floor'] },
  },
  total_cholesterol: {
    id: 'total_cholesterol',
    name: 'Total cholesterol',
    aliases: ['total cholesterol', 'cholesterol total', 'cholesterol', 'serum cholesterol'],
    unit: 'mg/dL',
    convert: { 'mmol/l': 38.67 },
    range: { low: null, high: 199 },
    focus: { high: ['fat_cap', 'fiber_floor'] },
  },
  ldl: {
    id: 'ldl',
    name: 'LDL cholesterol',
    aliases: [
      'ldl',
      'ldl cholesterol',
      'ldl cholesterol direct',
      'ldl cholesterol calculated',
      'ldl c',
      'cholesterol ldl',
    ],
    unit: 'mg/dL',
    convert: { 'mmol/l': 38.67 },
    range: { low: null, high: 129 },
    critical: { low: null, high: 190 },
    focus: { high: ['fat_cap', 'fiber_floor'] },
  },
  hdl: {
    id: 'hdl',
    name: 'HDL cholesterol',
    aliases: ['hdl', 'hdl cholesterol', 'hdl c', 'cholesterol hdl', 'hdl cholesterol direct'],
    unit: 'mg/dL',
    convert: { 'mmol/l': 38.67 },
    range: { female: { low: 50, high: null }, male: { low: 40, high: null } },
    focus: { low: ['fiber_floor'] },
  },
  triglycerides: {
    id: 'triglycerides',
    name: 'Triglycerides',
    aliases: ['triglycerides', 'triglyceride', 'tg', 'serum triglycerides'],
    unit: 'mg/dL',
    convert: { 'mmol/l': 88.57 },
    range: { low: null, high: 149 },
    critical: { low: null, high: 500 },
    focus: { high: ['carb_cap'] },
  },
  hemoglobin: {
    id: 'hemoglobin',
    name: 'Haemoglobin',
    aliases: ['hemoglobin', 'haemoglobin', 'hb', 'hgb'],
    unit: 'g/dL',
    // Indian labs often print haemoglobin as g% or gm%: grams per 100 mL, the same as g/dL.
    convert: { 'g/l': 0.1, 'g%': 1 },
    range: { female: { low: 12, high: 15.5 }, male: { low: 13, high: 17 } },
    critical: { low: 8, high: null },
  },
  ferritin: {
    id: 'ferritin',
    name: 'Ferritin',
    aliases: ['ferritin', 'serum ferritin'],
    unit: 'ng/mL',
    convert: { 'ug/l': 1, 'µg/l': 1 },
    range: { female: { low: 15, high: 150 }, male: { low: 30, high: 400 } },
  },
  vitamin_d: {
    id: 'vitamin_d',
    name: 'Vitamin D',
    aliases: [
      'vitamin d',
      '25 oh vitamin d',
      '25 hydroxy vitamin d',
      'vitamin d total',
      'vit d',
      'vitamin d3',
    ],
    unit: 'ng/mL',
    convert: { 'nmol/l': 0.4006 },
    range: { low: 30, high: 100 },
    critical: { low: 10, high: null },
  },
  vitamin_b12: {
    id: 'vitamin_b12',
    name: 'Vitamin B12',
    aliases: ['vitamin b12', 'b12', 'vit b12', 'cyanocobalamin', 'serum b12'],
    unit: 'pg/mL',
    convert: { 'pmol/l': 1.355 },
    range: { low: 200, high: 900 },
  },
  tsh: {
    id: 'tsh',
    name: 'TSH',
    aliases: ['tsh', 'thyroid stimulating hormone', 'tsh ultrasensitive', 'tsh 3rd generation'],
    unit: 'µIU/mL',
    convert: { 'miu/l': 1, 'uiu/ml': 1 },
    range: { low: 0.4, high: 4.5 },
    critical: { low: 0.1, high: 10 },
  },
  creatinine: {
    id: 'creatinine',
    name: 'Creatinine',
    aliases: ['creatinine', 'serum creatinine', 's creatinine'],
    unit: 'mg/dL',
    convert: { 'umol/l': 0.01131, 'µmol/l': 0.01131 },
    range: { female: { low: 0.6, high: 1.1 }, male: { low: 0.7, high: 1.3 } },
    critical: { low: null, high: 2 },
  },
  uric_acid: {
    id: 'uric_acid',
    name: 'Uric acid',
    aliases: ['uric acid', 'serum uric acid'],
    unit: 'mg/dL',
    convert: { 'umol/l': 0.0168, 'µmol/l': 0.0168 },
    range: { female: { low: 2.4, high: 6 }, male: { low: 3.4, high: 7 } },
  },
  alt: {
    id: 'alt',
    name: 'ALT (SGPT)',
    aliases: [
      'alt',
      'sgpt',
      'alt sgpt',
      'sgpt alt',
      'alanine aminotransferase',
      'alanine transaminase',
    ],
    unit: 'U/L',
    convert: { 'iu/l': 1 },
    range: { female: { low: null, high: 35 }, male: { low: null, high: 45 } },
    critical: { low: null, high: 200 },
  },
};

const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/[(),.:\-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const BY_ALIAS = new Map<string, BiomarkerId>(
  Object.values(BIOMARKERS).flatMap((marker) =>
    marker.aliases.map((alias) => [normalise(alias), marker.id] as const),
  ),
);

/** Exact alias match only: "LDL/HDL ratio" must not read as LDL. */
export function findBiomarker(printedName: string): BiomarkerId | null {
  return BY_ALIAS.get(normalise(printedName)) ?? null;
}

/** Spelling only: Greek mu becomes the micro sign, "gm" becomes "g", spaces go. */
const unitKey = (unit: string) =>
  unit
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/\u03bc/g, '\u00b5')
    .replace(/^gm(?=\/|%)/, 'g');

/**
 * The value in the marker's own unit, or null when it can't be judged honestly. A blank unit
 * is never assumed: glucose 5.4 means mmol/L, and reading it as mg/dL would raise a false alarm.
 */
export function toCanonical(id: BiomarkerId, value: number, unit: string): number | null {
  const marker = BIOMARKERS[id];
  const key = unitKey(unit);
  if (key === '') return null;
  if (key === unitKey(marker.unit)) return value;
  const convert = marker.convert?.[key];
  if (convert === undefined) return null;
  const converted = typeof convert === 'number' ? value * convert : convert(value);
  return Math.round(converted * 100) / 100;
}

export function rangeFor(id: BiomarkerId, sex: Sex): Range {
  const range = BIOMARKERS[id].range;
  return 'low' in range ? range : range[sex];
}
