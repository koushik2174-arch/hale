import type { Brief, FocusId, MealSlot } from '@hale/contracts';

const FOCUS_NUTRIENT: Readonly<Record<FocusId, string>> = {
  fat_cap: 'fat',
  carb_cap: 'carbs',
  fiber_floor: 'fibre',
};

const SLOT: Readonly<Record<MealSlot, string>> = {
  breakfast: 'breakfast',
  lunch: 'lunch',
  snack: 'a snack',
  dinner: 'dinner',
};

const PROTEIN_IDEAS: Readonly<Record<'veg' | 'eggetarian' | 'non_veg' | 'vegan', string>> = {
  veg: 'Dal, paneer or curd',
  eggetarian: 'Eggs, paneer or dal',
  non_veg: 'Chicken, eggs or dal',
  vegan: 'Dal, chana or soya',
};

const n = (value: number) => value.toLocaleString('en-IN');

export const copy = {
  greeting: (hour: number, name: string) => {
    const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    return `${part}, ${name}`;
  },
  tab: 'Today',
  backToToday: 'Back to today',
  ask: 'Ask Hale',
  streak: (days: number) => (days === 1 ? '1 day' : `${n(days)} days`),
  streakLabel: (days: number, covered: number) =>
    `${n(days)} day streak${covered === 0 ? '' : covered === 1 ? ', 1 missed day covered' : `, ${n(covered)} missed days covered`}`,
  brief: (brief: Brief): string => {
    switch (brief.kind) {
      case 'start_day':
        return `Nothing logged yet. Snap ${SLOT[brief.slot]}, it takes about five seconds.`;
      case 'missing_slot':
        return `${SLOT[brief.slot].replace(/^./, (c) => c.toUpperCase())} isn’t logged yet. Add it to keep today’s numbers right.`;
      case 'protein_gap':
        return `Protein’s at ${n(brief.proteinG)} of ${n(brief.targetG)} g. ${PROTEIN_IDEAS[brief.suggestion]} at the next meal closes the gap.`;
      case 'over':
        return `${n(brief.overKcal)} kcal past today’s target. A lighter next meal evens out the week.`;
      case 'day_complete':
        return `Day complete. Protein ${n(brief.proteinG)} of ${n(brief.targetG)} g.`;
      case 'on_track':
        return `${n(brief.kcalLeft)} kcal and ${n(brief.proteinLeftG)} g protein left today.`;
      case 'past_day':
        return brief.logged
          ? `${n(brief.kcal)} of ${n(brief.targetKcal)} kcal that day.`
          : 'Nothing was logged that day.';
    }
  },
  briefAction: (brief: Brief): string | null => {
    if (brief.kind === 'start_day' || brief.kind === 'missing_slot')
      return `Log ${SLOT[brief.slot]}`;
    if (brief.kind === 'protein_gap') return 'Log a meal';
    return null;
  },
  rings: {
    unit: 'kcal',
    kcalLeft: (kcal: string) => `${kcal} left`,
    kcalOver: (kcal: string) => `+${kcal}`,
    kcalOf: (eaten: string, target: string) => `${eaten} of ${target} kcal`,
    proteinOf: (eaten: string, target: string) => `${eaten} of ${target} g protein`,
    label: (kcal: string, target: string, protein: string, proteinTarget: string) =>
      `${kcal} of ${target} kcal eaten, ${protein} of ${proteinTarget} g protein`,
  },
  focus: {
    line: (id: FocusId, kind: 'cap' | 'floor', eaten: string, grams: string) =>
      `${eaten} of ${grams} g ${FOCUS_NUTRIENT[id]} ${kind === 'cap' ? 'budget' : 'goal'}`,
  },
  week: {
    label: 'This week',
    day: (weekday: string, logged: boolean) => `${weekday}${logged ? ', logged' : ''}`,
  },
  timeline: {
    title: 'Meals',
    notLogged: 'Not logged',
    log: 'Log',
    remove: 'Remove',
    removeLabel: (slot: string) => `Remove ${slot}`,
    logLabel: (slot: string) => `Log ${slot}`,
  },
  states: {
    loadFailed: 'Couldn’t load today just now. Try again in a moment.',
    offline: 'Offline. Showing what was saved; new logs need a connection.',
    retry: 'Try again',
    removeFailed: 'Couldn’t remove that just now. It’s back in the list.',
  },
  slots: {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    snack: 'Snack',
    dinner: 'Dinner',
  } satisfies Record<MealSlot, string>,
} as const;
