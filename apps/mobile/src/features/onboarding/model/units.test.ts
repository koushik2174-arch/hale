import { describe, expect, it } from 'vitest';
import { cmToFeetInches, feetInchesToCm, kgToLb, lbToKg, parseAmount } from './units';

describe('units', () => {
  it('round-trips heights and weights', () => {
    expect(feetInchesToCm(5, 5)).toBe(165);
    expect(cmToFeetInches(165)).toEqual({ feet: 5, inches: 5 });
    expect(lbToKg(150)).toBe(68);
    expect(kgToLb(68)).toBe(150);
  });

  it('reads typed amounts, including a decimal comma', () => {
    expect(parseAmount('68,5')).toBe(68.5);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });
});
