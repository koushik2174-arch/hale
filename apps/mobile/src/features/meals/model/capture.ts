import type {
  ClarifyingQuestion,
  MealDraft,
  MealItem,
  MealSlot,
  MealSource,
} from '@hale/contracts';
import { changeQuantity, extraItem, removeItem } from './portions';

export type CaptureFailure = 'ai_off' | 'offline' | 'too_long' | 'too_short' | 'other';
export type DraftProblem = NonNullable<MealDraft['problem']>;

export interface Editing {
  source: MealSource;
  /** The day the meal was eaten: fixed when drafted, so 23:58 stays on that day. */
  localDate: string;
  items: MealItem[];
  slot: MealSlot;
  question: ClarifyingQuestion | null;
  /** Index of the chosen option, once answered. */
  answer: number | null;
  unmatched: string[];
  transcript: string | null;
}

/**
 * Everything the log-a-meal sheet can show. One state at a time, so the sheet can never show
 * a spinner and a draft together, or a stale error over a new result.
 */
export type CaptureState =
  | { step: 'closed' }
  | { step: 'typing'; text: string }
  | { step: 'listening' }
  | { step: 'analyzing'; source: MealSource }
  | { step: 'problem'; source: MealSource; problem: DraftProblem; transcript: string | null }
  | { step: 'failed'; source: MealSource; failure: CaptureFailure }
  | ({ step: 'editing' } & Editing);

export type CaptureEvent =
  | { type: 'type'; text?: string }
  | { type: 'listen' }
  | { type: 'analyze'; source: MealSource }
  | { type: 'drafted'; source: MealSource; draft: MealDraft; slot: MealSlot; localDate: string }
  | { type: 'failed'; failure: CaptureFailure }
  | { type: 'textChanged'; text: string }
  /** Estimates for the unknown words: added to the draft, keeping every edit made so far. */
  | { type: 'estimated'; draft: MealDraft }
  | { type: 'step'; index: number; direction: 1 | -1 }
  | { type: 'remove'; index: number }
  | { type: 'answer'; option: number }
  | { type: 'slot'; slot: MealSlot }
  | { type: 'close' };

export const closed: CaptureState = { step: 'closed' };

export function capture(state: CaptureState, event: CaptureEvent): CaptureState {
  switch (event.type) {
    case 'close':
      return closed;
    case 'type':
      return { step: 'typing', text: event.text ?? '' };
    case 'textChanged':
      return state.step === 'typing' ? { ...state, text: event.text } : state;
    case 'listen':
      return { step: 'listening' };
    case 'analyze':
      // Only from a state that asked for it; never from a draft being edited or mid-analysis.
      return state.step === 'editing' || state.step === 'analyzing'
        ? state
        : { step: 'analyzing', source: event.source };
    case 'failed':
      return state.step === 'analyzing' || state.step === 'listening'
        ? {
            step: 'failed',
            source: state.step === 'analyzing' ? state.source : 'voice',
            failure: event.failure,
          }
        : state;
    case 'drafted': {
      if (state.step !== 'analyzing') return state;
      const { draft } = event;
      if (draft.problem || (draft.items.length === 0 && draft.unmatched.length === 0)) {
        return {
          step: 'problem',
          source: event.source,
          problem: draft.problem ?? 'unclear',
          transcript: draft.transcript,
        };
      }
      return {
        step: 'editing',
        source: event.source,
        localDate: event.localDate,
        items: draft.items,
        slot: event.slot,
        question: draft.question,
        answer: null,
        unmatched: draft.unmatched,
        transcript: draft.transcript,
      };
    }
    default:
      return state.step === 'editing' ? edit(state, event) : state;
  }
}

function edit(
  state: Extract<CaptureState, { step: 'editing' }>,
  event: CaptureEvent,
): CaptureState {
  switch (event.type) {
    case 'step':
      return { ...state, items: changeQuantity(state.items, event.index, event.direction) };
    case 'remove':
      return { ...state, items: removeItem(state.items, event.index) };
    case 'answer':
      return { ...state, answer: state.answer === event.option ? null : event.option };
    case 'slot':
      return { ...state, slot: event.slot };
    case 'estimated':
      return {
        ...state,
        items: [...state.items, ...event.draft.items].slice(0, 20),
        unmatched: event.draft.unmatched,
      };
    default:
      return state;
  }
}

/** The items that will be logged: the edited list plus the answered question, if any. */
export function itemsToLog(state: Editing): MealItem[] {
  const option = state.answer === null ? undefined : state.question?.options[state.answer];
  const extra = state.question && option ? extraItem(state.question, option) : null;
  return extra ? [...state.items, extra] : state.items;
}

export type RetryPlan = 'rerun' | 'listen' | 'none';

/**
 * What "Try again" should do: analyse the same request again, record again when a voice note
 * never became a request, or nothing (the button is then hidden). Never someone's earlier meal.
 */
export function retryPlan(state: CaptureState, hasRequest: boolean): RetryPlan {
  if (state.step !== 'failed' && state.step !== 'problem') return 'none';
  if (state.step === 'failed' && (state.failure === 'ai_off' || state.failure === 'too_short')) {
    return state.failure === 'too_short' ? 'listen' : 'none';
  }
  if (hasRequest) return 'rerun';
  return state.source === 'voice' ? 'listen' : 'none';
}

/** Above this, one meal is more often a portion slip (10 rotis for 1) than a real plate. */
export const LARGE_MEAL_KCAL = 2500;

export const isLargeMeal = (kcal: number): boolean => kcal > LARGE_MEAL_KCAL;
