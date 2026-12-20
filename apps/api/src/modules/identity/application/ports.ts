import type { PhoneNumber } from '../domain/phone-number';
import type { User } from '../domain/user';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByPhone(phone: PhoneNumber): Promise<User | null>;
  /** Creates the user, or returns the existing one if another request created it first. */
  createOrGet(phone: PhoneNumber): Promise<{ user: User; created: boolean }>;
  completeOnboarding(id: string, name: string, at: Date): Promise<User>;
}
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

/**
 * Proves the person controls the number. Today Hale trusts the number as typed (identity, not
 * authentication); an SMS OTP verifier can replace it without touching the use case.
 */
export interface IdentityVerifier {
  verify(phone: PhoneNumber, proof: string | undefined): Promise<boolean>;
}
export const IDENTITY_VERIFIER = Symbol('IDENTITY_VERIFIER');

export interface AccessTokens {
  issue(userId: string): Promise<string>;
  /** The user id inside a valid token, or null for anything expired, forged or malformed. */
  verify(token: string): Promise<string | null>;
}
export const ACCESS_TOKENS = Symbol('ACCESS_TOKENS');
