import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env';
import { IdentityModule } from '../identity';
import { ProfileModule } from '../profile';
import {
  FOCUS_REPOSITORY,
  REPORT_PROFILE,
  REPORT_READER,
  REPORT_REPOSITORY,
} from './application/ports';
import { ReportBook } from './application/report-book';
import { GeminiReportReader } from './infrastructure/gemini-report-reader';
import { PrismaFocusRepository } from './infrastructure/prisma-focus.repository';
import { PrismaReportRepository } from './infrastructure/prisma-report.repository';
import { ProfileReportFacts } from './infrastructure/profile-report-facts';
import { UnavailableReportReader } from './infrastructure/unavailable-report-reader';
import { ReportsController } from './interface/reports.controller';

@Module({
  imports: [IdentityModule, ProfileModule],
  controllers: [ReportsController],
  providers: [
    ReportBook,
    { provide: REPORT_REPOSITORY, useClass: PrismaReportRepository },
    { provide: FOCUS_REPOSITORY, useClass: PrismaFocusRepository },
    { provide: REPORT_PROFILE, useClass: ProfileReportFacts },
    {
      // No key means a Null Object: reading says it's off, typing values in still works.
      provide: REPORT_READER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.GEMINI_API_KEY ? new GeminiReportReader(config) : new UnavailableReportReader(),
    },
  ],
  exports: [ReportBook],
})
export class ReportsModule {}
