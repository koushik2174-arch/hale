import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { emptyDraft } from './draft';
import type { OnboardingDraft } from './draft';

/** 'revealing': the plan is saved and on screen, waiting for "Start my day". */
export type OnboardingPhase = 'answering' | 'revealing';

interface OnboardingStore {
  /** Whose answers these are: another person signing in on this device starts fresh. */
  ownerId: string | null;
  draft: OnboardingDraft;
  stepIndex: number;
  phase: OnboardingPhase;
  claim: (userId: string, name: string | null) => void;
  update: (patch: Partial<OnboardingDraft>) => void;
  goTo: (stepIndex: number) => void;
  setPhase: (phase: OnboardingPhase) => void;
  reset: () => void;
}

const initial = { ownerId: null, draft: emptyDraft, stepIndex: 0, phase: 'answering' } as const;

/** Answers survive the app being killed mid-way (docs/PLAN.md: "resumes if the app is killed"). */
export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set, get) => ({
      ...initial,
      claim: (userId, name) => {
        if (get().ownerId === userId) return;
        set({ ...initial, ownerId: userId, draft: { ...emptyDraft, name: name ?? '' } });
      },
      update: (patch) => {
        set((s) => ({ draft: { ...s.draft, ...patch } }));
      },
      goTo: (stepIndex) => {
        set({ stepIndex: Math.max(0, stepIndex) });
      },
      setPhase: (phase) => {
        set({ phase });
      },
      reset: () => {
        set(initial);
      },
    }),
    {
      name: 'hale.onboarding',
      storage: createJSONStorage(() => AsyncStorage),
      // Pregnancy is screened on this device and never written anywhere.
      partialize: ({ ownerId, stepIndex, phase, draft: { pregnant: _pregnant, ...draft } }) => ({
        ownerId,
        stepIndex,
        phase,
        draft,
      }),
      version: 2,
      // Older drafts are dropped rather than migrated: a minute of re-answering is cheaper than
      // a half-valid draft.
      migrate: () => initial,
    },
  ),
);

/** True once saved answers have been read back; nothing may claim or render before that. */
export function useOnboardingHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useOnboardingStore.persist.hasHydrated());
  useEffect(
    () =>
      useOnboardingStore.persist.onFinishHydration(() => {
        setHydrated(true);
      }),
    [],
  );
  return hydrated || useOnboardingStore.persist.hasHydrated();
}

/** True while this person's saved plan is waiting on the reveal screen. */
export const useRevealing = (userId: string | null): boolean =>
  useOnboardingStore((s) => s.phase === 'revealing' && s.ownerId !== null && s.ownerId === userId);

/** Forgets this device's answers, e.g. on sign-out. */
export const clearOnboarding = (): void => {
  useOnboardingStore.getState().reset();
};
