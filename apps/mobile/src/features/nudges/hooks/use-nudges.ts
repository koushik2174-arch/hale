import type { MealSlot } from '@hale/contracts';
import { useEffect, useMemo, useState } from 'react';
import {
  nudgePermission,
  nudgesSupported,
  replaceNudges,
  requestNudgePermission,
} from '../api/notifier';
import type { NudgePermission } from '../api/notifier';
import { copy } from '../copy';
import { useNudgeStore } from '../model/nudge-store';
import { planNudges } from '../model/plan-nudges';

/**
 * On sign-out: the next person on this phone mustn't inherit someone else's reminders.
 * Never rejects, so a native error can't block signing out.
 */
export async function clearNudges(): Promise<void> {
  useNudgeStore.getState().reset();
  await replaceNudges([], copy.notification).catch(() => undefined);
}

/**
 * Keeps today's reminders in step with what's logged, and decides whether to offer them.
 * `slotsLogged` null means today isn't known yet (loading or a past day): nothing changes.
 */
export function useNudges(slotsLogged: readonly MealSlot[] | null) {
  const [permission, setPermission] = useState<NudgePermission | null>(null);
  const { asked, enabled, answer } = useNudgeStore();
  // Until the saved choice is loaded, `asked`/`enabled` read false: don't offer or cancel yet.
  const [hydrated, setHydrated] = useState(() => useNudgeStore.persist.hasHydrated());
  useEffect(
    () =>
      useNudgeStore.persist.onFinishHydration(() => {
        setHydrated(true);
      }),
    [],
  );

  useEffect(() => {
    if (!nudgesSupported()) return;
    void nudgePermission().then(setPermission);
  }, []);

  // A stable key, so the schedule is rebuilt only when what's logged actually changes.
  const key = slotsLogged ? [...new Set(slotsLogged)].sort().join(',') : null;
  const logged = useMemo(
    () => (key === null || slotsLogged === null ? null : new Set(slotsLogged)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt by content, not identity
    [key],
  );

  useEffect(() => {
    if (!nudgesSupported() || permission === null || !hydrated) return;
    if (!enabled || permission !== 'granted') {
      void replaceNudges([], copy.notification);
      return;
    }
    if (logged === null) return;
    void replaceNudges(planNudges(new Date(), logged), copy.notification);
  }, [enabled, permission, logged, hydrated]);

  return {
    /** Offered once, in context: after the first log, never up front. */
    offer:
      nudgesSupported() &&
      hydrated &&
      !asked &&
      permission !== null &&
      (slotsLogged?.length ?? 0) > 0,
    accept: async () => {
      const granted = permission === 'granted' ? permission : await requestNudgePermission();
      setPermission(granted);
      answer(granted === 'granted');
    },
    decline: () => {
      answer(false);
    },
  };
}
