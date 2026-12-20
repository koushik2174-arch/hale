import { Inject, Injectable } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env';
import type { AccessTokens } from '../application/ports';

const ISSUER = 'hale-api';
const AUDIENCE = 'hale-app';
const ALGORITHM = 'HS256';
const LIFETIME = '30d';

/** Signed, short-lived-enough session tokens. Only the user id goes inside; no phone, no name. */
@Injectable()
export class JwtAccessTokens implements AccessTokens {
  private readonly key: Uint8Array;

  constructor(@Inject(APP_CONFIG) config: Pick<AppConfig, 'JWT_SECRET'>) {
    this.key = new TextEncoder().encode(config.JWT_SECRET);
  }

  issue(userId: string): Promise<string> {
    return new SignJWT({})
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(userId)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(LIFETIME)
      .sign(this.key);
  }

  async verify(token: string): Promise<string | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: [ALGORITHM],
      });
      return typeof payload.sub === 'string' ? payload.sub : null;
    } catch {
      return null;
    }
  }
}
