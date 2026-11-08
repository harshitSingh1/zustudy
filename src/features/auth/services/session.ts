import { useAuthStore } from '@/store/useAuthStore';

const DEMO_SESSION_KEY = 'zustudy.auth.session.v1';

export type SessionMode = 'demo' | 'authenticated';

export interface ActiveSession {
  mode: SessionMode;
  createdAt: string;
  userId?: string;
  email?: string;
  fullName?: string;
  avatarUrl?: string | null;
}

export function hasActiveDemoSessionStorage(): boolean {
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<ActiveSession>;
    return parsed.mode === 'demo' || parsed.mode === 'authenticated';
  } catch {
    return false;
  }
}

export function createDemoSessionStorage(): ActiveSession {
  const session: ActiveSession = {
    mode: 'demo',
    createdAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
  return session;
}

export function clearDemoSessionStorage(): void {
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getCurrentSession(): ActiveSession | null {
  try {
    const authState = useAuthStore.getState();

    // Never treat an active password recovery verification session as a normal workspace session
    if (authState.isPasswordRecoveryMode) {
      return null;
    }

    if (authState.status === 'authenticated' && authState.user) {
      return {
        mode: 'authenticated',
        createdAt: authState.user.createdAt,
        userId: authState.user.id,
        email: authState.user.email,
        fullName: authState.user.fullName,
        avatarUrl: authState.user.avatarUrl,
      };
    }

    if (
      authState.status === 'session_expired' ||
      authState.status === 'unauthenticated' ||
      authState.status === 'email_verification_required'
    ) {
      return null;
    }

    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ActiveSession>;
      if (parsed.mode === 'demo' || parsed.mode === 'authenticated') {
        return {
          mode: parsed.mode,
          createdAt: parsed.createdAt ?? new Date().toISOString(),
          userId: parsed.userId,
          email: parsed.email,
          fullName: parsed.fullName,
          avatarUrl: parsed.avatarUrl,
        };
      }
    }

    if (authState.status === 'local_only') {
      return createDemoSessionStorage();
    }

    return null;
  } catch {
    return null;
  }
}

export function createDemoSession(): ActiveSession {
  useAuthStore.getState().enterLocalWorkspace();
  return createDemoSessionStorage();
}

export function clearSession(): void {
  clearDemoSessionStorage();
  void useAuthStore.getState().signOut();
}
