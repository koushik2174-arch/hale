import { z } from 'zod';
import { LocalDate } from './common.js';

export const BiomarkerId = z.enum([
  'hba1c',
  'fasting_glucose',
  'total_cholesterol',
  'ldl',
  'hdl',
  'triglycerides',
  'hemoglobin',
  'ferritin',
  'vitamin_d',
  'vitamin_b12',
  'tsh',
  'creatinine',
  'uric_acid',
  'alt',
]);
export type BiomarkerId = z.infer<typeof BiomarkerId>;

export const FocusId = z.enum(['fat_cap', 'carb_cap', 'fiber_floor']);
export type FocusId = z.infer<typeof FocusId>;

/** About 8 MB of file; bigger reports are refused on the phone before upload. */
export const REPORT_MAX_BASE64 = 11_000_000;

export const ReadReportRequest = z.object({
  fileBase64: z
    .string()
    .min(1)
    .max(REPORT_MAX_BASE64)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Expected base64'),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
});
export type ReadReportRequest = z.infer<typeof ReadReportRequest>;

/** One row as printed; the person checks these before anything is saved. */
export const PrintedMarker = z.object({
  name: z.string().trim().min(1).max(80),
  value: z.number().min(0).max(100_000),
  unit: z.string().trim().max(20),
  labLow: z.number().nullable(),
  labHigh: z.number().nullable(),
});
export type PrintedMarker = z.infer<typeof PrintedMarker>;

export const ReportReading = z.object({
  takenOn: LocalDate.nullable(),
  markers: z.array(PrintedMarker.extend({ markerId: BiomarkerId.nullable() })).max(80),
  problem: z.enum(['not_a_report', 'unreadable', 'locked']).nullable(),
});
export type ReportReading = z.infer<typeof ReportReading>;

export const SaveReportRequest = z.object({
  takenOn: LocalDate,
  markers: z.array(PrintedMarker).min(1).max(80),
});
export type SaveReportRequest = z.infer<typeof SaveReportRequest>;

const Range = z.object({ low: z.number().nullable(), high: z.number().nullable() });

export const MarkerResult = z.object({
  markerId: BiomarkerId.nullable(),
  name: z.string(),
  value: z.number(),
  unit: z.string(),
  status: z.enum(['low', 'in_range', 'high', 'unknown']),
  critical: z.boolean(),
  range: Range.nullable(),
  focus: z.array(FocusId),
  previous: z.object({ value: z.number(), takenOn: LocalDate }).nullable(),
});
export type MarkerResult = z.infer<typeof MarkerResult>;

export const SuggestedFocus = z.object({ id: FocusId, marker: BiomarkerId });
export type SuggestedFocus = z.infer<typeof SuggestedFocus>;

export const Report = z.object({
  id: z.uuid(),
  takenOn: LocalDate,
  results: z.array(MarkerResult),
  suggestedFocus: z.array(SuggestedFocus),
});
export type Report = z.infer<typeof Report>;

export const ReportSummary = z.object({
  id: z.uuid(),
  takenOn: LocalDate,
  needsLook: z.number().int().min(0),
  inRange: z.number().int().min(0),
});
export type ReportSummary = z.infer<typeof ReportSummary>;

export const ActiveFocus = z.object({ id: FocusId, marker: BiomarkerId, since: z.iso.datetime() });
export type ActiveFocus = z.infer<typeof ActiveFocus>;

export const SetFocusRequest = z.object({ areas: z.array(SuggestedFocus).max(3) });
export type SetFocusRequest = z.infer<typeof SetFocusRequest>;
