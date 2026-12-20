import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import type { ReportRepository, SavedReport } from '../application/ports';
import { BIOMARKER_IDS, FOCUS_IDS } from '../domain/biomarkers';
import type { MarkerResult } from '../domain/report';

/** Stored results are read back through a schema: a bad row is skipped, never trusted. */
const StoredResult = z.object({
  markerId: z.enum(BIOMARKER_IDS).nullable(),
  name: z.string(),
  value: z.number(),
  unit: z.string(),
  status: z.enum(['low', 'in_range', 'high', 'unknown']),
  critical: z.boolean(),
  range: z.object({ low: z.number().nullable(), high: z.number().nullable() }).nullable(),
  focus: z.array(z.enum(FOCUS_IDS)),
});

const asDate = (localDate: string): Date => new Date(`${localDate}T00:00:00Z`);

@Injectable()
export class PrismaReportRepository implements ReportRepository {
  private readonly logger = new Logger(PrismaReportRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async add(userId: string, takenOn: string, results: MarkerResult[]): Promise<SavedReport> {
    const row = await this.prisma.labReport.create({
      data: { userId, takenOn: asDate(takenOn), results: resultsJson(results) },
    });
    return this.toReport(row);
  }

  async list(userId: string, limit: number): Promise<SavedReport[]> {
    const rows = await this.prisma.labReport.findMany({
      where: { userId },
      orderBy: [{ takenOn: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
    return rows.map((row) => this.toReport(row));
  }

  async find(userId: string, reportId: string): Promise<SavedReport | null> {
    if (!z.uuid().safeParse(reportId).success) return null;
    const row = await this.prisma.labReport.findFirst({ where: { id: reportId, userId } });
    return row ? this.toReport(row) : null;
  }

  async remove(userId: string, reportId: string): Promise<boolean> {
    if (!z.uuid().safeParse(reportId).success) return false;
    const { count } = await this.prisma.labReport.deleteMany({ where: { id: reportId, userId } });
    return count > 0;
  }

  private toReport(row: {
    id: string;
    takenOn: Date;
    createdAt: Date;
    results: Prisma.JsonValue;
  }): SavedReport {
    const parsed = z.array(z.unknown()).safeParse(row.results);
    const results = (parsed.success ? parsed.data : []).flatMap((item) => {
      const result = StoredResult.safeParse(item);
      if (!result.success) this.logger.warn({ reportId: row.id }, 'skipped an unreadable result');
      return result.success ? [result.data] : [];
    });
    return {
      id: row.id,
      takenOn: row.takenOn.toISOString().slice(0, 10),
      createdAt: row.createdAt,
      results,
    };
  }
}

function resultsJson(results: readonly MarkerResult[]): Prisma.InputJsonArray {
  return results.map((r) => ({
    markerId: r.markerId,
    name: r.name,
    value: r.value,
    unit: r.unit,
    status: r.status,
    critical: r.critical,
    range: r.range ? { low: r.range.low, high: r.range.high } : null,
    focus: [...r.focus],
  }));
}
