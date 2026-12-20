import { describe, expect, it } from 'vitest';
import { InMemoryUserRepository } from '../../../../test/fakes/in-memory-user.repository';
import type { Clock } from '../../../shared/application/clock';
import { UnauthenticatedError } from '../domain/errors';
import { PhoneNumber } from '../domain/phone-number';
import { UserAccounts } from './user-accounts';

class FixedClock implements Clock {
  constructor(public current: Date) {}
  now(): Date {
    return this.current;
  }
}

async function setUp() {
  const users = new InMemoryUserRepository();
  const clock = new FixedClock(new Date('2026-12-20T09:00:00Z'));
  const { user } = await users.createOrGet(PhoneNumber.fromE164('+919845012345'));
  return { accounts: new UserAccounts(users, clock), clock, userId: user.id };
}

describe('UserAccounts.completeOnboarding', () => {
  it('stamps the first completion with the current time', async () => {
    const { accounts, userId } = await setUp();
    const user = await accounts.completeOnboarding(userId, 'Riya');
    expect(user.name).toBe('Riya');
    expect(user.onboardedAt).toEqual(new Date('2026-12-20T09:00:00Z'));
    expect(user.isOnboarded).toBe(true);
  });

  it('keeps the original date when the plan is edited later', async () => {
    const { accounts, clock, userId } = await setUp();
    await accounts.completeOnboarding(userId, 'Riya');
    clock.current = new Date('2026-12-27T09:00:00Z');
    const edited = await accounts.completeOnboarding(userId, 'Riya S');
    expect(edited.name).toBe('Riya S');
    expect(edited.onboardedAt).toEqual(new Date('2026-12-20T09:00:00Z'));
  });

  it('treats an unknown id as a stale session', async () => {
    const { accounts } = await setUp();
    await expect(
      accounts.completeOnboarding('00000000-0000-4000-8000-000000000000', 'Ghost'),
    ).rejects.toBeInstanceOf(UnauthenticatedError);
  });
});
