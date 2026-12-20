import { Module, RequestMethod } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { APP_CONFIG, ConfigModule } from './config/config.module';
import type { AppConfig } from './config/env';
import { HealthModule } from './health/health.module';
import { ProblemDetailsFilter } from './shared/http/problem-details.filter';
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
    DatabaseModule,
    HealthModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
})
export class AppModule {}
