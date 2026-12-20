import { useRef, useState } from 'react';
import { ApiError } from '@/shared/lib/api-error';
import { localToday } from '@/shared/lib/format';
import { DEFAULT_PHOTO_SOURCE } from '@/shared/lib/photo-source';
import { pickReportFile, takeReportPhoto } from '../api/pick-report';
import type { PickedReport } from '../api/pick-report';
import { useReadReport, useSaveReport } from '../api/use-reports';
import { readDraft, removeRow, setValue, toSave, typedDraft } from '../model/draft';
import type { DraftProblem, ReportDraft } from '../model/draft';

export type ReadFailure =
  | 'ai_off'
  | 'not_a_report'
  | 'unreadable'
  | 'locked'
  | 'too_big'
  | 'unsupported'
  | 'denied'
  | 'offline'
  | 'other';

export type ReportStep =
  | { step: 'idle' }
  | { step: 'reading' }
  | { step: 'failed'; failure: ReadFailure }
  | { step: 'confirming'; draft: ReportDraft; problem: DraftProblem | null };

export type SaveFailure = 'bad_date' | 'duplicate' | 'offline' | 'other';

function saveFailureOf(error: unknown): SaveFailure {
  if (!(error instanceof ApiError)) return 'other';
  if (error.kind === 'offline') return 'offline';
  if (error.code === 'CONFLICT') return 'duplicate';
  // The only rule the server can still refuse after the form's checks is the test date.
  if (error.code === 'VALIDATION_FAILED') return 'bad_date';
  return 'other';
}

function failureOf(error: unknown): ReadFailure {
  if (!(error instanceof ApiError)) return 'other';
  if (error.kind === 'offline') return 'offline';
  if (error.code === 'AI_OFF') return 'ai_off';
  if (error.status === 413) return 'too_big';
  return 'other';
}

/**
 * Upload → read → check the values → save. Nothing is saved until the person confirms, and a
 * file picked again (or the sheet closed) drops any late answer from the earlier one.
 */
export function useReportFlow(onSaved: (reportId: string) => void) {
  const [state, setState] = useState<ReportStep>({ step: 'idle' });
  const session = useRef(0);
  const read = useReadReport();
  const save = useSaveReport();

  const start = async (pick: () => Promise<PickedReport>) => {
    const mine = ++session.current;
    try {
      // Pickers and file reads can throw too (a broken file, a native error): never silently.
      const picked = await pick();
      if (mine !== session.current) return;
      if (picked.kind === 'cancelled') return;
      if (picked.kind !== 'file') {
        setState({ step: 'failed', failure: picked.kind });
        return;
      }
      setState({ step: 'reading' });
      const reading = await read.mutateAsync(picked.request);
      if (mine !== session.current) return;
      if (reading.problem) setState({ step: 'failed', failure: reading.problem });
      else setState({ step: 'confirming', draft: readDraft(reading, localToday()), problem: null });
    } catch (error) {
      if (mine === session.current) setState({ step: 'failed', failure: failureOf(error) });
    }
  };

  const edit = (change: (draft: ReportDraft) => ReportDraft) => {
    setState((s) =>
      s.step === 'confirming' ? { ...s, draft: change(s.draft), problem: null } : s,
    );
  };

  return {
    state,
    saving: save.isPending,
    saveFailure: save.isError ? saveFailureOf(save.error) : null,
    pdf: () => void start(pickReportFile),
    photo: () => void start(() => takeReportPhoto(DEFAULT_PHOTO_SOURCE)),
    type: () => {
      session.current++;
      setState({ step: 'confirming', draft: typedDraft(localToday()), problem: null });
    },
    setDate: (takenOn: string) => {
      edit((d) => ({ ...d, takenOn }));
    },
    setValue: (key: string, value: string) => {
      edit((d) => setValue(d, key, value));
    },
    remove: (key: string) => {
      edit((d) => removeRow(d, key));
    },
    save: () => {
      if (state.step !== 'confirming') return;
      const ready = toSave(state.draft);
      if (!ready.ok) {
        setState({ ...state, problem: ready.problem });
        return;
      }
      save.mutate(
        { takenOn: ready.takenOn, markers: ready.markers },
        {
          onSuccess: (report) => {
            setState({ step: 'idle' });
            onSaved(report.id);
          },
        },
      );
    },
    close: () => {
      session.current++;
      save.reset();
      setState({ step: 'idle' });
    },
  };
}

export type ReportFlow = ReturnType<typeof useReportFlow>;
