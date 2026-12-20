import { MealItem as MealItemContract } from '@hale/contracts';
import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../../generated/prisma/client';
import type { Meal as MealRow } from '../../../generated/prisma/client';
import { ConflictError } from '../../../shared/domain/domain-error';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import type { MealRepository } from '../application/ports';
import { totalsOf } from '../domain/meal-item';
import type { DayTotal, Meal, MealEntry } from '../domain/meal';

/** Items are stored as JSON and read back through the API's own schema. */
const StoredItems = z.array(MealItemContract);

/** Fingerprint of what was asked, so a reused key with a different meal is caught. */
const hashOf = (entry: MealEntry): string =>
  createHash('sha256')
    .update(JSON.stringify([entry.localDate, entry.slot, entry.source, itemsJson(entry.items)]))
    .digest('hex');

const asDate = (localDate: string): Date => new Date(`${localDate}T00:00:00Z`);

function toMeal(row: MealRow): Meal {
  return {
    id: row.id,
    localDate: row.localDate.toISOString().slice(0, 10),
    slot: row.slot,
    source: row.source,
    items: StoredItems.parse(row.items),
    totals: {
      kcal: row.kcal,
      proteinG: row.proteinG,
      carbsG: row.carbsG,
      fatG: row.fatG,
      fiberG: row.fiberG,
    },
    loggedAt: row.loggedAt,
  };
}

/** Exactly these fields are stored for each item, nothing a request happened to carry. */
function itemsJson(items: MealEntry['items']): Prisma.InputJsonArray {
  return items.map((item) => ({
    name: item.name,
    catalogId: item.catalogId,
    quantity: item.quantity,
    unit: item.unit,
    perUnit: {
      kcal: item.perUnit.kcal,
      proteinG: item.perUnit.proteinG,
      carbsG: item.perUnit.carbsG,
      fatG: item.perUnit.fatG,
      fiberG: item.perUnit.fiberG,
    },
    confidence: item.confidence,
    edited: item.edited,
  }));
}

function columns(entry: MealEntry) {
  return {
    localDate: asDate(entry.localDate),
    slot: entry.slot,
    source: entry.source,
    items: itemsJson(entry.items),
    ...totalsOf(entry.items),
  };
}

@Injectable()
export class PrismaMealRepository implements MealRepository {
  constructor(private readonly prisma: PrismaService) {}

  async add(userId: string, entry: MealEntry, idempotencyKey: string | null): Promise<Meal> {
    const requestHash = idempotencyKey === null ? null : hashOf(entry);
    try {
      return toMeal(
        await this.prisma.meal.create({
          data: { userId, idempotencyKey, requestHash, ...columns(entry) },
        }),
      );
    } catch (error) {
      // Same key again (a retry or double tap): hand back the meal from the first attempt.
      // The unique index makes concurrent attempts safe: exactly one insert wins.
      if (
        idempotencyKey !== null &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const first = await this.prisma.meal.findUnique({
          where: { userId_idempotencyKey: { userId, idempotencyKey } },
        });
        if (first && first.requestHash !== requestHash) {
          throw new ConflictError('That key was already used for a different meal');
        }
        if (first) return toMeal(first);
      }
      throw error;
    }
  }

  async find(userId: string, mealId: string): Promise<Meal | null> {
    const row = await this.prisma.meal.findFirst({ where: { id: mealId, userId } });
    return row ? toMeal(row) : null;
  }

  async replace(userId: string, mealId: string, entry: MealEntry): Promise<Meal | null> {
    const { count } = await this.prisma.meal.updateMany({
      where: { id: mealId, userId },
      data: columns(entry),
    });
    return count === 0 ? null : this.find(userId, mealId);
  }

  async remove(userId: string, mealId: string): Promise<boolean> {
    const { count } = await this.prisma.meal.deleteMany({ where: { id: mealId, userId } });
    return count > 0;
  }

  async listForDay(userId: string, localDate: string): Promise<Meal[]> {
    const rows = await this.prisma.meal.findMany({
      where: { userId, localDate: asDate(localDate) },
      orderBy: { loggedAt: 'asc' },
    });
    return rows.map(toMeal);
  }

  async totalsByDay(userId: string, from: string, to: string): Promise<DayTotal[]> {
    const rows = await this.prisma.meal.groupBy({
      by: ['localDate'],
      where: { userId, localDate: { gte: asDate(from), lte: asDate(to) } },
      _sum: { kcal: true, proteinG: true },
      _count: { _all: true },
      orderBy: { localDate: 'asc' },
    });
    return rows.map((row) => ({
      localDate: row.localDate.toISOString().slice(0, 10),
      kcal: row._sum.kcal ?? 0,
      proteinG: Math.round((row._sum.proteinG ?? 0) * 10) / 10,
      meals: row._count._all,
    }));
  }
}
