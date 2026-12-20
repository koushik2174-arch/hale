export type Slot = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type Diet = 'veg' | 'eggetarian' | 'non_veg' | 'vegan';

export interface DayState {
  /** False when looking back at an earlier day. */
  isToday: boolean;
  /** Hour on the person's clock, 0–23. */
  hour: number;
  targets: { kcal: number; proteinG: number };
  eaten: { kcal: number; proteinG: number };
  slotsLogged: ReadonlySet<Slot>;
  diet: Diet;
}

/**
 * What Hale says at the top of Today, as data: the app turns each kind into words. Exactly one
 * thing, with at most one action, so the brief never becomes a list of chores.
 */
export type Brief =
  | { kind: 'start_day'; slot: Slot }
  | { kind: 'missing_slot'; slot: Slot }
  | { kind: 'protein_gap'; proteinG: number; targetG: number; suggestion: Diet }
  | { kind: 'over'; overKcal: number }
  | { kind: 'day_complete'; proteinG: number; targetG: number }
  | { kind: 'on_track'; kcalLeft: number; proteinLeftG: number }
  | { kind: 'past_day'; kcal: number; targetKcal: number; logged: boolean };

/** The meal people are most likely about to eat or just ate. */
export function slotAt(hour: number): Slot {
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 19) return 'snack';
  return 'dinner';
}

/** By when a main meal is usually eaten; after this, it's worth a gentle mention. */
const LATE_AFTER: Readonly<Partial<Record<Slot, number>>> = { lunch: 15, dinner: 22 };

/** Share of the day's protein a steady day has reached by this hour. */
function proteinPace(hour: number): number {
  if (hour < 11) return 0.2;
  if (hour < 16) return 0.45;
  if (hour < 20) return 0.65;
  return 0.9;
}

const round = (n: number) => Math.round(n);

interface Rule {
  name: string;
  brief: (day: DayState) => Brief | null;
}

/**
 * Ordered rules, first match wins (Chain of Responsibility). Each rule is one small, testable
 * idea, and adding one is a new entry instead of another branch in a growing if-ladder.
 */
const RULES: readonly Rule[] = [
  {
    name: 'past day',
    brief: (d) =>
      d.isToday
        ? null
        : {
            kind: 'past_day',
            kcal: round(d.eaten.kcal),
            targetKcal: d.targets.kcal,
            logged: d.slotsLogged.size > 0,
          },
  },
  {
    name: 'nothing yet',
    brief: (d) => (d.slotsLogged.size === 0 ? { kind: 'start_day', slot: slotAt(d.hour) } : null),
  },
  {
    name: 'over target',
    brief: (d) =>
      d.eaten.kcal > d.targets.kcal * 1.05
        ? { kind: 'over', overKcal: round(d.eaten.kcal - d.targets.kcal) }
        : null,
  },
  {
    name: 'main meal missing',
    brief: (d) => {
      // Only while it's still the latest main meal: after dinner, a skipped lunch is history.
      const late = (['lunch', 'dinner'] as const).find(
        (slot) =>
          d.hour >= (LATE_AFTER[slot] ?? 24) &&
          !d.slotsLogged.has(slot) &&
          !(slot === 'lunch' && d.slotsLogged.has('dinner')),
      );
      return late ? { kind: 'missing_slot', slot: late } : null;
    },
  },
  {
    name: 'day complete',
    brief: (d) =>
      d.slotsLogged.has('dinner') && d.eaten.kcal >= d.targets.kcal * 0.85
        ? { kind: 'day_complete', proteinG: round(d.eaten.proteinG), targetG: d.targets.proteinG }
        : null,
  },
  {
    name: 'protein behind',
    brief: (d) => {
      const behind = d.eaten.proteinG < d.targets.proteinG * proteinPace(d.hour) * 0.75;
      const gap = d.targets.proteinG - d.eaten.proteinG;
      // From mid-afternoon, when the next meal can still close the gap.
      return d.hour >= 15 && behind && gap >= 20
        ? {
            kind: 'protein_gap',
            proteinG: round(d.eaten.proteinG),
            targetG: d.targets.proteinG,
            suggestion: d.diet,
          }
        : null;
    },
  },
];

export function briefFor(day: DayState): Brief {
  for (const rule of RULES) {
    const brief = rule.brief(day);
    if (brief) return brief;
  }
  return {
    kind: 'on_track',
    kcalLeft: Math.max(0, round(day.targets.kcal - day.eaten.kcal)),
    proteinLeftG: Math.max(0, round(day.targets.proteinG - day.eaten.proteinG)),
  };
}
