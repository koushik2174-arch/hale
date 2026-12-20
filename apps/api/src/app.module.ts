import { Module, RequestMethod } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { APP_CONFIG, ConfigModule } from './config/config.module';
import type { AppConfig } from './config/env';
import { HealthModule } from './health/health.module';
import { AccessTokenGuard, IdentityModule } from './modules/identity';
import { MealsModule } from './modules/meals';
import { ProfileModule } from './modules/profile';
import { TodayModule } from './modules/today';
import { AssistantModule } from './modules/assistant';
import { ReportsModule } from './modules/reports';
import { ProblemDetailsFilter } from './shared/http/problem-details.filter';
import { CoreModule } from './shared/infrastructure/core.module';
import { DatabaseModule } from './shared/infrastructure/database/database.module';

/** Path without the query string: query values may hold phone numbers or lab results. */
function pathOnly(url: string | undefined): string {
  return (url ?? '').split('?')[0] ?? '';
}

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        // Uptime pings would drown everything else.
        exclude: [{ method: RequestMethod.ALL, path: 'health' }],
        pinoHttp: {
          level: config.LOG_LEVEL,
          // Reuse Fastify's request id so logs and the x-request-id header match.
          genReqId: (req) => req.id,
          // Health data and identities never reach the logs: no bodies, no query strings,
          // no auth or cookie headers.
          serializers: {
            req: (req: { id: unknown; method: unknown; url?: string }) => ({
              id: req.id,
              method: req.method,
              path: pathOnly(req.url),
            }),
            res: (res: { statusCode: unknown }) => ({ statusCode: res.statusCode }),
          },
          redact: ['err.meta', 'err.detail'],
          ...(config.NODE_ENV === 'development'
            ? { transport: { target: 'pino-pretty', options: { singleLine: true } } }
            : {}),
        },
      }),
    }),
    // In-memory counters are per instance; move to Redis storage when running more than one.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    CoreModule,
    DatabaseModule,
    HealthModule,
    IdentityModule,
    ProfileModule,
    MealsModule,
    TodayModule,
    AssistantModule,
    ReportsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
    // Order matters: rate limiting runs before token checks.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: AccessTokenGuard },
  ],
})
export class AppModule {}
