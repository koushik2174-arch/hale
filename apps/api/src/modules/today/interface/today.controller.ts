import { LocalDate, Today } from '@hale/contracts';
import { Controller, Get, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { CurrentUserId } from '../../identity';
import { GetToday } from '../application/get-today';

@Controller('today')
export class TodayController {
  constructor(private readonly getToday: GetToday) {}

  /** One call for the whole home view. `date` (optional) looks back at an earlier day. */
  @Get()
  async today(
    @CurrentUserId() userId: string,
    @Query('date', new ZodValidationPipe(LocalDate.optional())) date: string | undefined,
  ): Promise<Today> {
    const { diet: _diet, ...view } = await this.getToday.execute(userId, date ?? null);
    return Today.parse({
      ...view,
      meals: view.meals.map((meal) => ({ ...meal, loggedAt: meal.loggedAt.toISOString() })),
    });
  }
}
