import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Clips shorter than this are a mis-tap, not a meal. */
const MIN_DURATION_MS = 1000;

export type StartResult = 'recording' | 'denied' | 'unavailable';
export type StopResult = { kind: 'clip'; uri: string } | { kind: 'too_short' } | { kind: 'none' };

/**
 * Start and stop a short voice note. Stopping happens once however many times it's asked for,
 * and a recording interrupted by the app going to the background is thrown away.
 */
export function useVoiceNote(onInterrupted: () => void) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const startedAt = useRef<number | null>(null);
  const interrupted = useRef(onInterrupted);

  useEffect(() => {
    interrupted.current = onInterrupted;
  }, [onInterrupted]);

  const release = useCallback(async () => {
    await recorder.stop().catch(() => undefined);
    await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
  }, [recorder]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'background' || startedAt.current === null) return;
      startedAt.current = null;
      void release();
      interrupted.current();
    });
    return () => {
      subscription.remove();
    };
  }, [release]);

  const start = useCallback(async (): Promise<StartResult> => {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) return 'denied';
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      startedAt.current = Date.now();
      return 'recording';
    } catch {
      // No microphone (common on desktops) or the device refused to record.
      return 'unavailable';
    }
  }, [recorder]);

  const stop = useCallback(async (): Promise<StopResult> => {
    const began = startedAt.current;
    if (began === null) return { kind: 'none' };
    startedAt.current = null;
    await release();
    if (Date.now() - began < MIN_DURATION_MS) return { kind: 'too_short' };
    return recorder.uri ? { kind: 'clip', uri: recorder.uri } : { kind: 'none' };
  }, [recorder, release]);

  /** Stop and throw the recording away. */
  const cancel = useCallback(async () => {
    if (startedAt.current === null) return;
    startedAt.current = null;
    await release();
  }, [release]);

  return { start, stop, cancel };
}
