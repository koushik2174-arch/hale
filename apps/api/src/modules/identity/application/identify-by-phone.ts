import { Inject, Injectable } from '@nestjs/common';
import { IdentityNotVerifiedError } from '../domain/errors';
import type { PhoneNumber } from '../domain/phone-number';
import type { User } from '../domain/user';
import { ACCESS_TOKENS, IDENTITY_VERIFIER, USER_REPOSITORY } from './ports';
import type { AccessTokens, IdentityVerifier, UserRepository } from './ports';

export interface IdentifyByPhoneResult {
  user: User;
  isNew: boolean;
  accessToken: string;
}

/** "This is my number": find or create the person and hand back a session token. */
@Injectable()
export class IdentifyByPhone {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(IDENTITY_VERIFIER) private readonly verifier: IdentityVerifier,
    @Inject(ACCESS_TOKENS) private readonly tokens: AccessTokens,
  ) {}

  async execute(phone: PhoneNumber, proof?: string): Promise<IdentifyByPhoneResult> {
    if (!(await this.verifier.verify(phone, proof))) throw new IdentityNotVerifiedError();

    const { user, created } = await this.users.createOrGet(phone);
    const accessToken = await this.tokens.issue(user.id);
    return { user, isNew: created, accessToken };
  }
}
