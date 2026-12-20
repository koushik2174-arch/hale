import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import type { User as UserRow } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import type { UserRepository } from '../application/ports';
import { PhoneNumber } from '../domain/phone-number';
import { User } from '../domain/user';

const UNIQUE_VIOLATION = 'P2002';

function toDomain(row: UserRow): User {
  return new User(row.id, PhoneNumber.fromE164(row.phone), row.name, row.onboardedAt);
}

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByPhone(phone: PhoneNumber): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { phone: phone.value } });
    return row ? toDomain(row) : null;
  }

  async createOrGet(phone: PhoneNumber): Promise<{ user: User; created: boolean }> {
    const existing = await this.findByPhone(phone);
    if (existing) return { user: existing, created: false };
    try {
      const row = await this.prisma.user.create({ data: { phone: phone.value } });
      return { user: toDomain(row), created: true };
    } catch (error) {
      // Two first-time requests raced; the other one won, which is fine.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        const winner = await this.findByPhone(phone);
        if (winner) return { user: winner, created: false };
      }
      throw error;
    }
  }

  async completeOnboarding(id: string, name: string, at: Date): Promise<User> {
    const row = await this.prisma.user.update({ where: { id }, data: { name, onboardedAt: at } });
    return toDomain(row);
  }
}
