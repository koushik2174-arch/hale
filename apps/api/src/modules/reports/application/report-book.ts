import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../../shared/application/clock';
import type { Clock } from '../../../shared/application/clock';
import {
  ConflictError,
  NotFoundError,
  RuleViolationError,
} from '../../../shared/domain/domain-error';
import { addDays, localDateIn } from '../../../shared/domain/local-date';
import { findBiomarker } from '../domain/biomarkers';
import type { BiomarkerId, FocusId } from '../domain/biomarkers';
import { MAX_MARKERS, readMarkers, suggestedFocus } from '../domain/report';
import type { MarkerResult, PrintedMarker } from '../domain/report';
import { FOCUS_REPOSITORY, REPORT_PROFILE, REPORT_READER, REPORT_REPOSITORY } from './ports';
import type {
  ActiveFocus,
  FocusRepository,
  ReportFile,
  ReportProfile,
  ReportReader,
  ReportReading,
  ReportRepository,
  SavedReport,
} from './ports';

/** A result with the same marker's value from the previous report, for trends. */
export interface ResultWithTrend extends MarkerResult {
  previous: { value: number; takenOn: string } | null;
}

export type ReadResult = Omit<ReportReading, 'markers'> & {
  markers: (PrintedMarker & { markerId: BiomarkerId | null })[];
};

export interface ReportSummary {
  id: string;
  takenOn: string;
  /** Out of range either way. */
  needsLook: number;
  inRange: number;
}

/** PDF encryption is declared in the trailer as /Encrypt; the bytes are plain ASCII there. */
function isEncryptedPdf(base64: string): boolean {
  return Buffer.from(base64, 'base64').includes('/Encrypt');
}

export interface ReportView {
  id: string;
  takenOn: string;
  results: ResultWithTrend[];
  suggestedFocus: { id: FocusId; marker: BiomarkerId }[];
}

/** Reports go back ten years at most; older ones say little about today's plan. */
const OLDEST_YEARS = 10;
const HISTORY = 12;

/**
 * Reading, keeping and acting on lab reports. Reading never saves: the person confirms the
 * values first, because a misread number would otherwise steer their food targets.
 */
@Injectable()
export class ReportBook {
  constructor(
    @Inject(REPORT_READER) private readonly reader: ReportReader,
    @Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository,
    @Inject(FOCUS_REPOSITORY) private readonly focus: FocusRepository,
    @Inject(REPORT_PROFILE) private readonly profile: ReportProfile,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async read(file: ReportFile): Promise<ReadResult> {
    // A password-protected PDF can't be read by anyone; say so without spending an AI call.
    if (file.mimeType === 'application/pdf' && isEncryptedPdf(file.base64)) {
      return { takenOn: null, markers: [], problem: 'locked' };
    }
    const reading = await this.reader.read(file);
    return {
      ...reading,
      markers: reading.markers
        .slice(0, MAX_MARKERS)
        .map((marker) => ({ ...marker, markerId: findBiomarker(marker.name) })),
    };
  }

  async save(
    userId: string,
    takenOn: string,
    printed: readonly PrintedMarker[],
  ): Promise<ReportView> {
    const sex = await this.profile.sexOf(userId);
    if (!sex) throw new NotFoundError('No plan yet. Finish onboarding first');
    const today = localDateIn('UTC', this.clock.now());
    if (takenOn > addDays(today, 1) || takenOn < addDays(today, -366 * OLDEST_YEARS)) {
      throw new RuleViolationError('That test date looks off', {
        takenOn: 'Use the date the sample was taken',
      });
    }
    const results = readMarkers(printed, sex);
    // The same report uploaded twice would double-count trends: refuse the second copy.
    const same = (await this.reports.list(userId, HISTORY)).find(
      (r) => r.takenOn === takenOn && JSON.stringify(r.results) === JSON.stringify(results),
    );
    if (same) throw new ConflictError('That report is already saved');
    const saved = await this.reports.add(userId, takenOn, results);
    return this.view(userId, saved);
  }

  async summaries(userId: string): Promise<ReportSummary[]> {
    const reports = await this.reports.list(userId, HISTORY);
    return reports.map((report) => ({
      id: report.id,
      takenOn: report.takenOn,
      needsLook: report.results.filter((r) => r.status === 'low' || r.status === 'high').length,
      inRange: report.results.filter((r) => r.status === 'in_range').length,
    }));
  }

  async get(userId: string, reportId: string): Promise<ReportView> {
    const report = await this.reports.find(userId, reportId);
    if (!report) throw new NotFoundError('No such report');
    return this.view(userId, report);
  }

  async remove(userId: string, reportId: string): Promise<void> {
    if (!(await this.reports.remove(userId, reportId))) throw new NotFoundError('No such report');
  }

  activeFocus(userId: string): Promise<ActiveFocus[]> {
    return this.focus.list(userId);
  }

  setFocus(
    userId: string,
    areas: readonly { id: FocusId; marker: BiomarkerId }[],
  ): Promise<ActiveFocus[]> {
    const unique = [...new Map(areas.map((a) => [a.id, a])).values()];
    return this.focus.replace(userId, unique);
  }

  private async view(userId: string, report: SavedReport): Promise<ReportView> {
    // The most recent earlier value for each marker, from older reports.
    const older = (await this.reports.list(userId, HISTORY)).filter(
      (r) => r.id !== report.id && r.takenOn < report.takenOn,
    );
    const previousOf = (markerId: BiomarkerId) => {
      for (const r of older) {
        const hit = r.results.find((x) => x.markerId === markerId && x.status !== 'unknown');
        if (hit) return { value: hit.value, takenOn: r.takenOn };
      }
      return null;
    };
    return {
      id: report.id,
      takenOn: report.takenOn,
      results: report.results.map((result) => ({
        ...result,
        previous:
          result.markerId && result.status !== 'unknown' ? previousOf(result.markerId) : null,
      })),
      suggestedFocus: suggestedFocus(report.results),
    };
  }
}
