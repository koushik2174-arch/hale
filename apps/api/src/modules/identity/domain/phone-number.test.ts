import { describe, expect, it } from 'vitest';
import { PhoneNumber } from './phone-number';

describe('PhoneNumber', () => {
  it('keeps a valid E.164 Indian mobile', () => {
    expect(PhoneNumber.fromE164('+919845012345').value).toBe('+919845012345');
  });

  it.each(['9845012345', '+915845012345', '+14155550100'])('rejects %s', (value) => {
    expect(() => PhoneNumber.fromE164(value)).toThrow(TypeError);
  });

  it('masks all but the last four digits', () => {
    expect(PhoneNumber.fromE164('+919845012345').masked()).toBe('+91 ••••• •2345');
  });
});
