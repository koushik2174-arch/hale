import { Injectable } from '@nestjs/common';
import { UserAccounts } from '../../identity';
import type { IdentityGateway } from '../application/ports';

/** Adapter from this module's port to identity's public service. */
@Injectable()
export class IdentityModuleGateway implements IdentityGateway {
  constructor(private readonly accounts: UserAccounts) {}

  async nameOf(userId: string): Promise<string | null> {
    return (await this.accounts.get(userId)).name;
  }

  async completeOnboarding(userId: string, name: string): Promise<void> {
    await this.accounts.completeOnboarding(userId, name);
  }
}
