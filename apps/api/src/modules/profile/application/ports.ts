import type { BodyProfile } from '../domain/body-profile';
import type { DailyTargets } from '../domain/daily-targets';

export interface StoredPlan {
  profile: BodyProfile;
  targets: DailyTargets;
}

/** A plan as the person sees it: their name plus the stored plan. */
export interface PersonalPlan extends StoredPlan {
  name: string;
}

export interface PlanRepository {
  /** The profile with its most recent targets. */
  findCurrent(userId: string): Promise<StoredPlan | null>;
  /** Saves both atomically. Targets are versioned by `effectiveFrom`; same-day edits replace. */
  save(userId: string, plan: StoredPlan, effectiveFrom: string): Promise<void>;
}
export const PLAN_REPOSITORY = Symbol('PLAN_REPOSITORY');

/** The slice of identity this module needs. Implemented by an adapter over identity's API. */
export interface IdentityGateway {
  nameOf(userId: string): Promise<string | null>;
  completeOnboarding(userId: string, name: string): Promise<void>;
}
export const IDENTITY_GATEWAY = Symbol('IDENTITY_GATEWAY');
