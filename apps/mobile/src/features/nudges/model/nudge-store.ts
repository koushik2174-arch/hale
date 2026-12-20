import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * `asked`: the in-context offer was answered once, either way; it isn't shown again.
 * `enabled`: the person chose reminders in Hale. OS permission alone never turns them on.
 */
interface NudgeState {
  asked: boolean;
  enabled: boolean;
  answer: (enabled: boolean) => void;
  reset: () => void;
}

export const useNudgeStore = create<NudgeState>()(
  persist(
    (set) => ({
      asked: false,
      enabled: false,
      answer: (enabled) => {
        set({ asked: true, enabled });
      },
      reset: () => {
        set({ asked: false, enabled: false });
      },
    }),
    { name: 'hale.nudges', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
