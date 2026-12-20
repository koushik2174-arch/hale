import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import type { ActiveFocus, FocusRepository } from '../application/ports';
import { z } from 'zod';
import { BIOMARKER_IDS } from '../domain/biomarkers';
import type { BiomarkerId, FocusId } from '../domain/biomarkers';

@Injectable()
export class PrismaFocusRepository implements FocusRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<ActiveFocus[]> {
    const rows = await this.prisma.focusArea.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    // Markers are stored by id; one the catalog no longer knows drops out rather than lying.
    return rows.flatMap((row) => {
      const marker = z.enum(BIOMARKER_IDS).safeParse(row.marker);
      return marker.success ? [{ id: row.focus, marker: marker.data, since: row.createdAt }] : [];
    });
  }

  /** The whole set at once, in one transaction: accepting a focus never half-applies. */
  async replace(
    userId: string,
    areas: readonly { id: FocusId; marker: BiomarkerId }[],
  ): Promise<ActiveFocus[]> {
    await this.prisma.$transaction([
      this.prisma.focusArea.deleteMany({
        where: { userId, focus: { notIn: areas.map((a) => a.id) } },
      }),
      ...areas.map((area) =>
        this.prisma.focusArea.upsert({
          where: { userId_focus: { userId, focus: area.id } },
          create: { userId, focus: area.id, marker: area.marker },
          update: {},
        }),
      ),
    ]);
    return this.list(userId);
  }
}
