import { MealDraft, Meal } from '@hale/contracts';
import type { AnalyzeMealRequest, LogMealRequest, Today } from '@hale/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useAccessToken } from '@/features/session';
import { request } from '@/shared/lib/http';

export const mealsKey = (localDate: string) => ['meals', localDate] as const;

/** The AI can take a while on a photo; the server gives up at 20 s, plus one repair. */
const ANALYZE_TIMEOUT_MS = 45_000;

export function useDayMeals(localDate: string) {
  const token = useAccessToken();
  return useQuery({
    queryKey: mealsKey(localDate),
    queryFn: ({ signal }) =>
      request(`/meals?date=${localDate}`, { schema: z.array(Meal), token, signal }),
    enabled: token !== null,
  });
}

export function useAnalyzeMeal() {
  const token = useAccessToken();
  return useMutation({
    mutationFn: (input: AnalyzeMealRequest) =>
      request('/meals/analyze', {
        method: 'POST',
        body: input,
        schema: MealDraft,
        token,
        timeoutMs: ANALYZE_TIMEOUT_MS,
      }),
    // Photos are big and the person can simply try again; never resend automatically.
    retry: false,
  });
}

export interface LogMealInput {
  meal: LogMealRequest;
  /** One key per log attempt, so a retry after a dropped response never logs twice. */
  idempotencyKey: string;
}

export function useLogMeal() {
  const token = useAccessToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ meal, idempotencyKey }: LogMealInput) =>
      request('/meals', {
        method: 'POST',
        body: meal,
        schema: Meal,
        token,
        headers: { 'idempotency-key': idempotencyKey },
      }),
    onSuccess: (meal) => {
      client.setQueryData(mealsKey(meal.localDate), (meals: Meal[] | undefined) =>
        meals?.some((m) => m.id === meal.id) ? meals : [...(meals ?? []), meal],
      );
      void client.invalidateQueries({ queryKey: ['today'] });
    },
  });
}

export function useRemoveMeal(localDate: string) {
  const token = useAccessToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (mealId: string) =>
      request(`/meals/${mealId}`, { method: 'DELETE', schema: z.undefined(), token }),
    // Gone from the list at once; put back if the server says no.
    onMutate: async (mealId) => {
      await client.cancelQueries({ queryKey: mealsKey(localDate) });
      await client.cancelQueries({ queryKey: ['today'] });
      const previous = client.getQueryData<Meal[]>(mealsKey(localDate));
      const previousToday = client.getQueriesData<Today>({ queryKey: ['today'] });
      client.setQueryData<Meal[]>(mealsKey(localDate), (meals) =>
        meals?.filter((m) => m.id !== mealId),
      );
      // Today shows the same meals: drop it there too, totals follow on the refetch.
      client.setQueriesData<Today>({ queryKey: ['today'] }, (today) =>
        today ? { ...today, meals: today.meals.filter((m) => m.id !== mealId) } : today,
      );
      return { previous, previousToday };
    },
    onError: (_error, _mealId, context) => {
      client.setQueryData(mealsKey(localDate), context?.previous);
      for (const [key, data] of context?.previousToday ?? []) client.setQueryData(key, data);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: mealsKey(localDate) });
      void client.invalidateQueries({ queryKey: ['today'] });
    },
  });
}
