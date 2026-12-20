import { AnalyzeMealRequest, LocalDate, LogMealRequest, MealDraft } from '@hale/contracts';
import type { Meal as MealContract } from '@hale/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RuleViolationError } from '../../../shared/domain/domain-error';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { CurrentUserId } from '../../identity';
import { AnalyzeMeal } from '../application/analyze-meal';
import type { AnalyzeInput } from '../application/analyze-meal';
import { MealLog } from '../application/meal-log';
import type { Meal } from '../domain/meal';

const IDEMPOTENCY_KEY = /^[\w-]{8,64}$/;

function toContract(meal: Meal): MealContract {
  return { ...meal, loggedAt: meal.loggedAt.toISOString() };
}

function toAnalyzeInput(body: AnalyzeMealRequest): AnalyzeInput {
  switch (body.kind) {
    case 'text':
      return { kind: 'text', text: body.text, estimateUnknown: body.estimateUnknown };
    case 'photo':
      return { kind: 'photo', photo: { base64: body.imageBase64, mimeType: body.mimeType } };
    case 'voice':
      return { kind: 'voice', audio: { base64: body.audioBase64, mimeType: body.mimeType } };
  }
}

@Controller('meals')
export class MealsController {
  constructor(
    private readonly analyzeMeal: AnalyzeMeal,
    private readonly mealLog: MealLog,
  ) {}

  /** Photo, voice or text in; an editable draft out. Saves nothing. */
  @Post('analyze')
  @HttpCode(200)
  // Each call can reach the AI's free quota; 20 a minute is far above a person's pace.
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async analyze(
    @Body(new ZodValidationPipe(AnalyzeMealRequest)) body: AnalyzeMealRequest,
  ): Promise<MealDraft> {
    return MealDraft.parse(await this.analyzeMeal.execute(toAnalyzeInput(body)));
  }

  @Post()
  async log(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(LogMealRequest)) body: LogMealRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ): Promise<MealContract> {
    if (idempotencyKey !== undefined && !IDEMPOTENCY_KEY.test(idempotencyKey)) {
      throw new RuleViolationError('Idempotency-Key must be 8 to 64 letters, digits, - or _');
    }
    return toContract(await this.mealLog.log(userId, body, idempotencyKey ?? null));
  }

  @Get()
  async forDay(
    @CurrentUserId() userId: string,
    @Query('date', new ZodValidationPipe(LocalDate)) date: string,
  ): Promise<MealContract[]> {
    return (await this.mealLog.forDay(userId, date)).map(toContract);
  }

  @Put(':id')
  async edit(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(LogMealRequest)) body: LogMealRequest,
  ): Promise<MealContract> {
    return toContract(await this.mealLog.edit(userId, id, body));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.mealLog.remove(userId, id);
  }
}
