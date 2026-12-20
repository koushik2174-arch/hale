import { Logger } from '@nestjs/common';
import { z } from 'zod';
import type { AppConfig } from '../../../config/env';
import { AiUnavailableError } from '../../domain/ai-unavailable-error';

export type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };

export type GeminiConfig = Pick<AppConfig, 'GEMINI_API_KEY' | 'GEMINI_MODEL' | 'AI_TIMEOUT_MS'>;

export interface GeminiRequest {
  system: string;
  parts: GeminiPart[];
  /** Gemini's OpenAPI-subset schema for the reply. */
  responseSchema: object;
  temperature: number;
  /** The parts carry media: a 400 can then mean the media itself couldn't be read. */
  media: boolean;
}

/** Parsed JSON from the model, or a sign that the media couldn't be read. */
export type GeminiReply = { kind: 'json'; value: unknown } | { kind: 'unreadable' };

const GeminiResponse = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }),
      }),
    )
    .min(1),
});

/** Only the error reason is read from a 400 body; the body itself is never logged. */
const GeminiError = z.object({
  error: z.object({
    details: z.array(z.object({ reason: z.string().optional() })).optional(),
  }),
});

/**
 * One fetch to Gemini's REST API (no SDK: keeps the surface small). Owns the key header, the
 * timeout and the mapping of failures to AiUnavailableError; callers own prompts and schemas.
 */
export class GeminiClient {
  private readonly logger = new Logger(GeminiClient.name);

  constructor(private readonly config: GeminiConfig) {}

  async generateJson(request: GeminiRequest): Promise<GeminiReply> {
    const { GEMINI_API_KEY, GEMINI_MODEL, AI_TIMEOUT_MS } = this.config;
    // Never sent empty: without a key the app uses a Null Object instead of this client.
    if (!GEMINI_API_KEY) throw AiUnavailableError.off('No AI key is configured');
    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: request.system }] },
            contents: [{ role: 'user', parts: request.parts }],
            generationConfig: {
              temperature: request.temperature,
              responseMimeType: 'application/json',
              responseSchema: request.responseSchema,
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
      if (response.status === 400 && request.media && !(await isKeyProblem(response))) {
        return { kind: 'unreadable' };
      }
      if (response.status === 429) throw new AiUnavailableError('The AI is busy right now', true);
      throw new AiUnavailableError('The AI is unavailable');
    }
    const body = GeminiResponse.safeParse(await response.json().catch(() => null));
    const text = body.success ? body.data.candidates[0]?.content.parts[0]?.text : undefined;
    return { kind: 'json', value: text ? parseJson(text) : null };
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function isKeyProblem(response: Response): Promise<boolean> {
  const body = GeminiError.safeParse(await response.json().catch(() => null));
  return (
    body.success && (body.data.error.details ?? []).some((d) => d.reason === 'API_KEY_INVALID')
  );
}
