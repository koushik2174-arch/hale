import { randomUUID } from 'node:crypto';
import type { UserRepository } from '../../src/modules/identity/application/ports';
import type { PhoneNumber } from '../../src/modules/identity/domain/phone-number';
import { User } from '../../src/modules/identity/domain/user';

/** Same contract as the Prisma repository, kept in memory for fast use-case tests. */
export class InMemoryUserRepository implements UserRepository {
  private readonly byId = new Map<string, User>();

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.byId.get(id) ?? null);
  }

  findByPhone(phone: PhoneNumber): Promise<User | null> {
    const found = [...this.byId.values()].find((user) => user.phone.value === phone.value);
    return Promise.resolve(found ?? null);
  }

  async createOrGet(phone: PhoneNumber): Promise<{ user: User; created: boolean }> {
    const existing = await this.findByPhone(phone);
    if (existing) return { user: existing, created: false };
    const user = new User(randomUUID(), phone, null, null);
    this.byId.set(user.id, user);
    return { user, created: true };
  }

  // async so a missing user rejects, exactly like the Prisma repository (P2025).
  async completeOnboarding(id: string, name: string, at: Date): Promise<User> {
    await Promise.resolve();
    const current = this.byId.get(id);
    if (!current) throw new Error(`No user ${id}`);
    const updated = new User(id, current.phone, name, at);
    this.byId.set(id, updated);
    return updated;
  }
}
