import type { Nudge } from '../model/plan-nudges';

export type NudgePermission = 'granted' | 'denied' | 'undetermined';

/** Scheduled local notifications don't exist in a browser tab; the offer isn't shown there. */
export function nudgesSupported(): boolean {
  return false;
}

export function nudgePermission(): Promise<NudgePermission> {
  return Promise.resolve('denied');
}

export function requestNudgePermission(): Promise<NudgePermission> {
  return Promise.resolve('denied');
}

export function replaceNudges(
  _nudges: readonly Nudge[],
  _text: (slot: Nudge['slot']) => { title: string; body: string },
): Promise<void> {
  return Promise.resolve();
}
