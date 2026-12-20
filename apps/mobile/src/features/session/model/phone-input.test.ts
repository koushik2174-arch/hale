import { describe, expect, it } from 'vitest';
import { readPhoneInput } from './phone-input';

describe('readPhoneInput', () => {
  it('groups digits as they are typed', () => {
    expect(readPhoneInput('98450').display).toBe('98450');
    expect(readPhoneInput('984505').display).toBe('98450 5');
    expect(readPhoneInput('9845055555')).toEqual({
      digits: '9845055555',
      display: '98450 55555',
      e164: '+919845055555',
    });
  });

  it('accepts pasted numbers with a country code or leading zero', () => {
    expect(readPhoneInput('+91 98450-55555').digits).toBe('9845055555');
    expect(readPhoneInput('098450 55555').digits).toBe('9845055555');
  });

  it('ignores an 11th typed digit instead of shifting the number', () => {
    expect(readPhoneInput('98450555551').digits).toBe('9845055555');
  });

  it('is not valid until it is a real Indian mobile number', () => {
    expect(readPhoneInput('98450 5555').e164).toBeNull();
    expect(readPhoneInput('1234567890').e164).toBeNull();
  });
});
