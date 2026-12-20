import { useEffect, useState } from 'react';
import {
  nudgePermission,
  nudgesSupported,
  replaceNudges,
  requestNudgePermission,
} from '../api/notifier';
import type { NudgePermission } from '../api/notifier';
import { copy } from '../copy';
import { useNudgeStore } from '../model/nudge-store';

export type ReminderSetting =
  | { kind: 'unsupported' }
  /** Permission or the saved choice isn't known yet: show no value rather than a wrong one. */
  | { kind: 'loading' }
  /** The OS said no; only the phone's settings can change that. */
  | { kind: 'blocked' }
  | { kind: 'ready'; enabled: boolean };

/**
 * The reminders switch on Me. Turning it on asks the OS once; a refusal shows as blocked, never
 * as a switch that quietly flips back. Today's schedule follows through `useNudges`.
 */
export function useReminderSetting() {
  const { enabled, answer } = useNudgeStore();
  const [permission, setPermission] = useState<NudgePermission | null>(null);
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

  const setting: ReminderSetting = !nudgesSupported()
    ? { kind: 'unsupported' }
    : permission === null || !hydrated
      ? { kind: 'loading' }
      : permission === 'denied'
        ? { kind: 'blocked' }
        : { kind: 'ready', enabled: enabled && permission === 'granted' };

  return {
    setting,
    set: async (on: boolean) => {
      if (!on) {
        answer(false);
        // Off means off now, whether or not Today is open to reschedule.
        await replaceNudges([], copy.notification).catch(() => undefined);
        return;
      }
      const granted = permission === 'granted' ? permission : await requestNudgePermission();
      setPermission(granted);
      if (granted === 'granted') answer(true);
    },
  };
}
