import { DEMO_USER_ID } from '@/lib/constants/app';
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
      return authUser.id.trim();
    }
  } catch {
    // Ignore store access errors during module initialization
  }
  return null;
}

export function getPersistedOnboardingUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('zustudy.v1.onboarding.profile');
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
 * When the caller passes `DEMO_USER_ID` ('demo-student'), 'local-student', or the
 * currently authenticated user's UUID, records stored under either `DEMO_USER_ID`
 * or the authenticated user's UUID (or onboarding profile userId) belong to the
 * same active student session.
 *
 * Records belonging to synthetic admin seed users (`usr-student-*`) or explicit
 * foreign test users (`user-a`, `user-b`, etc.) remain strictly isolated.
 */
export function recordBelongsToLocalUser(
  recordUserId: string | null | undefined,
  requestedUserId: string = DEMO_USER_ID,
  onboardingProfileUserId?: string | null,
): boolean {
  const cleanRecordId = (recordUserId ?? '').trim();
  const cleanRequestedId = (requestedUserId || DEMO_USER_ID).trim();

  if (!cleanRecordId) {
    return isDefaultLocalUserAlias(cleanRequestedId);
  }

  if (cleanRecordId === cleanRequestedId) {
    return true;
  }

  if (cleanRecordId.startsWith('usr-student-')) {
    return false;
  }

  const activeAuthId = getActiveAuthenticatedUserId();
  const cleanOnboardingId = (
    onboardingProfileUserId ??
    getPersistedOnboardingUserId() ??
    ''
  ).trim();

  const activeUserIdentitySet = new Set<string>(LOCAL_DEFAULT_USER_IDS);
  if (activeAuthId) {
    activeUserIdentitySet.add(activeAuthId);
  }
  if (cleanOnboardingId && !cleanOnboardingId.startsWith('usr-student-')) {
    activeUserIdentitySet.add(cleanOnboardingId);
  }

  if (activeUserIdentitySet.has(cleanRequestedId) && activeUserIdentitySet.has(cleanRecordId)) {
    return true;
  }

  return false;
}
