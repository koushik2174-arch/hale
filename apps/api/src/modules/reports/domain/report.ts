import { BIOMARKERS, findBiomarker, rangeFor, toCanonical } from './biomarkers';
import type { BiomarkerId, FocusId, Sex } from './biomarkers';
import { interpret } from './interpret';
import type { MarkerStatus } from './interpret';

/** One line as printed on the lab report, after the person has confirmed it. */
export interface PrintedMarker {
  name: string;
  value: number;
  unit: string;
  labLow: number | null;
  labHigh: number | null;
}

export interface MarkerResult {
  /** Null for markers Hale doesn't read yet: shown with the lab's own range, not judged. */
  markerId: BiomarkerId | null;
  name: string;
  value: number;
  unit: string;
  status: MarkerStatus | 'unknown';
  critical: boolean;
  range: { low: number | null; high: number | null } | null;
  focus: readonly FocusId[];
}

export const MAX_MARKERS = 80;

/**
 * Reads every confirmed line. Known markers are converted to Hale's unit and judged on Hale's
 * range; a unit that can't be converted honestly is kept as printed and left unjudged.
 */
export function readMarkers(printed: readonly PrintedMarker[], sex: Sex): MarkerResult[] {
  return printed.slice(0, MAX_MARKERS).map((line) => {
    const markerId = findBiomarker(line.name);
    const value = markerId ? toCanonical(markerId, line.value, line.unit) : null;
    if (markerId === null || value === null) {
      const hasLabRange = line.labLow !== null || line.labHigh !== null;
      return {
        markerId,
        name: line.name,
        value: line.value,
        unit: line.unit,
        status: 'unknown',
        critical: false,
        range: hasLabRange ? { low: line.labLow, high: line.labHigh } : null,
        focus: [],
      };
    }
    const reading = interpret(markerId, value, sex);
    return {
      markerId,
      name: line.name,
      value,
      unit: canonicalUnit(markerId),
      status: reading.status,
      critical: reading.critical,
      range: rangeFor(markerId, sex),
      focus: reading.focus,
    };
  });
}

const canonicalUnit = (id: BiomarkerId) => BIOMARKERS[id].unit;

/** Focus areas this report suggests, each with the marker that suggested it first. */
export function suggestedFocus(
  results: readonly MarkerResult[],
): { id: FocusId; marker: BiomarkerId }[] {
  const seen = new Map<FocusId, BiomarkerId>();
  for (const result of results) {
    if (result.markerId === null) continue;
    for (const focus of result.focus) if (!seen.has(focus)) seen.set(focus, result.markerId);
  }
  return [...seen].map(([id, marker]) => ({ id, marker }));
}
