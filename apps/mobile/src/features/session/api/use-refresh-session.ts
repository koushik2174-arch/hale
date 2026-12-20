import { SessionUser } from '@hale/contracts';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ApiError } from '@/shared/lib/api-error';
import { request } from '@/shared/lib/http';
import { useAccessToken, useSessionStore } from '../model/session-store';

const SESSION_QUERY_KEY = ['session', 'me'] as const;

/**
 * Re-checks the saved session against the server after launch. A revoked or unknown session
 * signs out; being offline keeps the saved one so the app still opens.
 */
export function useRefreshSession(): void {
  const token = useAccessToken();
  const updateUser = useSessionStore((s) => s.updateUser);
  const signOut = useSessionStore((s) => s.signOut);
  const me = useQuery({
    // Never put the token in a key: keys are persisted to plain storage.
    queryKey: SESSION_QUERY_KEY,
    queryFn: ({ signal }) => request('/me', { schema: SessionUser, token, signal }),
    enabled: token !== null,
    retry: (count, error) => !(error instanceof ApiError && error.isUnauthenticated) && count < 2,
  });

  useEffect(() => {
    if (me.data) void updateUser(me.data);
  }, [me.data, updateUser]);

  useEffect(() => {
    if (me.error instanceof ApiError && me.error.isUnauthenticated) void signOut();
  }, [me.error, signOut]);
}
