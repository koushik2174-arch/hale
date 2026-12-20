import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { APP_CONFIG } from '../../../config/config.module';
import { GeminiClient } from '../../../shared/infrastructure/ai/gemini-client';
import type { GeminiConfig, GeminiPart } from '../../../shared/infrastructure/ai/gemini-client';
import type { FoodRecognizer, MediaInput } from '../application/ports';
import { AiUnavailableError } from '../domain/errors';
import { PORTION_UNITS } from '../domain/food-catalog';
import type { Recognition } from '../domain/recognition';

/** What the model must return; anything else is rejected (and retried by the decorator). */
const ModelReply = z.object({
  problem: z.enum(['not_food', 'unclear', 'nothing_heard']).nullable(),
  transcript: z.string().max(500).nullable(),
  foods: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        quantity: z.number().positive().max(50),
        unit: z.enum(PORTION_UNITS),
        confidence: z.enum(['high', 'medium', 'low']),
        estimate: z.object({
          kcal: z.number().min(0).max(3000),
          proteinG: z.number().min(0).max(300),
          carbsG: z.number().min(0).max(500),
          fatG: z.number().min(0).max(300),
          fiberG: z.number().min(0).max(100),
        }),
      }),
    )
    .max(15),
  question: z
    .object({
      text: z.string().max(120),
      options: z
        .array(z.object({ label: z.string().max(30), addKcal: z.number().min(0).max(500) }))
        .min(2)
        .max(4),
    })
    .nullable(),
});
type ModelReply = z.infer<typeof ModelReply>;

/** Gemini's response schema (OpenAPI subset), mirroring ModelReply. */
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    problem: { type: 'STRING', enum: ['not_food', 'unclear', 'nothing_heard'], nullable: true },
    transcript: { type: 'STRING', nullable: true },
    foods: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          quantity: { type: 'NUMBER' },
          unit: { type: 'STRING', enum: [...PORTION_UNITS] },
          confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
          estimate: {
            type: 'OBJECT',
            properties: {
              kcal: { type: 'NUMBER' },
              proteinG: { type: 'NUMBER' },
              carbsG: { type: 'NUMBER' },
              fatG: { type: 'NUMBER' },
              fiberG: { type: 'NUMBER' },
            },
            required: ['kcal', 'proteinG', 'carbsG', 'fatG', 'fiberG'],
          },
        },
        required: ['name', 'quantity', 'unit', 'confidence', 'estimate'],
      },
    },
    question: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        text: { type: 'STRING' },
        options: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: { label: { type: 'STRING' }, addKcal: { type: 'NUMBER' } },
            required: ['label', 'addKcal'],
          },
        },
      },
      required: ['text', 'options'],
    },
  },
  required: ['problem', 'transcript', 'foods', 'question'],
} as const;

const INSTRUCTIONS = `You identify food in meals eaten in India, at home or outside.
List every distinct food with a realistic household portion: roti and idli as "piece", dal, sabzi,
rice and curries as "katori" (about 150 ml), biryani and poha as "plate", tea as "cup".
Use common names ("Roti", "Dal", "Bhindi sabzi", "Paneer butter masala").
For each food give your per-unit nutrition estimate and how confident you are about what it is
and how much there is.
Ask at most one question, only when the answer changes calories by 50 kcal or more and you can't
tell (e.g. "Ghee on the roti?" with options and the kcal each adds). Otherwise question is null.
If there is no food, set problem to "not_food"; if it is too dark or blurry to tell, "unclear".
Never guess about people, places or anything other than the food.`;

/**
 * Food recognition with Gemini's REST API (no SDK: one fetch keeps the bundle and the surface
 * small). Only media and food words are sent; never names, phone numbers or profile data.
 */
@Injectable()
export class GeminiFoodRecognizer implements FoodRecognizer {
  private readonly logger = new Logger(GeminiFoodRecognizer.name);

  private readonly gemini: GeminiClient;

  constructor(@Inject(APP_CONFIG) config: GeminiConfig) {
    this.gemini = new GeminiClient(config);
  }

  fromPhoto(photo: MediaInput): Promise<Recognition> {
    return this.recognize(true, [
      { text: 'What food is in this photo?' },
      { inline_data: { mime_type: photo.mimeType, data: photo.base64 } },
    ]);
  }

  fromSpeech(audio: MediaInput): Promise<Recognition> {
    return this.recognize(true, [
      {
        text: 'Transcribe what the person says they ate (English, Hindi or Hinglish; write the transcript in Latin script), then list the foods. If nothing was said, set problem to "nothing_heard".',
      },
      { inline_data: { mime_type: audio.mimeType, data: audio.base64 } },
    ]);
  }

  fromNames(names: readonly string[]): Promise<Recognition> {
    return this.recognize(false, [
      {
        text: `Give one item per food, 1 unit each unless a number is stated: ${names.join('; ')}`,
      },
    ]);
  }

  /** `media`: a 400 can then mean the photo or recording itself couldn't be read. */
  private async recognize(media: boolean, parts: GeminiPart[]): Promise<Recognition> {
    const reply = await this.gemini.generateJson({
      system: INSTRUCTIONS,
      parts,
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.2,
      media,
    });
    if (reply.kind === 'unreadable') {
      return { foods: [], question: null, problem: 'unclear', transcript: null };
    }
    const parsed = ModelReply.safeParse(reply.value);
    if (parsed.success) return toRecognition(parsed.data);
    this.logger.warn({ issues: parsed.error.issues.length }, 'unusable model reply');
    throw new AiUnavailableError('The AI returned something unusable', true);
  }
}

function toRecognition(reply: ModelReply): Recognition {
  return {
    problem: reply.problem,
    transcript: reply.transcript,
    question: reply.question,
    foods: reply.foods.map((food) => ({
      name: food.name,
      quantity: food.quantity,
      unit: food.unit,
      estimatedPerUnit: food.estimate,
      confidence: food.confidence,
    })),
  };
}
