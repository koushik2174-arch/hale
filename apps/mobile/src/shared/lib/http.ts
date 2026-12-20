import { ApiProblem } from '@hale/contracts';
import type { z } from 'zod';
import { ApiError } from './api-error';
import { config } from './config';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions<TSchema extends z.ZodType> {
  method?: Method;
  body?: unknown;
  /** Every response is parsed: the API is a boundary like any other. */
  schema: TSchema;
  token?: string | null;
  signal?: AbortSignal;
}

const TIMEOUT_MS = 20_000;

async function toApiError(response: Response): Promise<ApiError> {
  const parsed = ApiProblem.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    return new ApiError('server', null, response.status, 'Something went wrong on our side');
  }
  const problem = parsed.data;
  return new ApiError(
    'server',
    problem.code,
    problem.status,
    problem.detail ?? problem.title,
    problem.fields,
  );
}

/** One function for every API call: auth header, timeout, problem+json errors, typed result. */
export async function request<TSchema extends z.ZodType>(
  path: string,
  { method = 'GET', body, schema, token, signal }: RequestOptions<TSchema>,
): Promise<z.output<TSchema>> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}/v1${path}`, {
      method,
      headers: {
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    // A caller's cancel is not a failure: rethrow so TanStack Query treats it as one.
    if (signal?.aborted) throw error;
    if (timeout.aborted) throw new ApiError('timeout', null, null, 'The server took too long');
    throw new ApiError('offline', null, null, 'No connection');
  }

  if (!response.ok) throw await toApiError(response);

  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    throw new ApiError('unexpected', null, response.status, 'The app and server disagree');
  }
  return parsed.data;
}
