import { Injectable } from '@nestjs/common';
import { AiUnavailableError } from '../../../shared/domain/ai-unavailable-error';
import type { ReportReader, ReportReading } from '../application/ports';

/** With no AI key, reading says it's off (Null Object); typing values in still works. */
@Injectable()
export class UnavailableReportReader implements ReportReader {
  read(): Promise<ReportReading> {
    return Promise.reject(AiUnavailableError.off('Report reading is switched off'));
  }
}
