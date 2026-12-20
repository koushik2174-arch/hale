import type { OnboardingDraft } from '../model/draft';

export interface StepProps {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  /** A message for one field, keyed by field name. */
  fieldError: (field: string) => string | null;
  /** Moves on, e.g. from the keyboard's return key. */
  next: () => void;
}
