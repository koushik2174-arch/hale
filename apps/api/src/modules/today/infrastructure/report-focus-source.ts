import { Injectable } from '@nestjs/common';
import { focusTarget, ReportBook } from '../../reports';
import type { FocusSource, TodayFocus } from '../application/ports';

/** Adapter over the reports module's public use case. */
@Injectable()
export class ReportFocusSource implements FocusSource {
  constructor(private readonly book: ReportBook) {}

  async focusFor(userId: string, kcalTarget: number): Promise<TodayFocus[]> {
    const areas = await this.book.activeFocus(userId);
    return areas.map((area) => {
      const target = focusTarget(area.id, kcalTarget);
      return {
        id: area.id,
        marker: area.marker,
        kind: target.kind,
        grams: target.grams,
        nutrient: target.nutrient,
      };
    });
  }
}
