import { Injectable } from '@nestjs/common';
import type { DatabaseProbe } from '../../application/database-probe';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaDatabaseProbe implements DatabaseProbe {
  constructor(private readonly prisma: PrismaService) {}

  async isReachable(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
