import { Module } from '@nestjs/common';
import { IdentifyByPhone } from './application/identify-by-phone';
import { ACCESS_TOKENS, IDENTITY_VERIFIER, USER_REPOSITORY } from './application/ports';
import { UserAccounts } from './application/user-accounts';
import { JwtAccessTokens } from './infrastructure/jwt-access-tokens';
import { NoOtpVerifier } from './infrastructure/no-otp.verifier';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { AccessTokenGuard } from './interface/access-token.guard';
import { IdentityController } from './interface/identity.controller';

@Module({
  controllers: [IdentityController],
  providers: [
    IdentifyByPhone,
    UserAccounts,
    AccessTokenGuard,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: IDENTITY_VERIFIER, useClass: NoOtpVerifier },
    { provide: ACCESS_TOKENS, useClass: JwtAccessTokens },
  ],
  exports: [UserAccounts, AccessTokenGuard],
})
export class IdentityModule {}
