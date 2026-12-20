import { describe, expect, it } from 'vitest';
import { normalizeIndianMobile, PhoneNumber } from './phone.js';

describe('normalizeIndianMobile', () => {
  it.each([
    ['9845012345', '+919845012345'],
    ['98450 12345', '+919845012345'],
    ['+91 98450-12345', '+919845012345'],
    ['919845012345', '+919845012345'],
    ['09845012345', '+919845012345'],
    ['0091 98450 12345', '+919845012345'],
    ['(98450) 12345', '+919845012345'],
  ])('normalises %s', (input, expected) => {
    expect(normalizeIndianMobile(input)).toBe(expected);
  });

  it.each([
    '',
    '12345',
    '5845012345',
    '98450123456',
    '+1 415 555 0100',
    'abcdefghij',
    '98450abc12345',
  ])('rejects %s', (input) => {
    expect(normalizeIndianMobile(input)).toBeNull();
  });
});

describe('PhoneNumber schema', () => {
  it('outputs E.164', () => {
    expect(PhoneNumber.parse('98450 12345')).toBe('+919845012345');
  });

  it('explains the failure', () => {
    const result = PhoneNumber.safeParse('123');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Enter a 10-digit Indian mobile number');
  });
});
