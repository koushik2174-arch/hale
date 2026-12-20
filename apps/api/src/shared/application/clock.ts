/** Port: the current time. Injected so use cases stay deterministic in tests. */
export interface Clock {
  now(): Date;
}

export const CLOCK = Symbol('CLOCK');
