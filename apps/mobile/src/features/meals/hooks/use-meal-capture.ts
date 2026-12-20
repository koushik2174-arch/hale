import type { AnalyzeMealRequest, MealSlot } from '@hale/contracts';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ApiError } from '@/shared/lib/api-error';
import { localToday } from '@/shared/lib/format';
import { haptics } from '@/shared/lib/haptics';
import { recordingRequest, takeMealPhoto } from '../api/media';
import type { PhotoSource } from '../api/media';
import { useAnalyzeMeal, useLogMeal } from '../api/use-meals';
import { useVoiceNote } from '../api/use-voice-note';
import { capture, closed, retryPlan } from '../model/capture';
import type { CaptureFailure, CaptureState, Editing } from '../model/capture';
import { itemsToLog } from '../model/capture';
import { slotForTime } from '../model/portions';

/** Shown under the dock when capture can't start: each kind has its own way forward. */
export type CaptureNotice =
  'camera_denied' | 'mic_denied' | 'mic_unavailable' | 'photo_failed' | 'interrupted';

const VOICE_LIMIT_MS = 30_000;

/** A fresh key per log attempt, reused on retry so a lost response never logs twice. */
const newAttemptKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function failureOf(error: unknown): CaptureFailure {
  if (!(error instanceof ApiError)) return 'other';
  if (error.kind === 'offline') return 'offline';
  if (error.kind === 'timeout') return 'too_long';
  return error.code === 'AI_UNAVAILABLE' ? 'ai_off' : 'other';
}

/** What to prefill when switching to typing: what was heard, or what was typed before. */
function typedSoFar(state: CaptureState, last: AnalyzeMealRequest | null): string {
  if ((state.step === 'problem' || state.step === 'editing') && state.transcript) {
    return state.transcript;
  }
  return last?.kind === 'text' ? last.text : '';
}

/**
 * Everything behind the log-a-meal sheet: capture by photo, voice or text, analysis, editing
 * and logging. Each open of the sheet is a session; results that arrive after it closed are
 * dropped, so a slow answer can never reopen the sheet or log the wrong meal.
 */
/**
 * `logDate`: the day a new meal is filed under. Today passes its own date (the person's plan
 * timezone) so logging and the home view agree; without it the device's date is used.
 */
export function useMealCapture({ logDate = null }: { logDate?: string | null } = {}) {
  const [state, dispatch] = useReducer(capture, closed);
  const [notice, setNotice] = useState<CaptureNotice | null>(null);
  const [estimated, setEstimated] = useState(false);
  /** Mirrors lastRequest for rendering: whether there's something to analyse again. */
  const [hasRequest, setHasRequest] = useState(false);
  const session = useRef(0);
  const lastRequest = useRef<AnalyzeMealRequest | null>(null);
  const attemptKey = useRef(newAttemptKey());
  const autoStop = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Set when logging was started for a particular meal ("Log lunch"), else the time decides. */
  const slotHint = useRef<MealSlot | null>(null);
  const analyze = useAnalyzeMeal();
  const log = useLogMeal();

  const clearTimer = () => {
    if (autoStop.current) clearTimeout(autoStop.current);
    autoStop.current = null;
  };

  const onInterrupted = useCallback(() => {
    clearTimer();
    session.current++;
    dispatch({ type: 'close' });
    setNotice('interrupted');
  }, []);
  const voice = useVoiceNote(onInterrupted);

  useEffect(() => clearTimer, []);

  const run = (request: AnalyzeMealRequest) => {
    const id = session.current;
    lastRequest.current = request;
    setHasRequest(true);
    attemptKey.current = newAttemptKey();
    setEstimated(false);
    log.reset();
    const source = request.kind;
    dispatch({ type: 'analyze', source });
    analyze.mutate(request, {
      onSuccess: (draft) => {
        if (id !== session.current) return;
        haptics.tap();
        const now = new Date();
        dispatch({
          type: 'drafted',
          source,
          draft,
          slot: slotHint.current ?? slotForTime(now),
          localDate: logDate ?? localToday(now),
        });
      },
      onError: (error) => {
        if (id === session.current) dispatch({ type: 'failed', failure: failureOf(error) });
      },
    });
  };

  const snap = async (source: PhotoSource, slot: MealSlot | null = null) => {
    slotHint.current = slot;
    setNotice(null);
    const id = session.current;
    try {
      const photo = await takeMealPhoto(source);
      if (id !== session.current) return;
      if (photo.kind === 'denied') setNotice('camera_denied');
      if (photo.kind === 'photo') run(photo.request);
    } catch {
      setNotice('photo_failed');
    }
  };

  const stopListening = async () => {
    clearTimer();
    const id = session.current;
    // Show progress at once; a second tap on Done finds nothing left to stop.
    dispatch({ type: 'analyze', source: 'voice' });
    try {
      const result = await voice.stop();
      if (id !== session.current || result.kind === 'none') return;
      if (result.kind === 'too_short') {
        dispatch({ type: 'failed', failure: 'too_short' });
        return;
      }
      const request = await recordingRequest(result.uri);
      if (id === session.current) run(request);
    } catch {
      if (id === session.current) dispatch({ type: 'failed', failure: 'other' });
    }
  };

  const listen = async () => {
    setNotice(null);
    // A new recording replaces whatever was captured before, so Try again can't resend it.
    lastRequest.current = null;
    setHasRequest(false);
    const id = session.current;
    const started = await voice.start();
    if (id !== session.current) {
      void voice.cancel();
      return;
    }
    if (started !== 'recording') {
      setNotice(started === 'denied' ? 'mic_denied' : 'mic_unavailable');
      return;
    }
    haptics.tap();
    dispatch({ type: 'listen' });
    autoStop.current = setTimeout(() => void stopListening(), VOICE_LIMIT_MS);
  };

  const close = () => {
    session.current++;
    slotHint.current = null;
    clearTimer();
    void voice.cancel();
    analyze.reset();
    dispatch({ type: 'close' });
  };

  const estimate = () => {
    if (state.step !== 'editing') return;
    const id = session.current;
    // Only the unknown words go out, and the answer joins the draft as it is now.
    analyze.mutate(
      { kind: 'text', text: state.unmatched.join(', '), estimateUnknown: true },
      {
        onSuccess: (draft) => {
          if (id !== session.current) return;
          setEstimated(true);
          dispatch({ type: 'estimated', draft });
        },
        onError: () => {
          if (id === session.current) setEstimated(true);
        },
      },
    );
  };

  const submit = (editing: Editing) => {
    const id = session.current;
    log.mutate(
      {
        meal: {
          localDate: editing.localDate,
          slot: editing.slot,
          source: editing.source,
          items: itemsToLog(editing),
        },
        idempotencyKey: attemptKey.current,
      },
      {
        onSuccess: () => {
          if (id !== session.current) return;
          haptics.success();
          session.current++;
          dispatch({ type: 'close' });
        },
      },
    );
  };

  return {
    state,
    notice,
    dismissNotice: () => {
      setNotice(null);
    },
    estimated,
    estimating: analyze.isPending && state.step === 'editing',
    logging: log.isPending,
    logFailed: log.isError,
    snap: (source: PhotoSource, slot?: MealSlot) => void snap(source, slot ?? null),
    listen: () => void listen(),
    stopListening: () => void stopListening(),
    close,
    canRetry: retryPlan(state, hasRequest) !== 'none',
    retry: () => {
      const plan = retryPlan(state, hasRequest);
      if (plan === 'rerun' && lastRequest.current) run(lastRequest.current);
      if (plan === 'listen') void listen();
    },
    typeInstead: () => {
      // Typing starts a new session: a pending mic start or analysis can't land over it.
      session.current++;
      void voice.cancel();
      setNotice(null);
      dispatch({ type: 'type', text: typedSoFar(state, lastRequest.current) });
    },
    setText: (text: string) => {
      dispatch({ type: 'textChanged', text });
    },
    read: (text: string) => {
      run({ kind: 'text', text, estimateUnknown: false });
    },
    estimate,
    submit,
    step: (index: number, direction: 1 | -1) => {
      dispatch({ type: 'step', index, direction });
    },
    remove: (index: number) => {
      dispatch({ type: 'remove', index });
    },
    answer: (option: number) => {
      dispatch({ type: 'answer', option });
    },
    setSlot: (slot: MealSlot) => {
      dispatch({ type: 'slot', slot });
    },
  };
}

export type MealCaptureApi = ReturnType<typeof useMealCapture>;
