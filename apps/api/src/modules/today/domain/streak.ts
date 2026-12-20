import { addDays } from '../../../shared/domain/local-date';

export interface Streak {
  /** Days in a row with at least one meal logged. */
  current: number;
  /** Missed days the weekly freeze covered, so the streak survived them. */
  frozen: string[];
  loggedToday: boolean;
}

/** Monday of the ISO week, as YYYY-MM-DD: freezes are one per week. */
function weekOf(localDate: string): string {
  const day = new Date(`${localDate}T00:00:00Z`).getUTCDay();
  return addDays(localDate, -((day + 6) % 7));
}

/** How far back the streak walks; Today loads this many days of totals. */
export const STREAK_WINDOW_DAYS = 120;

/**
 * A kind streak: any logged meal counts the day, today counts as soon as something is logged
 * (and doesn't break it before then), and one missed day a week is covered automatically.
 */
export function streakOn(today: string, loggedDays: ReadonlySet<string>): Streak {
  const loggedToday = loggedDays.has(today);
  const frozen: string[] = [];
  const freezesUsed = new Set<string>();
  let current = 0;
  let day = loggedToday ? today : addDays(today, -1);

  for (let i = 0; i < STREAK_WINDOW_DAYS; i++, day = addDays(day, -1)) {
    if (loggedDays.has(day)) {
      current++;
      continue;
    }
    // A gap of exactly one day, with logging on both sides, uses that week's freeze. Before
    // today's first log, a missed yesterday counts as bridged too: today may still be logged.
    const yesterdayWithTodayOpen = !loggedToday && day === addDays(today, -1);
    const bridges = (current > 0 || yesterdayWithTodayOpen) && loggedDays.has(addDays(day, -1));
    if (bridges && !freezesUsed.has(weekOf(day))) {
      freezesUsed.add(weekOf(day));
      frozen.push(day);
      continue;
    }
    break;
  }
  return { current, frozen, loggedToday };
}
