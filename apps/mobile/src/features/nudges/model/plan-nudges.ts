import type { MealSlot } from '@hale/contracts';

export interface Nudge {
  slot: 'lunch' | 'dinner';
  at: Date;
}

/** When a forgotten main meal gets one reminder, in the device's local time. */
export const NUDGE_AT: Readonly<Record<Nudge['slot'], { hour: number; minute: number }>> = {
  lunch: { hour: 14, minute: 30 },
  dinner: { hour: 21, minute: 30 },
};

function onDay(day: Date, slot: Nudge['slot']): Nudge {
  const at = new Date(day);
  at.setHours(NUDGE_AT[slot].hour, NUDGE_AT[slot].minute, 0, 0);
  return { slot, at };
}

/**
 * At most two a day, only for a main meal not yet logged, only for times still ahead.
 * Tomorrow's two are planned too, so a day the app isn't opened still gets its reminders;
 * opening the app to log reschedules everything.
 */
export function planNudges(now: Date, slotsLogged: ReadonlySet<MealSlot>): Nudge[] {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const today = (['lunch', 'dinner'] as const)
    .filter((slot) => !slotsLogged.has(slot))
    .map((slot) => onDay(now, slot))
    .filter((nudge) => nudge.at.getTime() > now.getTime());
  return [...today, onDay(tomorrow, 'lunch'), onDay(tomorrow, 'dinner')];
}
