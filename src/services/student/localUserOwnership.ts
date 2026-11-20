import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  buildScopedStorageKey,
  getActiveStorageUserNamespace,
} from '@/services/storage/versionedStore';
import { useAuthStore } from '@/store/useAuthStore';

const LOCAL_DEFAULT_USER_IDS = new Set<string>([
  DEMO_USER_ID,
  'local-student',
  'demo-user',
]);

export function getActiveAuthenticatedUserId(): string | null {
  try {
    const authUser = useAuthStore.getState().user;
    if (authUser?.id && authUser.id.trim().length > 0) {
      const clean = authUser.id.trim();
      if (!LOCAL_DEFAULT_USER_IDS.has(clean)) {
        return clean;
      }
    }
  } catch {
    // Ignore store access errors during module initialization
  }
  return getActiveStorageUserNamespace();
}

export function resolveEffectiveStudentUserId(
  explicitUserId?: string | null,
): string {
  const cleanExplicit = explicitUserId?.trim();
  if (cleanExplicit && !LOCAL_DEFAULT_USER_IDS.has(cleanExplicit)) {
    return cleanExplicit;
  }
  return getActiveAuthenticatedUserId() ?? DEMO_USER_ID;
}

export function getPersistedOnboardingUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const scopedKey = buildScopedStorageKey('onboarding.profile', 'user');
    const raw = window.localStorage.getItem(scopedKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      data?: { userId?: string };
      userId?: string;
    } | null;
    const candidate = parsed?.data?.userId ?? parsed?.userId;
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  } catch {
    // Ignore storage parse errors
  }
  return null;
}

export function isDefaultLocalUserAlias(userId: string | null | undefined): boolean {
  if (!userId) return false;
  return LOCAL_DEFAULT_USER_IDS.has(userId.trim());
}

/**
 * Determines whether a stored record belongs to the requested user.
 *
 * Strict isolation rules:
 * 1. Synthetic admin seed records (`usr-student-*`) NEVER belong to another user.
 * 2. When an authenticated user (`activeAuthId`) is active:
 *    - A record stamped with a DIFFERENT non-alias UUID NEVER belongs to the active user.
 *    - Calling with either `activeAuthId` or `DEMO_USER_ID` (legacy store callers) matches
 *      records owned by `activeAuthId` (or legacy alias records inside the user's own
 *      already-namespaced store), NEVER another user's UUID!
 * 3. When unauthenticated (local/demo workspace):
 *    - Only records matching `requestedUserId` or default local aliases match.
 */
export function recordBelongsToLocalUser(
  recordUserId: string | null | undefined,
  requestedUserId: string = DEMO_USER_ID,
  onboardingProfileUserId?: string | null,
): boolean {
  const cleanRecordId = (recordUserId ?? '').trim();
  const cleanRequestedId = (requestedUserId || DEMO_USER_ID).trim();

  if (!cleanRecordId) {
    return (
      isDefaultLocalUserAlias(cleanRequestedId) ||
      cleanRequestedId === getActiveAuthenticatedUserId()
    );
  }

  if (cleanRecordId === cleanRequestedId) {
    return true;
  }

  if (cleanRecordId.startsWith('usr-student-')) {
    return false;
  }

  const activeAuthId = getActiveAuthenticatedUserId();

  // Authenticated mode: strictly isolate to activeAuthId — NEVER merge foreign UUIDs!
  if (activeAuthId) {
    const requesterIsActive =
      cleanRequestedId === activeAuthId || isDefaultLocalUserAlias(cleanRequestedId);
    if (!requesterIsActive) {
      return false;
    }
    // Inside the user's own isolated namespace, allow records owned by activeAuthId or
    // legacy local alias tags written before UUID binding — NEVER another account's UUID!
    return (
      cleanRecordId === activeAuthId || isDefaultLocalUserAlias(cleanRecordId)
    );
  }

  // Unauthenticated / local-only mode
  const cleanOnboardingId = (
    onboardingProfileUserId ??
    getPersistedOnboardingUserId() ??
    ''
  ).trim();

  const localIdentitySet = new Set<string>(LOCAL_DEFAULT_USER_IDS);
  if (
    cleanOnboardingId &&
    !cleanOnboardingId.startsWith('usr-student-') &&
    LOCAL_DEFAULT_USER_IDS.has(cleanOnboardingId)
  ) {
    localIdentitySet.add(cleanOnboardingId);
  }

  return (
    localIdentitySet.has(cleanRequestedId) && localIdentitySet.has(cleanRecordId)
  );
}
