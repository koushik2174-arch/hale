import * as SecureStore from 'expo-secure-store';

const KEY = 'hale.session';

/** Native: the session token lives in the Keychain / Keystore, never in plain storage. */
export const tokenStorage = {
  read: (): Promise<string | null> => SecureStore.getItemAsync(KEY),
  write: (token: string): Promise<void> => SecureStore.setItemAsync(KEY, token),
  clear: (): Promise<void> => SecureStore.deleteItemAsync(KEY),
};
