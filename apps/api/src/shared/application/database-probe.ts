/** Port: can the application reach its database right now? Used by the health check. */
export interface DatabaseProbe {
  isReachable(): Promise<boolean>;
}

export const DATABASE_PROBE = Symbol('DATABASE_PROBE');
