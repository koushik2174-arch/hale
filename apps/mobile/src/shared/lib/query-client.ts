import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-error';

const DAY_MS = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Cached data is what the app shows offline; keep it for a day.
      gcTime: DAY_MS,
      retry: (count, error) => {
        // A response the app can't read won't improve on retry.
        if (error instanceof ApiError && error.kind === 'unexpected') return false;
        if (error instanceof ApiError && error.kind === 'server' && error.status !== null) {
          return error.status >= 500 && count < 2;
        }
        return count < 2;
      },
    },
  },
});

/** Persists query results so the last known plan and day render instantly and offline. */
export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'hale.queries',
  throttleTime: 1000,
});

export const PERSIST_MAX_AGE_MS = DAY_MS;

/** Session checks and previews are always live; the rest may come from the offline cache. */
export const shouldPersistQuery = (queryKey: readonly unknown[]): boolean =>
  // Previews depend on today's date; a stale one after midnight would show the wrong date.
  queryKey[0] !== 'session' && queryKey[0] !== 'plan-preview';

/** Forget everything cached for the previous person, in memory and on disk. */
export async function clearQueryCache(): Promise<void> {
  queryClient.clear();
  await queryPersister.removeClient();
}
