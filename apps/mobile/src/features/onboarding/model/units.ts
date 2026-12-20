export type HeightUnit = 'cm' | 'ft';
export type WeightUnit = 'kg' | 'lb';

const CM_PER_INCH = 2.54;
const KG_PER_LB = 0.45359237;

export const feetInchesToCm = (feet: number, inches: number): number =>
  Math.round((feet * 12 + inches) * CM_PER_INCH);

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
}

/** Weights are stored in kg with one decimal. */
export const lbToKg = (lb: number): number => Math.round(lb * KG_PER_LB * 10) / 10;
export const kgToLb = (kg: number): number => Math.round(kg / KG_PER_LB);

/** Parses what someone typed into a positive number, or null. Accepts "68,5". */
export function parseAmount(text: string): number | null {
  const value = Number(text.replace(',', '.').trim());
  return text.trim() !== '' && Number.isFinite(value) && value > 0 ? value : null;
}
