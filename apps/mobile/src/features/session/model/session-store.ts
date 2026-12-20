import { SessionUser } from '@hale/contracts';
import { z } from 'zod';
import { create } from 'zustand';
import { clearQueryCache } from '@/shared/lib/query-client';
import { tokenStorage } from '@/shared/lib/token-storage';

const StoredSession = z.object({ token: z.string().min(1), user: SessionUser });
type StoredSession = z.infer<typeof StoredSession>;

export type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; token: string; user: SessionUser };

interface SessionStore {
  session: SessionState;
  /** Reads the saved session once at launch. Works offline: no network call. */
  hydrate: () => Promise<void>;
  signIn: (token: string, user: SessionUser) => Promise<void>;
  updateUser: (user: SessionUser) => Promise<void>;
  signOut: () => Promise<void>;
}

/** Storage is a boundary: an old or corrupt value signs out instead of crashing. */
function parseSaved(raw: string | null): StoredSession | null {
  if (!raw) return null;
  try {
    const parsed = StoredSession.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

type SignOutHandler = () => void;
const signOutHandlers = new Set<SignOutHandler>();

/**
 * Lets other parts of the app forget their per-person data on sign-out without the session
 * feature depending on them. Returns an unsubscribe function.
 */
export function onSignOut(handler: SignOutHandler): () => void {
  signOutHandlers.add(handler);
  return () => {
    signOutHandlers.delete(handler);
  };
}

const save = (session: StoredSession) => tokenStorage.write(JSON.stringify(session));

export const useSessionStore = create<SessionStore>()((set, get) => ({
  session: { status: 'loading' },

  hydrate: async () => {
    const raw = await tokenStorage.read().catch(() => null);
    const saved = parseSaved(raw);
    set({ session: saved ? { status: 'signedIn', ...saved } : { status: 'signedOut' } });
  },

  signIn: async (token, user) => {
    await clearQueryCache().catch(() => undefined);
    await save({ token, user });
    set({ session: { status: 'signedIn', token, user } });
  },

  updateUser: async (user) => {
    const current = get().session;
    if (current.status !== 'signedIn') return;
    await save({ token: current.token, user });
    set({ session: { ...current, user } });
  },

  signOut: async () => {
    await tokenStorage.clear().catch(() => undefined);
    // The next person on this device must not see the previous person's plan or meals.
    await clearQueryCache().catch(() => undefined);
    signOutHandlers.forEach((handler) => {
      handler();
    });
    set({ session: { status: 'signedOut' } });
  },
}));

/** The signed-in token, for API hooks. Null when signed out. */
export const useAccessToken = (): string | null =>
  useSessionStore((s) => (s.session.status === 'signedIn' ? s.session.token : null));
