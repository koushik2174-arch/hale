import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { GetMyPlan } from '../../profile';
import type { ReportProfile } from '../application/ports';
import type { Sex } from '../domain/biomarkers';

/** Adapter over the profile module's public use case. */
@Injectable()
export class ProfileReportFacts implements ReportProfile {
  constructor(private readonly getMyPlan: GetMyPlan) {}

  async sexOf(userId: string): Promise<Sex | null> {
    try {
      return (await this.getMyPlan.execute(userId)).profile.props.sex;
    } catch (error) {
      if (error instanceof NotFoundError) return null;
      throw error;
    }
  }
}
