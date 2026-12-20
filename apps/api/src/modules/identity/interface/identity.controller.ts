import { IdentifyRequest } from '@hale/contracts';
import type { IdentifyResponse, SessionUser } from '@hale/contracts';
import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { IdentifyByPhone } from '../application/identify-by-phone';
import { UserAccounts } from '../application/user-accounts';
import { PhoneNumber } from '../domain/phone-number';
import type { User } from '../domain/user';
import { CurrentUserId } from './current-user-id.decorator';
import { Public } from './public.decorator';

function toSessionUser(user: User): SessionUser {
  return { id: user.id, name: user.name, onboarded: user.isOnboarded };
}

@Controller()
export class IdentityController {
  constructor(
    private readonly identifyByPhone: IdentifyByPhone,
    private readonly accounts: UserAccounts,
  ) {}

  /** Phone in, session out. Tight rate limit: it is the one unauthenticated write. */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('auth/identify')
  @HttpCode(HttpStatus.OK)
  async identify(
    @Body(new ZodValidationPipe(IdentifyRequest)) body: z.output<typeof IdentifyRequest>,
  ): Promise<IdentifyResponse> {
    const result = await this.identifyByPhone.execute(PhoneNumber.fromE164(body.phone));
    return {
      accessToken: result.accessToken,
      isNew: result.isNew,
      user: toSessionUser(result.user),
    };
  }

  @Get('me')
  async me(@CurrentUserId() userId: string): Promise<SessionUser> {
    return toSessionUser(await this.accounts.get(userId));
  }
}
