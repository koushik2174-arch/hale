import type { BiomarkerId, FocusId } from '@hale/contracts';

type Direction = 'high' | 'low';

/** What a result means and what Hale will do, per marker and direction. Plain words, no alarm. */
const MEANING: Readonly<
  Record<BiomarkerId, Partial<Record<Direction, { means: string; plan: string }>>>
> = {
  hba1c: {
    high: {
      means: 'Your average blood sugar over three months is above the healthy line.',
      plan: 'Fewer refined carbs and more fibre at each meal help most.',
    },
  },
  fasting_glucose: {
    high: {
      means: 'Sugar in your blood after an overnight fast is higher than ideal.',
      plan: 'Pair carbs with protein and fibre, and keep sweets small.',
    },
    low: {
      means: 'Fasting sugar is lower than usual.',
      plan: 'Don’t skip breakfast. Mention this to your doctor.',
    },
  },
  total_cholesterol: {
    high: {
      means: 'Total cholesterol is above the healthy line.',
      plan: 'Less fried food and ghee, more dal, oats and vegetables.',
    },
  },
  ldl: {
    high: {
      means: 'LDL is the cholesterol that builds up in arteries. Yours is above the line.',
      plan: 'A daily fat budget and more fibre bring LDL down over months.',
    },
  },
  hdl: {
    low: {
      means: 'HDL clears cholesterol away. Yours is lower than ideal.',
      plan: 'More fibre, nuts in small handfuls, and daily movement raise it.',
    },
  },
  triglycerides: {
    high: {
      means: 'Fat in your blood is above the line, often from sugar and refined carbs.',
      plan: 'A daily carb budget, fewer sweet drinks, and less late-night eating help.',
    },
  },
  hemoglobin: {
    low: {
      means: 'Haemoglobin carries oxygen. Low levels can leave you tired.',
      plan: 'Iron-rich foods like dal, greens, chana and jaggery, with lemon for absorption.',
    },
    high: {
      means: 'Haemoglobin is higher than usual.',
      plan: 'Drink enough water. Ask your doctor about it.',
    },
  },
  ferritin: {
    low: {
      means: 'Your iron stores are low.',
      plan: 'Add iron-rich foods and vitamin C. Ask your doctor about a supplement.',
    },
    high: {
      means: 'Iron stores are higher than usual.',
      plan: 'Worth asking your doctor about at your next visit.',
    },
  },
  vitamin_d: {
    low: {
      means: 'Vitamin D is low, which is very common in India.',
      plan: '15 minutes of midday sun, and ask your doctor about a supplement.',
    },
    high: {
      means: 'Vitamin D is above the usual range.',
      plan: 'If you take a supplement, check the dose with your doctor.',
    },
  },
  vitamin_b12: {
    low: {
      means: 'B12 is low. It’s common with vegetarian food and can cause tiredness.',
      plan: 'Curd, milk, paneer and eggs help. Ask your doctor about a supplement.',
    },
    high: {
      means: 'B12 is above the usual range.',
      plan: 'Usually from supplements. Mention it to your doctor.',
    },
  },
  tsh: {
    high: {
      means: 'TSH is high, which can mean a slow thyroid.',
      plan: 'This needs your doctor; food alone won’t change it.',
    },
    low: {
      means: 'TSH is low, which can mean an active thyroid.',
      plan: 'This needs your doctor; food alone won’t change it.',
    },
  },
  creatinine: {
    high: {
      means: 'Creatinine shows how well kidneys filter. Yours is above the line.',
      plan: 'Drink enough water and show this to your doctor.',
    },
    low: {
      means: 'Creatinine is lower than usual, often from low muscle mass.',
      plan: 'Enough protein and strength work help.',
    },
  },
  uric_acid: {
    high: {
      means: 'Uric acid is high, which can lead to joint pain.',
      plan: 'More water, fewer sweet drinks, and less red meat and alcohol.',
    },
    low: { means: 'Uric acid is lower than usual.', plan: 'Usually nothing to act on.' },
  },
  alt: {
    high: {
      means: 'ALT is a liver enzyme. Yours is above the line.',
      plan: 'Less sugar, fried food and alcohol. Show this to your doctor.',
    },
  },
};

const FOCUS: Readonly<Record<FocusId, { title: string }>> = {
  fat_cap: { title: 'Fat budget' },
  carb_cap: { title: 'Carb budget' },
  fiber_floor: { title: 'Fibre goal' },
};

const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`;

export const copy = {
  tab: 'Health',
  title: 'Health',
  empty: {
    title: 'Upload a blood report',
    body: 'Hale reads it, says what matters in plain words, and adjusts your daily targets.',
    pdf: 'Choose a PDF',
    photo: 'Take a photo',
    type: 'Type values instead',
    privacy: 'Only the results are kept. Your name on the report is never stored.',
  },
  reading: 'Reading your report…',
  readFailed: {
    ai_off: 'Reading reports needs the AI, which is off here. Type the values instead.',
    not_a_report: 'That doesn’t look like a lab report. Try another file.',
    unreadable: 'Couldn’t read that file. A clearer photo or the original PDF works best.',
    locked: 'That PDF has a password. Open it, save a copy without one, and try again.',
    too_big: 'That file is over 8 MB. Try the PDF from the lab, or a photo.',
    unsupported: 'Hale reads PDFs and photos. Try one of those.',
    denied: 'Camera access is off. Choose a PDF, or allow the camera in Settings.',
    offline: 'You’re offline. Try again once you’re connected.',
    other: 'Couldn’t read that just now. Try again.',
  },
  confirm: {
    title: 'Check the values',
    found: (n: number) => `Found ${plural(n, 'result', 'results')}. Fix anything that looks off.`,
    typed: 'Enter the results you have. Leave the rest empty.',
    date: 'Test date',
    dateHint: 'YYYY-MM-DD, the day the sample was taken',
    value: (name: string) => `${name} value`,
    remove: (name: string) => `Remove ${name}`,
    save: 'Save report',
    nothing: 'Add at least one value to save.',
    badDate: 'Use the date as YYYY-MM-DD.',
    saveFailed: {
      bad_date: 'That test date looks off. Use the day the sample was taken.',
      duplicate: 'This report is already saved. It’s in your earlier reports.',
      offline: 'You’re offline. Your values are still here; save once connected.',
      other: 'Couldn’t save just now. Your values are still here; try again.',
    },
  },
  summary: (needsLook: number, fine: number) =>
    needsLook === 0
      ? `All ${plural(fine, 'result', 'results')} look good.`
      : `${String(needsLook)} need a look, ${String(fine)} look good.`,
  takenOn: (date: string) => `Test from ${date}`,
  critical: 'One or more results need a doctor soon. Please book a visit this week.',
  sections: { look: 'Worth a look', good: 'Looking good', unknown: 'Not read by Hale yet' },
  status: { low: 'Low', high: 'High', in_range: 'In range', unknown: 'As printed' },
  range: (low: number | null, high: number | null, unit: string) =>
    low !== null && high !== null
      ? `Range ${String(low)}–${String(high)} ${unit}`
      : high !== null
        ? `Up to ${String(high)} ${unit}`
        : low !== null
          ? `${String(low)} ${unit} or more`
          : '',
  previous: (value: number, date: string) => `Was ${String(value)} on ${date}`,
  meaning: (id: BiomarkerId, direction: Direction) => MEANING[id][direction] ?? null,
  meansLabel: 'What it means',
  planLabel: 'What helps',
  focus: {
    add: (title: string) => `Add ${title.toLowerCase()}`,
    added: 'On your daily targets',
    because: (marker: string) => `Suggested because of your ${marker}`,
    remove: 'Remove',
    title: (id: FocusId) => FOCUS[id].title,
    failed: 'Couldn’t update your targets just now. Try again.',
  },
  history: 'Earlier reports',
  deleteReport: 'Delete this report',
  confirmDelete: (date: string) => `Delete the report from ${date}?`,
  keep: 'Keep it',
  trendsHint: 'Add another report to see trends.',
  offline: 'You’re offline. Showing what was saved; uploads need a connection.',
  deleteFailed: 'Couldn’t delete that just now. Try again.',
  another: 'Add another report',
  disclaimer: 'Not a diagnosis. Share these results with your doctor.',
  loadFailed: 'Couldn’t load your reports. Try again.',
  retry: 'Try again',
} as const;
