import { describe, expect, it } from 'vitest';
import { ProfileInput } from './profile.js';

const riya = {
  name: 'Riya',
  goal: 'lose_weight',
  sex: 'female',
  birthYear: 1998,
  heightCm: 165,
  weightKg: 68,
  targetWeightKg: 62,
  pace: 'steady',
  activity: 'light',
  diet: 'veg',
  timezone: 'Asia/Kolkata',
} as const;

describe('ProfileInput', () => {
  it('accepts a complete weight-loss profile', () => {
    expect(ProfileInput.safeParse(riya).success).toBe(true);
  });

  it('needs a target weight to lose weight', () => {
    const { targetWeightKg: _omit, ...rest } = riya;
    const result = ProfileInput.safeParse(rest);
    expect(result.error?.issues[0]?.path).toEqual(['targetWeightKg']);
  });

  it('rejects a target above the current weight when losing', () => {
    const result = ProfileInput.safeParse({ ...riya, targetWeightKg: 70 });
    expect(result.success).toBe(false);
  });

  it('needs a pace to lose weight', () => {
    const { pace: _omit, ...rest } = riya;
    expect(ProfileInput.safeParse(rest).error?.issues[0]?.path).toEqual(['pace']);
  });

  it('refuses anyone who might still be 17', () => {
    const result = ProfileInput.safeParse({ ...riya, birthYear: new Date().getFullYear() - 18 });
    expect(result.error?.issues[0]?.path).toEqual(['birthYear']);
  });

  it('refuses people under 18', () => {
    const result = ProfileInput.safeParse({ ...riya, birthYear: new Date().getFullYear() - 16 });
    expect(result.error?.issues[0]?.path).toEqual(['birthYear']);
  });

  it('refuses a target below a healthy BMI', () => {
    // 165 cm at 48 kg is a BMI of about 17.6.
    const result = ProfileInput.safeParse({ ...riya, targetWeightKg: 48 });
    expect(result.error?.issues[0]?.message).toMatch(/healthy weight/);
  });

  it('accepts a target exactly at the healthy floor', () => {
    // 165 cm at 50.4 kg is a BMI of about 18.5.
    expect(ProfileInput.safeParse({ ...riya, targetWeightKg: 50.4 }).success).toBe(true);
  });

  it.each([
    ['Asia/Kolkata', true],
    ['Europe/London', true],
    ['Mars/Base', false],
    ['', false],
  ])('timezone %s valid=%s', (timezone, valid) => {
    expect(ProfileInput.safeParse({ ...riya, timezone }).success).toBe(valid);
  });

  it('does not need a target weight for other goals', () => {
    const { targetWeightKg: _t, pace: _p, ...rest } = riya;
    expect(ProfileInput.safeParse({ ...rest, goal: 'eat_better' }).success).toBe(true);
  });
});
