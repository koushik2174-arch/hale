import { describe, expect, it } from 'vitest';
import { formatNumber, formatShortDate, localToday } from './format';

describe('format', () => {
  it('groups numbers the Indian way', () => {
    expect(formatNumber(1400)).toBe('1,400');
    expect(formatNumber(100000)).toBe('1,00,000');
  });

  it('shows a short date, with the year only when it differs', () => {
    const now = new Date('2026-12-20T10:00:00Z');
    expect(formatShortDate('2026-12-24', now)).toBe('24 Dec');
    expect(formatShortDate('2027-03-16', now)).toBe('16 Mar 2027');
  });
});

describe('localToday', () => {
  it('uses the device’s own calendar, not UTC', () => {
    expect(localToday(new Date(2026, 11, 20, 23, 30))).toBe('2026-12-20');
    expect(localToday(new Date(2027, 0, 5, 0, 10))).toBe('2027-01-05');
  });
});
