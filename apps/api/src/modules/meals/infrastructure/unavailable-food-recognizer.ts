import { Injectable } from '@nestjs/common';
import type { FoodRecognizer } from '../application/ports';
import { AiUnavailableError } from '../domain/errors';
import type { Recognition } from '../domain/recognition';

/**
 * Stands in when no AI key is configured (Null Object): every call refuses with the same
 * domain error, so typed meals fall back to the catalog parser and photo or voice explain
 * that they're off, without any caller checking for a key.
 */
@Injectable()
export class UnavailableFoodRecognizer implements FoodRecognizer {
  private off(): Promise<Recognition> {
    return Promise.reject(AiUnavailableError.off('Photo and voice logging are switched off'));
  }

  fromPhoto(): Promise<Recognition> {
    return this.off();
  }

  fromSpeech(): Promise<Recognition> {
    return this.off();
  }

  fromNames(): Promise<Recognition> {
    return this.off();
  }
}
