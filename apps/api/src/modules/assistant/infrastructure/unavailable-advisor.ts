import { Injectable } from '@nestjs/common';
import { AiUnavailableError } from '../../../shared/domain/ai-unavailable-error';
import type { Advisor } from '../application/ports';

/** With no AI key, Ask explains that it's resting (Null Object); the care reply still works. */
@Injectable()
export class UnavailableAdvisor implements Advisor {
  answer(): Promise<string> {
    return Promise.reject(AiUnavailableError.off('Ask is switched off'));
  }
}
