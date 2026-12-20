import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../../shared/application/clock';
import type { Clock } from '../../../shared/application/clock';
import { NotFoundError, RuleViolationError } from '../../../shared/domain/domain-error';
import { addDays, localDateIn } from '../../../shared/domain/local-date';
import { MAX_DAYS_BACK } from '../../meals';
import type { Meal, MealSlot } from '../../meals';
import { briefFor } from '../domain/brief';
import type { Brief } from '../domain/brief';
import { hourIn } from '../domain/local-time';
import { STREAK_WINDOW_DAYS, streakOn } from '../domain/streak';
import type { Streak } from '../domain/streak';
import { FOCUS_SOURCE, MEAL_HISTORY, PLAN_SOURCE } from './ports';
import type { FocusSource, MealHistory, PlanSource, TodayFocus, TodayPlan } from './ports';

export interface TodayView {
  localDate: string;
  isToday: boolean;
  name: string;
  targets: TodayPlan['targets'];
  eaten: { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };
  meals: Meal[];
  week: { localDate: string; kcal: number; logged: boolean }[];
  streak: Streak;
  brief: Brief;
  /** Report focus areas with what's been eaten against each. */
  focus: (Omit<TodayFocus, 'nutrient'> & { eatenG: number })[];
  /** Hour of the day on the person's own clock, so the greeting matches the brief. */
  hour: number;
  /** For the assistant's context; the HTTP view leaves it out. */
  diet: TodayPlan['diet'];
}

/** Today can look back as far as meals can be logged. */
const LOOK_BACK_DAYS = MAX_DAYS_BACK;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** The whole home view for one day: targets, what was eaten, the streak and one brief. */
@Injectable()
export class GetToday {
  constructor(
    @Inject(PLAN_SOURCE) private readonly plans: PlanSource,
    @Inject(MEAL_HISTORY) private readonly mealLog: MealHistory,
    @Inject(FOCUS_SOURCE) private readonly focus: FocusSource,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, requestedDate: string | null): Promise<TodayView> {
    const plan = await this.plans.planOf(userId);
    if (!plan) throw new NotFoundError('No plan yet. Finish onboarding first');

    const now = this.clock.now();
    const today = localDateIn(plan.timezone, now);
    const localDate = requestedDate ?? today;
    if (localDate > today || localDate < addDays(today, -LOOK_BACK_DAYS)) {
      throw new RuleViolationError('Today shows the last 30 days', {
        date: 'Pick a day in the last 30 days',
      });
    }

    const [meals, days, focus] = await Promise.all([
      this.mealLog.forDay(userId, localDate),
      this.mealLog.totalsByDay(userId, addDays(today, -STREAK_WINDOW_DAYS), today),
      this.focus.focusFor(userId, plan.targets.kcal),
    ]);
    const byDate = new Map(days.map((d) => [d.localDate, d]));
    const eaten = meals.reduce(
      (sum, meal) => ({
        kcal: sum.kcal + meal.totals.kcal,
        proteinG: round1(sum.proteinG + meal.totals.proteinG),
        carbsG: round1(sum.carbsG + meal.totals.carbsG),
        fatG: round1(sum.fatG + meal.totals.fatG),
        fiberG: round1(sum.fiberG + meal.totals.fiberG),
      }),
      { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 },
    );

    const isToday = localDate === today;
    const hour = hourIn(now, plan.timezone);
    return {
      localDate,
      isToday,
      name: plan.name,
      targets: plan.targets,
      eaten,
      meals,
      week: Array.from({ length: 7 }, (_, i) => {
        const date = addDays(localDate, i - 6);
        const day = byDate.get(date);
        return { localDate: date, kcal: day?.kcal ?? 0, logged: day !== undefined };
      }),
      hour,
      diet: plan.diet,
      focus: focus.map(({ nutrient, ...area }) => ({ ...area, eatenG: eaten[nutrient] })),
      streak: streakOn(today, new Set(byDate.keys())),
      brief: briefFor({
        isToday,
        hour,
        targets: plan.targets,
        eaten,
        slotsLogged: new Set<MealSlot>(meals.map((m) => m.slot)),
        diet: plan.diet,
      }),
    };
  }
}
