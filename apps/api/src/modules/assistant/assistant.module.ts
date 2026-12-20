import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env';
import { IdentityModule } from '../identity';
import { TodayModule } from '../today';
import { AskHale } from './application/ask-hale';
import { ADVISOR, ASK_CONTEXT_SOURCE } from './application/ports';
import { GeminiAdvisor } from './infrastructure/gemini-advisor';
import { TodayContextSource } from './infrastructure/today-context-source';
import { UnavailableAdvisor } from './infrastructure/unavailable-advisor';
import { AskController } from './interface/ask.controller';

@Module({
  imports: [IdentityModule, TodayModule],
  controllers: [AskController],
  providers: [
    AskHale,
    { provide: ASK_CONTEXT_SOURCE, useClass: TodayContextSource },
    {
      // Chosen once from config, as for meals: no key means a Null Object, not a branch.
      provide: ADVISOR,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.GEMINI_API_KEY ? new GeminiAdvisor(config) : new UnavailableAdvisor(),
    },
  ],
})
export class AssistantModule {}
