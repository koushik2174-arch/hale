export type RouteArea = 'sign-in' | 'onboarding' | 'app';

export interface RouteFacts {
  signedIn: boolean;
  /** The server's flag: set as soon as the plan is saved. */
  onboarded: boolean;
  /** The device's flag: the person has saved but not yet seen and accepted their plan. */
  revealing: boolean;
}

/**
 * Which part of the app a person may be in. The reveal is a device-side phase, so a background
 * session refresh (which reports onboarded = true right after saving) can't skip it.
 */
export function routeArea({ signedIn, onboarded, revealing }: RouteFacts): RouteArea {
  if (!signedIn) return 'sign-in';
  if (!onboarded || revealing) return 'onboarding';
  return 'app';
}
