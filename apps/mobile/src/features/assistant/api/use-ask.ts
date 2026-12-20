import { AskReply } from '@hale/contracts';
import { useMutation } from '@tanstack/react-query';
import { useAccessToken } from '@/features/session';
import { ApiError } from '@/shared/lib/api-error';
import { request } from '@/shared/lib/http';

export type AskFailure = 'ai_off' | 'offline' | 'busy' | 'other';

/** Questions aren't resent automatically: the person can see the failure and ask again. */
export function useAsk() {
  const token = useAccessToken();
  return useMutation({
    mutationFn: (question: string) =>
      request('/ask', {
        method: 'POST',
        body: { question },
        schema: AskReply,
        token,
        timeoutMs: 30_000,
      }),
    retry: false,
  });
}

export function askFailure(error: unknown): AskFailure {
  if (!(error instanceof ApiError)) return 'other';
  if (error.kind === 'offline') return 'offline';
  if (error.code === 'AI_OFF') return 'ai_off';
  // A rate limit here or upstream, a timeout, an unusable reply: all worth another try.
  if (error.status === 429 || error.code === 'AI_UNAVAILABLE') return 'busy';
  return 'other';
}
