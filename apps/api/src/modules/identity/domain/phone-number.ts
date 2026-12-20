const E164_INDIAN_MOBILE = /^\+91[6-9]\d{9}$/;

/** A verified-shape Indian mobile number in E.164. Parsing loose input happens at the edge. */
export class PhoneNumber {
  private constructor(readonly value: string) {}

  static fromE164(value: string): PhoneNumber {
    if (!E164_INDIAN_MOBILE.test(value)) {
      throw new TypeError('PhoneNumber expects an E.164 Indian mobile number');
    }
    return new PhoneNumber(value);
  }

  /** "+91 ••••• •2345" — the only form that may appear in logs or support tools. */
  masked(): string {
    return `+91 ••••• •${this.value.slice(-4)}`;
  }
}
