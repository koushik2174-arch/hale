import { Inject, Injectable } from '@nestjs/common';
import { CARE_REPLY, careFor } from '../domain/care';
import type { CareKind } from '../domain/care';
import { ADVISOR, ASK_CONTEXT_SOURCE } from './ports';
import type { Advisor, AskContextSource } from './ports';

export interface Answer {
  answer: string;
  source: 'hale' | CareKind;
}

/** A question about food or the day, answered with the person's own numbers in mind. */
@Injectable()
export class AskHale {
  constructor(
    @Inject(ADVISOR) private readonly advisor: Advisor,
    @Inject(ASK_CONTEXT_SOURCE) private readonly contexts: AskContextSource,
  ) {}

  async execute(userId: string, question: string): Promise<Answer> {
    // Checked before any AI call: distress gets people, not a generated diet tip.
    const care = careFor(question);
    if (care) return { answer: CARE_REPLY[care], source: care };
    const context = await this.contexts.contextFor(userId);
    return { answer: await this.advisor.answer(question, context), source: 'hale' };
  }
}
