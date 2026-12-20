import { Controller, Get, HttpStatus, Inject, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { Public } from '../modules/identity';
import { DATABASE_PROBE } from '../shared/application/database-probe';
import type { DatabaseProbe } from '../shared/application/database-probe';

interface HealthReport {
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
}

/** Liveness for the host and for uptime pings. 503 when the database is unreachable. */
@Public()
@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE_PROBE) private readonly database: DatabaseProbe) {}

  @Get()
  async check(@Res({ passthrough: true }) reply: FastifyReply): Promise<HealthReport> {
    const up = await this.database.isReachable();
    if (!up) void reply.status(HttpStatus.SERVICE_UNAVAILABLE);
    return { status: up ? 'ok' : 'degraded', database: up ? 'up' : 'down' };
  }
}
