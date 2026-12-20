import { Injectable } from '@nestjs/common';
import { DailyTargets as DailyTargetsContract } from '@hale/contracts';
import type { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import type { PlanRepository, StoredPlan } from '../application/ports';
import { BodyProfile } from '../domain/body-profile';
import type { DailyTargets } from '../domain/daily-targets';

/** JSON columns are read back through the API's own schema: storage is a boundary too. */
const Explanation = DailyTargetsContract.shape.explanation;

const asDate = (localDate: string): Date => new Date(`${localDate}T00:00:00Z`);

@Injectable()
export class PrismaPlanRepository implements PlanRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCurrent(userId: string): Promise<StoredPlan | null> {
    const [row, target] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId } }),
      this.prisma.goalTarget.findFirst({ where: { userId }, orderBy: { effectiveFrom: 'desc' } }),
    ]);
    if (!row || !target) return null;

    const profile = BodyProfile.restore({
      goal: row.goal,
      why: row.why,
      sex: row.sex,
      birthYear: row.birthYear,
      heightCm: row.heightCm,
      weightKg: row.weightKg,
      targetWeightKg: row.targetWeightKg,
      pace: row.pace,
      activity: row.activity,
      diet: row.diet,
      timezone: row.timezone,
    });
    const targets: DailyTargets = {
      kcal: target.kcal,
      proteinG: target.proteinG,
      carbsG: target.carbsG,
      fatG: target.fatG,
      fiberG: target.fiberG,
      explanation: Explanation.parse(target.explanation),
    };
    return { profile, targets };
  }

  async save(
    userId: string,
    { profile, targets }: StoredPlan,
    effectiveFrom: string,
  ): Promise<void> {
    const answers = profile.props;
    const target = {
      kcal: targets.kcal,
      proteinG: targets.proteinG,
      carbsG: targets.carbsG,
      fatG: targets.fatG,
      fiberG: targets.fiberG,
      explanation: targets.explanation satisfies Prisma.InputJsonObject,
    };
    await this.prisma.$transaction(async (tx) => {
      await tx.profile.upsert({
        where: { userId },
        create: { userId, ...answers },
        update: answers,
      });
      // After a timezone change "today" can be earlier than the latest version; never write
      // behind it, or the edit would be hidden by the newer row.
      const latest = await tx.goalTarget.findFirst({
        where: { userId },
        orderBy: { effectiveFrom: 'desc' },
        select: { effectiveFrom: true },
      });
      const requested = asDate(effectiveFrom);
      const day = latest && latest.effectiveFrom > requested ? latest.effectiveFrom : requested;
      await tx.goalTarget.upsert({
        where: { userId_effectiveFrom: { userId, effectiveFrom: day } },
        create: { userId, effectiveFrom: day, ...target },
        update: target,
      });
    });
  }
}
