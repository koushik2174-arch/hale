import { DailyTargets, MyPlan } from '@hale/contracts';
import type { ProfileInput } from '@hale/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAccessToken } from '@/features/session';
import { request } from '@/shared/lib/http';

export const PLAN_QUERY_KEY = ['plan'] as const;

/** The current plan: profile answers plus targets. Cached for offline use. */
export function useMyPlan() {
  const token = useAccessToken();
  return useQuery({
    queryKey: PLAN_QUERY_KEY,
    queryFn: ({ signal }) => request('/plan', { schema: MyPlan, token, signal }),
    enabled: token !== null,
  });
}

/** Saves answers, recomputes targets, and makes the result the cached plan. */
export function useSavePlan() {
  const token = useAccessToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileInput) =>
      request('/plan', { method: 'PUT', body: input, schema: MyPlan, token }),
    onSuccess: (plan) => client.setQueryData(PLAN_QUERY_KEY, plan),
  });
}

/** Targets for answers in progress; nothing is saved. Keyed by the answers themselves. */
export function usePlanPreview(input: ProfileInput | null) {
  const token = useAccessToken();
  return useQuery({
    queryKey: ['plan-preview', input],
    queryFn: ({ signal }) =>
      request('/plan/preview', {
        method: 'POST',
        body: input,
        schema: DailyTargets,
        token,
        signal,
      }),
    enabled: token !== null && input !== null,
    staleTime: Infinity,
    placeholderData: (previous) => previous,
  });
}
