import type { ErrorCode } from '@hale/contracts';

/** Why a request failed, in terms screens can design for. */
export type ApiErrorKind = 'offline' | 'timeout' | 'server' | 'unexpected';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly code: ErrorCode | null,
    readonly status: number | null,
    message: string,
    /** Field-level messages for validation failures, keyed by request field. */
    readonly fields: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isUnauthenticated(): boolean {
    return this.code === 'UNAUTHENTICATED';
  }
}
