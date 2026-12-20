import { Inject, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { ACCESS_TOKENS } from '../application/ports';
import type { AccessTokens } from '../application/ports';
import { UnauthenticatedError } from '../domain/errors';
import { IS_PUBLIC } from './public.decorator';

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by AccessTokenGuard for every authenticated request. */
    userId?: string;
  }
}

const BEARER = /^Bearer (\S+)$/;

/** Every route needs a valid session token unless it is marked @Public(). */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(ACCESS_TOKENS) private readonly tokens: AccessTokens,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) return true;

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const token = BEARER.exec(request.headers.authorization ?? '')?.[1];
    const userId = token === undefined ? null : await this.tokens.verify(token);
    if (userId === null) throw new UnauthenticatedError();

    request.userId = userId;
    return true;
  }
}
