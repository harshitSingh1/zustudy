import { getSupabaseClient } from '@/lib/supabase/client';
import {
  clearLatestAuthenticatedUserName,
  extractSanitizedUser,
  seedLocalProfileIdentityIfEmpty,
  type AuthenticatedUserSummary,
} from '@/services/auth/authService';
import {
  applyUserStorageNamespaceAndSyncReset,
  resetAllStudentStoresForIdentityTransition,
} from '@/services/storage/userSessionReset';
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
let identityTransitionEpoch = 0;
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
 * Atomically switches the active per-user storage namespace and resets all
 * in-memory student stores when the authenticated user changes or signs out,
 * preventing any cross-account cache bleed while preserving each user's isolated
 * per-UUID namespace.
 */
export function handleAccountIdentityTransition(
  nextUser: AuthenticatedUserSummary | null,
): void {
  const nextUserId = nextUser?.id ?? null;
  const previousUserId = lastKnownUserId;
  const identityChanged = previousUserId !== nextUserId;
  lastKnownUserId = nextUserId;

  if (identityChanged) {
    identityTransitionEpoch += 1;
  }
  const currentEpoch = identityTransitionEpoch;

  // 1. Synchronously switch storage namespace & abort previous user's sync/realtime
  applyUserStorageNamespaceAndSyncReset(nextUserId);
  syncEngine.setActiveAuthenticatedUser(nextUserId);

  if (!nextUser || !nextUserId) {
    clearLatestAuthenticatedUserName();
    cleanupAllCommunityChannels();
    if (identityChanged) {
      void resetAllStudentStoresForIdentityTransition(null).catch(() => null);
    }
    return;
  }

  if (identityChanged) {
    cleanupAllCommunityChannels();
    clearLatestAuthenticatedUserName();
  }

  seedLocalProfileIdentityIfEmpty(nextUser.fullName, nextUserId);

  void (async () => {
    try {
      if (identityChanged) {
        await resetAllStudentStoresForIdentityTransition(nextUserId);
        if (identityTransitionEpoch !== currentEpoch) return;
      }

      await ensureUserRemoteReconciled(nextUser);
      if (identityTransitionEpoch !== currentEpoch) return;

      const [
        { useTimetableStore },
        { useSubjectStore },
        { useOnboardingStore },
        { useGamificationStore },
        { useRevisionStore },
        { useMembershipStore },
        { useLeagueStore },
        { useIqArenaStore },
        { useDashboardStore },
        { useProgressStore },
        { useFocusStore },
        { useConsistencyStore },
        { useTourStore },
      ] = await Promise.all([
        import('@/store/useTimetableStore'),
        import('@/store/useSubjectStore'),
        import('@/store/useOnboardingStore'),
        import('@/store/useGamificationStore'),
        import('@/store/useRevisionStore'),
        import('@/store/useMembershipStore'),
        import('@/store/useLeagueStore'),
        import('@/store/useIqArenaStore'),
        import('@/store/useDashboardStore'),
        import('@/store/useProgressStore'),
        import('@/store/useFocusStore'),
        import('@/store/useConsistencyStore'),
        import('@/store/useTourStore'),
      ]);

      if (identityTransitionEpoch !== currentEpoch) return;

      // Hydrate membership & tour progress first so Pro cosmetics and tour guards are authoritative
      await Promise.allSettled([
        useMembershipStore.getState().hydrateMembership(nextUserId),
        useTourStore.getState().hydrateTourProgress(nextUserId),
        useOnboardingStore.getState().load(),
        useSubjectStore.getState().loadSubjects(),
        useTimetableStore.getState().loadTimetable(),
        useFocusStore.getState().loadFocusModule(),
        useRevisionStore.getState().refresh(),
        useConsistencyStore.getState().loadConsistencyModule(),
      ]);

      if (identityTransitionEpoch !== currentEpoch) return;

      await Promise.allSettled([
        useGamificationStore.getState().hydrateAndSync({ emitNotifications: false }),
        useDashboardStore.getState().loadDashboard(),
        useProgressStore.getState().loadProgressAnalytics(),
        useLeagueStore.getState().hydrateLeagueHub({
          userId: nextUserId,
          displayName: nextUser.fullName,
        }),
        useIqArenaStore.getState().hydratePersonalBests(),
      ]);
    } catch {
      // Non-fatal background hydration error
    }
  })();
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
