import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../../shared/application/clock';
import type { Clock } from '../../../shared/application/clock';
import { UnauthenticatedError } from '../domain/errors';
import type { User } from '../domain/user';
import { USER_REPOSITORY } from './ports';
import type { UserRepository } from './ports';

/**
 * What other modules may ask of identity. The profile module calls `completeOnboarding` when
 * the user finishes onboarding; nothing outside this module touches the users table.
 */
@Injectable()
export class UserAccounts {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /**
   * Callers pass an id taken from a verified token, so a missing user means the session is
   * stale (account removed, database reset): the app should sign in again.
   */
  async get(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthenticatedError();
    return user;
  }

  async completeOnboarding(userId: string, name: string): Promise<User> {
    const user = await this.get(userId);
    // Re-running onboarding (editing the plan) keeps the original date.
    return this.users.completeOnboarding(userId, name, user.onboardedAt ?? this.clock.now());
  }
}
