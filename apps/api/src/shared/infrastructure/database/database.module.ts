import { Global, Module } from '@nestjs/common';
import { DATABASE_PROBE } from '../../application/database-probe';
import { PrismaDatabaseProbe } from './prisma-database-probe';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, { provide: DATABASE_PROBE, useClass: PrismaDatabaseProbe }],
  exports: [PrismaService, DATABASE_PROBE],
})
export class DatabaseModule {}
