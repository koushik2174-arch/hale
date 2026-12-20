import { describe, expect, it } from 'vitest';
import { InMemoryUserRepository } from '../../../../test/fakes/in-memory-user.repository';
import { IdentityNotVerifiedError } from '../domain/errors';
import { PhoneNumber } from '../domain/phone-number';
import { IdentifyByPhone } from './identify-by-phone';
import type { AccessTokens, IdentityVerifier } from './ports';

const tokens: AccessTokens = {
  issue: (userId) => Promise.resolve(`token-for-${userId}`),
  verify: () => Promise.resolve(null),
};
const trustEveryone: IdentityVerifier = { verify: () => Promise.resolve(true) };
const riya = PhoneNumber.fromE164('+919845012345');

describe('IdentifyByPhone', () => {
  it('creates a new person on first contact', async () => {
    const useCase = new IdentifyByPhone(new InMemoryUserRepository(), trustEveryone, tokens);
    const result = await useCase.execute(riya);
    expect(result.isNew).toBe(true);
    expect(result.user.isOnboarded).toBe(false);
    expect(result.accessToken).toBe(`token-for-${result.user.id}`);
  });

  it('recognises a returning number', async () => {
    const useCase = new IdentifyByPhone(new InMemoryUserRepository(), trustEveryone, tokens);
    const first = await useCase.execute(riya);
    const second = await useCase.execute(riya);
    expect(second.isNew).toBe(false);
    expect(second.user.id).toBe(first.user.id);
  });

  it('stops when the verifier refuses', async () => {
    const refuse: IdentityVerifier = { verify: () => Promise.resolve(false) };
    const users = new InMemoryUserRepository();
    const useCase = new IdentifyByPhone(users, refuse, tokens);
    await expect(useCase.execute(riya)).rejects.toBeInstanceOf(IdentityNotVerifiedError);
    expect(await users.findByPhone(riya)).toBeNull();
  });
});
