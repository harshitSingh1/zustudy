import { getSupabaseClient } from '@/lib/supabase/client';
import {
  extractSanitizedUser,
  type AuthenticatedUserSummary,
} from '@/services/auth/authService';
import { syncEngine } from '@/services/sync/syncEngine';
import { ensureUserRemoteReconciled } from '@/services/sync/localToRemoteReconciler';
import { cleanupAllCommunityChannels } from '@/features/community/services/roomPresenceService';

export type AuthLifecycleEvent =
  | 'INITIAL_SESSION'
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY'
  | 'SESSION_EXPIRED';

export type AuthStateSubscriber = (
  event: AuthLifecycleEvent,
  user: AuthenticatedUserSummary | null,
) => void;

let activeUnsubscribe: (() => void) | null = null;
let lastKnownUserId: string | null = null;
const subscribers = new Set<AuthStateSubscriber>();

function notifySubscribers(
  event: AuthLifecycleEvent,
  user: AuthenticatedUserSummary | null,
): void {
  for (const sub of subscribers) {
    try {
      sub(event, user);
    } catch {
      // Prevent one subscriber error from breaking auth lifecycle
    }
  }
}

/**
 * Clears in-memory remote caches when the authenticated user changes or signs out,
 * without touching persistent local study records or the local sync outbox.
 */
export function handleAccountIdentityTransition(
  nextUser: AuthenticatedUserSummary | null,
): void {
  const nextUserId = nextUser?.id ?? null;
  const previousUserId = lastKnownUserId;
  lastKnownUserId = nextUserId;

  syncEngine.setActiveAuthenticatedUser(nextUserId);

  if (!nextUserId || (previousUserId && previousUserId !== nextUserId)) {
    // Identity switched or signed out: pause/abort any in-flight sync and close Realtime channels
    syncEngine.setActiveAuthenticatedUser(nextUserId);
    cleanupAllCommunityChannels();
  }

  if (nextUser) {
    void ensureUserRemoteReconciled(nextUser)
      .then(async (res) => {
        if (!res) return;
        const [
          { useTimetableStore },
          { useSubjectStore },
          { useOnboardingStore },
          { useGamificationStore },
          { useRevisionStore },
        ] = await Promise.all([
          import('@/store/useTimetableStore'),
          import('@/store/useSubjectStore'),
          import('@/store/useOnboardingStore'),
          import('@/store/useGamificationStore'),
          import('@/store/useRevisionStore'),
        ]);
        await Promise.allSettled([
          useOnboardingStore.getState().load(),
          useSubjectStore.getState().loadSubjects(),
          useTimetableStore.getState().loadTimetable(),
          useRevisionStore.getState().refresh(),
          useGamificationStore.getState().hydrateAndSync({ emitNotifications: false }),
        ]);
      })
      .catch(() => null);
  }
}

/**
 * Initializes the singleton Supabase `onAuthStateChange` listener.
 * Safe to call across multiple React component mounts without creating duplicate listeners.
 */
export function initializeAuthSessionListener(
  subscriber?: AuthStateSubscriber,
): () => void {
  if (subscriber) {
    subscribers.add(subscriber);
  }

  const client = getSupabaseClient();
  if (client && !activeUnsubscribe) {
    const authApi = client.auth as unknown as {
      onAuthStateChange?: (
        callback: (
          event: string,
          session: { user?: unknown } | null,
        ) => void,
      ) => { data?: { subscription?: { unsubscribe: () => void } } };
    };

    if (typeof authApi.onAuthStateChange === 'function') {
      const { data } = authApi.onAuthStateChange((rawEvent, session) => {
        const rawUser = session?.user as Parameters<typeof extractSanitizedUser>[0] | undefined;
        const user = rawUser ? extractSanitizedUser(rawUser) : null;

        handleAccountIdentityTransition(user);

        const mappedEvent: AuthLifecycleEvent =
          rawEvent === 'SIGNED_IN'
            ? 'SIGNED_IN'
            : rawEvent === 'SIGNED_OUT'
              ? 'SIGNED_OUT'
              : rawEvent === 'TOKEN_REFRESHED'
                ? 'TOKEN_REFRESHED'
                : rawEvent === 'PASSWORD_RECOVERY'
                  ? 'PASSWORD_RECOVERY'
                  : rawEvent === 'USER_UPDATED'
                    ? 'USER_UPDATED'
                    : 'INITIAL_SESSION';

        notifySubscribers(mappedEvent, user);
      });

      activeUnsubscribe = () => {
        data?.subscription?.unsubscribe();
        activeUnsubscribe = null;
      };
    }
  }

  return () => {
    if (subscriber) {
      subscribers.delete(subscriber);
    }
    if (subscribers.size === 0 && activeUnsubscribe) {
      activeUnsubscribe();
      activeUnsubscribe = null;
    }
  };
}

export function cleanupAuthSessionListener(): void {
  subscribers.clear();
  if (activeUnsubscribe) {
    activeUnsubscribe();
    activeUnsubscribe = null;
  }
  lastKnownUserId = null;
  syncEngine.setActiveAuthenticatedUser(null);
}
