import { Injectable } from '@nestjs/common';
import type { IdentityVerifier } from '../application/ports';

/**
 * Deliberate product choice for this build: the number is an identity, not a password, so no
 * OTP is sent. Swap in an SMS verifier in identity.module.ts to add real verification.
 */
@Injectable()
export class NoOtpVerifier implements IdentityVerifier {
  verify(): Promise<boolean> {
    return Promise.resolve(true);
  }
}
