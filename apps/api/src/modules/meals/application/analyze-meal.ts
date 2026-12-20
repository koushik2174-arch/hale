import { Inject, Injectable, Logger } from '@nestjs/common';
import { matchText, matchToCatalog } from '../domain/catalog-matcher';
import { AiUnavailableError } from '../domain/errors';
import type { MealItem } from '../domain/meal-item';
import type { ClarifyingQuestion, Recognition, RecognitionProblem } from '../domain/recognition';
import { FOOD_RECOGNIZER } from './ports';
import type { FoodRecognizer, MediaInput } from './ports';

export type AnalyzeInput =
  | { kind: 'text'; text: string; estimateUnknown: boolean }
  | { kind: 'photo'; photo: MediaInput }
  | { kind: 'voice'; audio: MediaInput };

export interface MealDraft {
  items: MealItem[];
  transcript: string | null;
  question: ClarifyingQuestion | null;
  problem: RecognitionProblem | null;
  unmatched: string[];
}

/** A draft never holds more than a meal can: the contract's limits, enforced here. */
const MAX_ITEMS = 20;

/**
 * Photo, voice or text in; an editable draft out. Nothing is saved: the person confirms first.
 * Typed meals are read by the catalog parser. Words it doesn't know reach the AI only when the
 * person asks for an estimate, and only if they look like food. Without an AI, text still works.
 */
@Injectable()
export class AnalyzeMeal {
  private readonly logger = new Logger(AnalyzeMeal.name);

  constructor(@Inject(FOOD_RECOGNIZER) private readonly recognizer: FoodRecognizer) {}

  async execute(input: AnalyzeInput): Promise<MealDraft> {
    if (input.kind === 'text') return this.fromText(input.text, input.estimateUnknown);
    const recognition =
      input.kind === 'photo'
        ? await this.recognizer.fromPhoto(input.photo)
        : await this.recognizer.fromSpeech(input.audio);
    return this.toDraft(recognition);
  }

  private async fromText(text: string, estimateUnknown: boolean): Promise<MealDraft> {
    const parsed = matchText(text);
    const draft = {
      items: parsed.items,
      unmatched: parsed.unmatched,
      transcript: null,
      question: null,
      problem: null,
    };
    if (!estimateUnknown || parsed.askable.length === 0) return capped(draft);
    try {
      const extra = matchToCatalog((await this.recognizer.fromNames(parsed.askable)).foods);
      const resolved = new Set(parsed.askable.filter((name) => !extra.unmatched.includes(name)));
      return capped({
        ...draft,
        items: [...parsed.items, ...extra.items],
        unmatched: parsed.unmatched.filter((name) => !resolved.has(name)),
      });
    } catch (error) {
      // The parsed part is still useful; the unknown words stay for the person to fix.
      if (!(error instanceof AiUnavailableError)) throw error;
      this.logger.warn({ reason: error.message }, 'estimating unmatched foods failed');
      return capped(draft);
    }
  }

  private toDraft(recognition: Recognition): MealDraft {
    const { items, unmatched } = matchToCatalog(recognition.foods);
    const problem =
      recognition.problem ?? (items.length === 0 && unmatched.length === 0 ? 'unclear' : null);
    return capped({
      items,
      unmatched,
      transcript: recognition.transcript,
      question: recognition.question,
      problem,
    });
  }
}

function capped(draft: MealDraft): MealDraft {
  return {
    ...draft,
    items: draft.items.slice(0, MAX_ITEMS),
    unmatched: draft.unmatched.slice(0, MAX_ITEMS),
  };
}
