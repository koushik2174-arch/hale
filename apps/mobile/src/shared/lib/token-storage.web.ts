const KEY = 'hale.session';

/** Web has no secure enclave; localStorage is the standard place for a bearer token. */
export const tokenStorage = {
  read: (): Promise<string | null> => Promise.resolve(globalThis.localStorage.getItem(KEY)),
  write: (token: string): Promise<void> => {
    globalThis.localStorage.setItem(KEY, token);
    return Promise.resolve();
  },
  clear: (): Promise<void> => {
    globalThis.localStorage.removeItem(KEY);
    return Promise.resolve();
  },
};
