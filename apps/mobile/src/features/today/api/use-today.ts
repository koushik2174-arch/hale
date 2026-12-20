import { Today } from '@hale/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useAccessToken } from '@/features/session';
import { localToday } from '@/shared/lib/format';
import { request } from '@/shared/lib/http';

/** The whole home view in one call; `date` null means today on the person's own clock. */
export function useToday(date: string | null) {
  const token = useAccessToken();
  return useQuery({
    // "Now" is keyed by the device's date, so a view saved yesterday is never shown as today.
    queryKey: ['today', date ?? `now:${localToday(new Date())}`],
    queryFn: ({ signal }) =>
      request(date ? `/today?date=${date}` : '/today', { schema: Today, token, signal }),
    enabled: token !== null,
    // Moving between days keeps the last view on screen instead of flashing a skeleton.
    placeholderData: keepPreviousData,
  });
}
