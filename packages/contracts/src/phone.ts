import { z } from 'zod';

const INDIAN_MOBILE = /^[6-9]\d{9}$/;
/** Characters people actually type around a phone number. Anything else is rejected. */
const PHONE_CHARS = /^[\d\s()+.-]*$/;

/**
 * Turns what a person types ("098450 12345", "+91 98450-12345") into E.164 ("+919845012345").
 * Returns null when it is not a valid Indian mobile number. Only +91 is supported for now;
 * a country picker is listed as a cut in docs/PLAN.md.
 */
export function normalizeIndianMobile(raw: string): string | null {
  if (!PHONE_CHARS.test(raw)) return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 14 && digits.startsWith('0091')) digits = digits.slice(4);
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return INDIAN_MOBILE.test(digits) ? `+91${digits}` : null;
}

/** Accepts loose input and outputs the normalised E.164 number. */
export const PhoneNumber = z.string().transform((raw, ctx) => {
  const phone = normalizeIndianMobile(raw);
  if (phone === null) {
    ctx.addIssue({ code: 'custom', message: 'Enter a 10-digit Indian mobile number' });
    return z.NEVER;
  }
  return phone;
});
