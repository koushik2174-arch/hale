import type { GoalType } from '@hale/contracts';
import { formatNumber } from '@/shared/lib/format';

const GOAL: Readonly<Record<GoalType, string>> = {
  lose_weight: 'Lose weight',
  build_strength: 'Build strength',
  eat_better: 'Eat better',
  improve_marker: 'Improve a health marker',
};

export const copy = {
  tab: 'Me',
  title: 'Me',
  plan: {
    heading: 'Your daily plan',
    goal: (goal: GoalType) => GOAL[goal],
    basis: (maintenance: string, adjustment: number) =>
      adjustment === 0
        ? `Matches the ${maintenance} kcal you use on a typical day.`
        : `${formatNumber(Math.abs(adjustment))} kcal ${adjustment < 0 ? 'under' : 'over'} the ${maintenance} you use on a typical day.`,
    why: (why: string) => `“${why}”`,
    rows: {
      kcal: 'Energy',
      proteinG: 'Protein',
      carbsG: 'Carbs',
      fatG: 'Fat',
      fiberG: 'Fibre',
    },
    kcal: (n: string) => `${n} kcal`,
    grams: (n: string) => `${n} g`,
  },
  data: {
    heading: 'Your data',
    lines: [
      'Your name and number never go to the AI.',
      'Typed meals reach the AI only when you tap “Estimate these with AI”.',
      'Reports keep the results, not the file.',
    ],
  },
  signOut: 'Sign out',
  states: {
    loadFailed: 'Couldn’t load your plan. Try again.',
    offline: 'You’re offline. Your plan shows once you’re connected.',
    retry: 'Try again',
  },
} as const;
