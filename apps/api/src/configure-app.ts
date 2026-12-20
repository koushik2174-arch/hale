import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { AppConfig } from './config/env';

const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_REQUEST_ID = /^[\w.-]{1,64}$/;
/**
 * Files travel as base64 JSON. The largest is a lab report PDF (about 8 MB, so 11 MB encoded);
 * each route's schema then holds its own field to its own cap (a meal photo is 4 MB).
 */
const DEFAULT_BODY_LIMIT_BYTES = 12 * 1024 * 1024;

/**
 * Fastify owns the request id. A caller's id is reused only when it is short and plain, so it
 * cannot inject anything into logs; otherwise a fresh UUID is minted.
 */
export function createHttpAdapter(config: Pick<AppConfig, 'TRUST_PROXY'>): FastifyAdapter {
  const trust = config.TRUST_PROXY;
  return new FastifyAdapter({
    // A hop count means "trust the nearest N proxies".
    trustProxy: typeof trust === 'number' ? (_address: string, hop: number) => hop < trust : trust,
    bodyLimit: DEFAULT_BODY_LIMIT_BYTES,
    requestIdHeader: false,
    genReqId: (request: IncomingMessage) => {
      const incoming = request.headers[REQUEST_ID_HEADER];
      return typeof incoming === 'string' && SAFE_REQUEST_ID.test(incoming)
        ? incoming
        : randomUUID();
    },
  });
}

/** HTTP setup shared by the real server and the e2e tests, so tests hit the same routes. */
export function configureApp(app: NestFastifyApplication, config: AppConfig): void {
  app.setGlobalPrefix('v1', { exclude: ['health'] });
  app.enableCors({
    origin: config.CORS_ORIGINS.includes('*') ? true : [...config.CORS_ORIGINS],
    // Fastify's CORS default is GET, HEAD, POST only; the API also edits (PUT) and deletes.
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
    exposedHeaders: [REQUEST_ID_HEADER],
  });
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onSend', async (request, reply) => {
      void reply.header(REQUEST_ID_HEADER, request.id);
    });
  app.enableShutdownHooks();
}
