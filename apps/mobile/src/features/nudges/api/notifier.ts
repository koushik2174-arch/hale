import * as Notifications from 'expo-notifications';
import type { Nudge } from '../model/plan-nudges';

export type NudgePermission = 'granted' | 'denied' | 'undetermined';

export function nudgesSupported(): boolean {
  return true;
}

export async function nudgePermission(): Promise<NudgePermission> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestNudgePermission(): Promise<NudgePermission> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status;
}

/** Replaces every pending nudge, so the schedule always matches what's logged now. */
export async function replaceNudges(
  nudges: readonly Nudge[],
  text: (slot: Nudge['slot']) => { title: string; body: string },
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const nudge of nudges) {
    await Notifications.scheduleNotificationAsync({
      content: text(nudge.slot),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: nudge.at },
    });
  }
}
