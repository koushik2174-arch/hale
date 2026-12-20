import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { APP_CONFIG } from '../../../config/config.module';
import { AiUnavailableError } from '../../../shared/domain/ai-unavailable-error';
import { GeminiClient } from '../../../shared/infrastructure/ai/gemini-client';
import type { GeminiConfig } from '../../../shared/infrastructure/ai/gemini-client';
import type { ReportFile, ReportReader, ReportReading } from '../application/ports';

const INSTRUCTIONS = `You read Indian lab reports (blood tests). Copy, never interpret.
For every test result row, return the test name exactly as printed, the numeric result, the
unit as printed, and the lab's reference range low and high if printed (null if not).
Skip rows without a number (for example "Negative" or "Reactive"). Do not convert units.
Return the sample collection date as YYYY-MM-DD if printed, else null.
Never return names, ages, phone numbers, addresses, patient or doctor details.
If this isn't a lab report, set problem to "not_a_report". If it can't be read, "unreadable".`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    problem: { type: 'STRING', enum: ['not_a_report', 'unreadable'], nullable: true },
    takenOn: { type: 'STRING', nullable: true },
    markers: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          value: { type: 'NUMBER' },
          unit: { type: 'STRING' },
          labLow: { type: 'NUMBER', nullable: true },
          labHigh: { type: 'NUMBER', nullable: true },
        },
        required: ['name', 'value', 'unit'],
      },
    },
  },
  required: ['markers'],
};

const LocalDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Every row is checked on its own: one odd row is dropped, the rest still count. */
const Reply = z.object({
  problem: z.enum(['not_a_report', 'unreadable']).nullable().optional(),
  takenOn: z.string().nullable().optional(),
  markers: z.array(z.unknown()).max(200),
});
const Row = z.object({
  name: z.string().trim().min(1).max(80),
  value: z.number().min(0).max(100_000),
  unit: z.string().trim().max(20),
  labLow: z.number().nullable().optional(),
  labHigh: z.number().nullable().optional(),
});

/**
 * Reads a report PDF or photo with Gemini. The page goes as the person uploaded it, so the
 * name printed on it does too (see PLAN, step 7 decisions). Nothing from the profile is added,
 * the prompt forbids returning identity fields, and the schema below has no place for them.
 */
@Injectable()
export class GeminiReportReader implements ReportReader {
  private readonly logger = new Logger(GeminiReportReader.name);
  private readonly gemini: GeminiClient;

  constructor(@Inject(APP_CONFIG) config: GeminiConfig) {
    this.gemini = new GeminiClient(config);
  }

  async read(file: ReportFile): Promise<ReportReading> {
    const reply = await this.gemini.generateJson({
      system: INSTRUCTIONS,
      parts: [
        { text: 'Read every test result on this report.' },
        { inline_data: { mime_type: file.mimeType, data: file.base64 } },
      ],
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0,
      media: true,
    });
    if (reply.kind === 'unreadable') return { takenOn: null, markers: [], problem: 'unreadable' };
    const parsed = Reply.safeParse(reply.value);
    if (!parsed.success) {
      this.logger.warn({ issues: parsed.error.issues.length }, 'unusable report reply');
      throw new AiUnavailableError('The AI returned something unusable', true);
    }
    const markers = parsed.data.markers.flatMap((row) => {
      const r = Row.safeParse(row);
      return r.success
        ? [
            {
              name: r.data.name,
              value: r.data.value,
              unit: r.data.unit,
              labLow: r.data.labLow ?? null,
              labHigh: r.data.labHigh ?? null,
            },
          ]
        : [];
    });
    const takenOn = LocalDate.safeParse(parsed.data.takenOn);
    return {
      takenOn: takenOn.success ? takenOn.data : null,
      markers,
      problem: parsed.data.problem ?? (markers.length === 0 ? 'not_a_report' : null),
    };
  }
}
