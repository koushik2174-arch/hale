import { ActiveFocus, Report, ReportReading, ReportSummary } from '@hale/contracts';
import type { ReadReportRequest, SaveReportRequest, SuggestedFocus } from '@hale/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useAccessToken } from '@/features/session';
import { request } from '@/shared/lib/http';

export const reportsKey = ['reports'] as const;
export const reportKey = (id: string) => ['reports', id] as const;
export const focusKey = ['focus'] as const;

/** A whole report goes to the AI; give it longer than a meal photo, and never resend it. */
const READ_TIMEOUT_MS = 60_000;

export function useReports() {
  const token = useAccessToken();
  return useQuery({
    queryKey: reportsKey,
    queryFn: ({ signal }) => request('/reports', { schema: z.array(ReportSummary), token, signal }),
    enabled: token !== null,
  });
}

export function useReport(id: string | null) {
  const token = useAccessToken();
  return useQuery({
    queryKey: reportKey(id ?? 'none'),
    queryFn: ({ signal }) => request(`/reports/${id ?? ''}`, { schema: Report, token, signal }),
    enabled: token !== null && id !== null,
  });
}

export function useReadReport() {
  const token = useAccessToken();
  return useMutation({
    mutationFn: (body: ReadReportRequest) =>
      request('/reports/read', {
        method: 'POST',
        body,
        schema: ReportReading,
        token,
        timeoutMs: READ_TIMEOUT_MS,
      }),
    retry: false,
  });
}

export function useSaveReport() {
  const token = useAccessToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveReportRequest) =>
      request('/reports', { method: 'POST', body, schema: Report, token }),
    onSuccess: (report) => {
      client.setQueryData(reportKey(report.id), report);
      void client.invalidateQueries({ queryKey: reportsKey });
    },
  });
}

export function useDeleteReport() {
  const token = useAccessToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      request(`/reports/${id}`, { method: 'DELETE', schema: z.undefined(), token }),
    onSuccess: (_none, id) => {
      client.removeQueries({ queryKey: reportKey(id) });
      void client.invalidateQueries({ queryKey: reportsKey });
    },
  });
}

export function useFocus() {
  const token = useAccessToken();
  return useQuery({
    queryKey: focusKey,
    queryFn: ({ signal }) => request('/focus', { schema: z.array(ActiveFocus), token, signal }),
    enabled: token !== null,
  });
}

/** Replaces the whole set; Today picks the new targets up on its next load. */
export function useSetFocus() {
  const token = useAccessToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (areas: SuggestedFocus[]) =>
      request('/focus', {
        method: 'PUT',
        body: { areas },
        schema: z.array(ActiveFocus),
        token,
      }),
    onSuccess: (areas) => {
      client.setQueryData(focusKey, areas);
      void client.invalidateQueries({ queryKey: ['today'] });
    },
  });
}
