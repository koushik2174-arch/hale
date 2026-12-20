import { describe, expect, it } from 'vitest';
import { routeArea } from './route-access';

describe('routeArea', () => {
  it('sends signed-out people to sign-in', () => {
    expect(routeArea({ signedIn: false, onboarded: true, revealing: true })).toBe('sign-in');
  });

  it('keeps the reveal on screen even after the server says onboarded', () => {
    expect(routeArea({ signedIn: true, onboarded: true, revealing: true })).toBe('onboarding');
  });

  it('opens the app only once the plan is saved and accepted', () => {
    expect(routeArea({ signedIn: true, onboarded: false, revealing: false })).toBe('onboarding');
    expect(routeArea({ signedIn: true, onboarded: true, revealing: false })).toBe('app');
  });
});
