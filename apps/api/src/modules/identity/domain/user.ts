import type { PhoneNumber } from './phone-number';

/** Someone known to Hale by their phone number. Onboarding fills in the name. */
export class User {
  constructor(
    readonly id: string,
    readonly phone: PhoneNumber,
    readonly name: string | null,
    readonly onboardedAt: Date | null,
  ) {}

  get isOnboarded(): boolean {
    return this.onboardedAt !== null;
  }
}
