import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env';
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

const GeminiResponse = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }),
      }),
    )
    .min(1),
});

/** The provider couldn't read the media: shown to the person as "unclear", not an outage. */
const UNREADABLE = Symbol('UNREADABLE');

/** Only the error reason is read from a 400 body; the body itself is never logged. */
const GeminiError = z.object({
  error: z.object({
    details: z.array(z.object({ reason: z.string().optional() })).optional(),
  }),
});

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

/**
 * Food recognition with Gemini's REST API (no SDK: one fetch keeps the bundle and the surface
 * small). Only media and food words are sent; never names, phone numbers or profile data.
 */
@Injectable()
export class GeminiFoodRecognizer implements FoodRecognizer {
  private readonly logger = new Logger(GeminiFoodRecognizer.name);

  constructor(
    @Inject(APP_CONFIG)
    private readonly config: Pick<AppConfig, 'GEMINI_API_KEY' | 'GEMINI_MODEL' | 'AI_TIMEOUT_MS'>,
  ) {}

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
  private async recognize(media: boolean, parts: Part[]): Promise<Recognition> {
    const reply = await this.call(media, parts);
    if (reply === UNREADABLE) {
      return { foods: [], question: null, problem: 'unclear', transcript: null };
    }
    const parsed = ModelReply.safeParse(reply);
    if (parsed.success) return toRecognition(parsed.data);
    this.logger.warn({ issues: parsed.error.issues.length }, 'unusable model reply');
    throw new AiUnavailableError('The AI returned something unusable', true);
  }

  private async call(media: boolean, parts: Part[]): Promise<unknown> {
    // The key may be unset only in the Null Object's place; never sent empty.
    if (!this.config.GEMINI_API_KEY) throw new AiUnavailableError('No AI key is configured');
    const { GEMINI_API_KEY, GEMINI_MODEL, AI_TIMEOUT_MS } = this.config;
    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
              responseSchema: RESPONSE_SCHEMA,
            },
          }),
          signal: AbortSignal.timeout(AI_TIMEOUT_MS),
        },
      );
    } catch (error) {
      this.logger.warn({ err: error }, 'AI request failed');
      throw new AiUnavailableError('The AI did not answer in time');
    }
    if (!response.ok) {
      // Log the status only: error bodies can echo the request.
      this.logger.warn({ status: response.status }, 'AI request rejected');
      // A 400 on media means the photo or recording couldn't be read, unless the key is bad.
      if (response.status === 400 && media && !(await isKeyProblem(response))) return UNREADABLE;
      if (response.status === 429) throw new AiUnavailableError('The AI is busy right now', true);
      throw new AiUnavailableError('The AI is unavailable');
    }
    const body = GeminiResponse.safeParse(await response.json().catch(() => null));
    const text = body.success ? body.data.candidates[0]?.content.parts[0]?.text : undefined;
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }
}

async function isKeyProblem(response: Response): Promise<boolean> {
  const body = GeminiError.safeParse(await response.json().catch(() => null));
  return (
    body.success && (body.data.error.details ?? []).some((d) => d.reason === 'API_KEY_INVALID')
  );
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
