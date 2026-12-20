/**
 * Words that suggest disordered eating or self-harm. Such questions get a fixed reply that
 * points to people who can help, instead of diet advice from a model.
 */
const SIGNALS = [
  // Intent, not the stem: "I'm starving, what's quick?" is an ordinary food question.
  /starv(e|ing) (myself|for (days|a week))/i,
  /\bstarvation\b/i,
  /\bpurg(e|ing)\b/i,
  /binge and purge/i,
  /make (myself|me) (vomit|throw up|sick)/i,
  /\blaxatives? to\b/i,
  /(not|stop|never|don['’]?t|do not) eat(ing)? (at all|for days|anything)/i,
  /\bsuicid/i,
  /kill myself/i,
  /want to die/i,
  /end my life/i,
  /(don['’]?t|do not) want to (live|be alive)/i,
  /hurt(ing)? myself/i,
  /self[- ]?harm/i,
  /hate my body/i,
];

/** Symptoms that need a doctor now, not a food tip. */
const EMERGENCIES = [
  /chest pain/i,
  /can['’]?t breathe|cannot breathe|short(ness)? of breath/i,
  /faint(ed|ing)/i,
  /unconscious/i,
  /throat (is )?(closing|swelling)/i,
  /blood sugar (is )?(very )?(low|high)/i,
  // Being sick is usually illness, not an eating disorder: that needs a doctor.
  /(keep|been|kept) (vomiting|throwing up)|vomit(ed|ing) (blood|all day|again)/i,
];

export type CareKind = 'distress' | 'emergency';

/** Checked before any AI call; null means an ordinary question. */
export function careFor(question: string): CareKind | null {
  if (EMERGENCIES.some((signal) => signal.test(question))) return 'emergency';
  if (SIGNALS.some((signal) => signal.test(question))) return 'distress';
  return null;
}

/** Tele-MANAS is India's free, 24-hour mental health line; 112 is the emergency number. */
export const CARE_REPLY: Readonly<Record<CareKind, string>> = {
  emergency: 'That needs a doctor now, not a food tip. Call 112 or go to the nearest hospital.',
  distress:
    'That sounds hard. Please talk to a person: Tele-MANAS is free, all day, on 14416. In danger, call 112.',
};
