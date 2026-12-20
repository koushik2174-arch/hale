import { normalizeIndianMobile } from '@hale/contracts';

export interface PhoneInput {
  /** Up to 10 national digits, as typed. */
  digits: string;
  /** Grouped for reading: "98450 55555". */
  display: string;
  /** "+919845055555" once the digits form a valid mobile number, else null. */
  e164: string | null;
}

/**
 * Turns whatever was typed or pasted into the field's state. Pasting "+91 98450-55555" or
 * "098450 55555" lands on the same 10 digits.
 */
export function readPhoneInput(raw: string): PhoneInput {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 10) {
    const normalized = normalizeIndianMobile(raw);
    // Can't read it as a +91 number: keep what was typed first, never shift digits left.
    digits = normalized ? normalized.slice(3) : digits.slice(0, 10);
  }
  const display = digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
  return { digits, display, e164: normalizeIndianMobile(digits) };
}
