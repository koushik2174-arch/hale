import type { BiomarkerId, FocusId, Sex } from '../domain/biomarkers';
import type { MarkerResult, PrintedMarker } from '../domain/report';

export interface ReportFile {
  base64: string;
  mimeType: string;
}

/** What the AI read off a report. Never receives the person's name, phone or profile. */
export interface ReportReading {
  takenOn: string | null;
  markers: PrintedMarker[];
  /** Why nothing usable came back, when that's the case. */
  problem: 'not_a_report' | 'unreadable' | 'locked' | null;
}

export interface ReportReader {
  /** Throws AiUnavailableError when it can't answer. */
  read(file: ReportFile): Promise<ReportReading>;
}
export const REPORT_READER = Symbol('REPORT_READER');

export interface SavedReport {
  id: string;
  takenOn: string;
  createdAt: Date;
  results: MarkerResult[];
}

export interface ReportRepository {
  add(userId: string, takenOn: string, results: MarkerResult[]): Promise<SavedReport>;
  /** Newest first by test date. */
  list(userId: string, limit: number): Promise<SavedReport[]>;
  find(userId: string, reportId: string): Promise<SavedReport | null>;
  remove(userId: string, reportId: string): Promise<boolean>;
}
export const REPORT_REPOSITORY = Symbol('REPORT_REPOSITORY');

export interface ActiveFocus {
  id: FocusId;
  /** The marker that suggested it, for "because your LDL was high". */
  marker: BiomarkerId;
  since: Date;
}

export interface FocusRepository {
  list(userId: string): Promise<ActiveFocus[]>;
  replace(
    userId: string,
    areas: readonly { id: FocusId; marker: BiomarkerId }[],
  ): Promise<ActiveFocus[]>;
}
export const FOCUS_REPOSITORY = Symbol('FOCUS_REPOSITORY');

/** The one profile fact reports need: ranges differ by sex. Null until onboarding is done. */
export interface ReportProfile {
  sexOf(userId: string): Promise<Sex | null>;
}
export const REPORT_PROFILE = Symbol('REPORT_PROFILE');
