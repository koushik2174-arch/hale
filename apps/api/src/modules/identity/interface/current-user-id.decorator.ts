import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { UnauthenticatedError } from '../domain/errors';

/** The signed-in user's id, as proven by AccessTokenGuard. */
export const CurrentUserId = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const { userId } = context.switchToHttp().getRequest<FastifyRequest>();
  if (userId === undefined) throw new UnauthenticatedError();
  return userId;
});
