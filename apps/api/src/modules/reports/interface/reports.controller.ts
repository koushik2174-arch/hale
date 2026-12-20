import {
  ActiveFocus,
  ReadReportRequest,
  Report,
  ReportReading,
  ReportSummary,
  SaveReportRequest,
  SetFocusRequest,
} from '@hale/contracts';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { CurrentUserId } from '../../identity';
import { ReportBook } from '../application/report-book';
import type { ActiveFocus as Focus } from '../application/ports';

const focusOut = (areas: Focus[]) =>
  areas.map((area) => ActiveFocus.parse({ ...area, since: area.since.toISOString() }));

@Controller()
export class ReportsController {
  constructor(private readonly book: ReportBook) {}

  /** Reads a report without saving it: the person confirms the values first. */
  @Post('reports/read')
  @HttpCode(200)
  // Each read sends a whole report to the AI's free quota.
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  async read(
    @Body(new ZodValidationPipe(ReadReportRequest)) body: ReadReportRequest,
  ): Promise<ReportReading> {
    return ReportReading.parse(
      await this.book.read({ base64: body.fileBase64, mimeType: body.mimeType }),
    );
  }

  @Post('reports')
  async save(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(SaveReportRequest)) body: SaveReportRequest,
  ): Promise<Report> {
    return Report.parse(await this.book.save(userId, body.takenOn, body.markers));
  }

  @Get('reports')
  async list(@CurrentUserId() userId: string): Promise<ReportSummary[]> {
    return (await this.book.summaries(userId)).map((summary) => ReportSummary.parse(summary));
  }

  @Get('reports/:id')
  async get(@CurrentUserId() userId: string, @Param('id') id: string): Promise<Report> {
    return Report.parse(await this.book.get(userId, id));
  }

  @Delete('reports/:id')
  @HttpCode(204)
  async remove(@CurrentUserId() userId: string, @Param('id') id: string): Promise<void> {
    await this.book.remove(userId, id);
  }

  @Get('focus')
  async focus(@CurrentUserId() userId: string): Promise<ActiveFocus[]> {
    return focusOut(await this.book.activeFocus(userId));
  }

  @Put('focus')
  async setFocus(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(SetFocusRequest)) body: SetFocusRequest,
  ): Promise<ActiveFocus[]> {
    return focusOut(await this.book.setFocus(userId, body.areas));
  }
}
