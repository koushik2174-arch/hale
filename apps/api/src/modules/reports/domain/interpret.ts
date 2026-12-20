import { BIOMARKERS, rangeFor } from './biomarkers';
import type { BiomarkerId, FocusId, Sex } from './biomarkers';

export type MarkerStatus = 'low' | 'in_range' | 'high';

export interface Reading {
  status: MarkerStatus;
  /** Past the critical line: say "see a doctor soon", whatever else the card says. */
  critical: boolean;
  focus: readonly FocusId[];
}

/** Reads one value (already in the marker's unit) against Hale's range for this person. */
export function interpret(id: BiomarkerId, value: number, sex: Sex): Reading {
  const marker = BIOMARKERS[id];
  const range = rangeFor(id, sex);
  const status: MarkerStatus =
    range.low !== null && value < range.low
      ? 'low'
      : range.high !== null && value > range.high
        ? 'high'
        : 'in_range';
  const limits = marker.critical;
  const critical =
    limits !== undefined &&
    ((limits.low !== null && value < limits.low) || (limits.high !== null && value > limits.high));
  const focus =
    status === 'high'
      ? (marker.focus?.high ?? [])
      : status === 'low'
        ? (marker.focus?.low ?? [])
        : [];
  return { status, critical, focus };
}

export interface FocusTarget {
  id: FocusId;
  /** A daily cap (eat at most) or floor (eat at least), in grams. */
  kind: 'cap' | 'floor';
  grams: number;
  /** The meal nutrient it's tracked against. */
  nutrient: 'fatG' | 'carbsG' | 'fiberG';
}

/**
 * Turns a focus into a number for today, from the person's calories: fat at most 25% of
 * energy, carbs at most 45%, fibre at least 30 g. Conservative, food-first levers that sit
 * within common Indian dietary guidance; Hale never sets medication or clinical targets.
 */
export function focusTarget(id: FocusId, kcal: number): FocusTarget {
  switch (id) {
    case 'fat_cap':
      return { id, kind: 'cap', grams: Math.round((kcal * 0.25) / 9), nutrient: 'fatG' };
    case 'carb_cap':
      return { id, kind: 'cap', grams: Math.round((kcal * 0.45) / 4), nutrient: 'carbsG' };
    case 'fiber_floor':
      return { id, kind: 'floor', grams: 30, nutrient: 'fiberG' };
  }
}
