import { create } from 'zustand';
import { isSupabaseConfigured } from '@/lib/supabase/client';

const DEMO_SESSION_KEY = 'zustudy.auth.session.v1';

function hasActiveDemoSessionStorage(): boolean {
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { mode?: string };
    return parsed.mode === 'demo' || parsed.mode === 'authenticated';
  } catch {
    return false;
  }
}

function createDemoSessionStorage(): void {
  try {
    window.localStorage.setItem(
      DEMO_SESSION_KEY,
      JSON.stringify({
        mode: 'demo',
        createdAt: new Date().toISOString(),
      }),
    );
  } catch {
    // Ignore storage errors
  }
}

function clearDemoSessionStorage(): void {
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}
import {
  authService,
  clearLatestAuthenticatedUserName,
  seedLocalProfileIdentityIfEmpty,
  type AccountDeletionRequestParams,
  type AccountDeletionResult,
  type AuthenticatedUserSummary,
  type PasswordRecoveryRequestParams,
  type SignInPasswordParams,
  type SignUpParams,
  type SignUpResult,
  type UpdatePasswordParams,
  type VerifyEmailOtpParams,
} from '@/services/auth/authService';
import {
  AuthServiceError,
  translateAuthError,
} from '@/services/auth/authErrorHandler';
import {
  handleAccountIdentityTransition,
  initializeAuthSessionListener,
} from '@/services/auth/authSessionManager';

export { AuthServiceError } from '@/services/auth/authErrorHandler';

export type AuthWorkspaceStatus =
  | 'initializing'
  | 'authenticated'
  | 'local_only'
  | 'unauthenticated'
  | 'email_verification_required'
  | 'session_expired';

export type WorkspaceMode =
  | 'local_only'
  | 'cloud_authenticated'
  | 'cloud_offline'
  | 'session_expired';

interface AuthStoreState {
  status: AuthWorkspaceStatus;
  workspaceMode: WorkspaceMode;
  isInitialized: boolean;
  user: AuthenticatedUserSummary | null;
  pendingVerificationEmail: string | null;
  pendingRecoveryEmail: string | null;
  isPasswordRecoveryMode: boolean;
  isSubmitting: boolean;
  lastError: string | null;
  lastErrorCode: string | null;
  lastErrorMessageKey: string | null;
  lastAuthEvent: string | null;

  initialize: () => Promise<void>;
  clearError: () => void;
  enterLocalWorkspace: () => void;
  markSessionExpired: () => void;
  signUpWithEmail: (params: SignUpParams) => Promise<SignUpResult>;
  signInWithPassword: (
    params: SignInPasswordParams,
  ) => Promise<AuthenticatedUserSummary>;
  verifyEmailOtp: (
    params: VerifyEmailOtpParams,
  ) => Promise<AuthenticatedUserSummary>;
  verifyRecoveryOtp: (params: {
    email: string;
    token: string;
  }) => Promise<AuthenticatedUserSummary>;
  resendVerificationOtp: (params: {
    email: string;
    type?: 'signup' | 'recovery';
  }) => Promise<{ email: string; cooldownSeconds: number }>;
  signInWithGoogle: (params?: {
    redirectPath?: string;
  }) => Promise<{
    provider: 'google';
    redirectTo: string;
    intendedDestination: string;
    url?: string;
  }>;
  completeOAuthCallback: (params: {
    search: string;
    hash: string;
  }) => Promise<AuthenticatedUserSummary>;
  requestPasswordRecovery: (
    params: PasswordRecoveryRequestParams,
  ) => Promise<{ email: string; cooldownSeconds: number }>;
  updatePassword: (
    params: UpdatePasswordParams,
  ) => Promise<AuthenticatedUserSummary>;
  signOut: () => Promise<void>;
  requestAccountDeletion: (
    params: AccountDeletionRequestParams,
  ) => Promise<AccountDeletionResult>;
  resetForTesting: () => void;
}

function getInitialStatus(): AuthWorkspaceStatus {
  if (hasActiveDemoSessionStorage()) {
    return 'local_only';
  }
  return isSupabaseConfigured() ? 'initializing' : 'local_only';
}

function captureErrorState(
  err: unknown,
  context?: { flow?: 'signup' | 'login' | 'signup_otp' | 'recovery_otp' | 'oauth' | 'reset_password' },
) {
  const mapped =
    err instanceof AuthServiceError ? err : translateAuthError(err, context);
  return {
    lastError: mapped.message,
    lastErrorCode: mapped.code,
    lastErrorMessageKey: mapped.messageKey,
    mapped,
  };
}

export const useAuthStore = create<AuthStoreState>((set, get) => {
  function applyAuthenticatedIdentity(user: AuthenticatedUserSummary) {
    clearDemoSessionStorage();
    seedLocalProfileIdentityIfEmpty(user.fullName);
    handleAccountIdentityTransition(user);
    set({
      status: 'authenticated',
      workspaceMode: 'cloud_authenticated',
      isInitialized: true,
      user,
      pendingVerificationEmail: null,
      pendingRecoveryEmail: null,
      isPasswordRecoveryMode: false,
      isSubmitting: false,
      lastError: null,
      lastErrorCode: null,
      lastErrorMessageKey: null,
    });
  }

  return {
    status: getInitialStatus(),
    workspaceMode: 'local_only',
    isInitialized: !isSupabaseConfigured(),
    user: null,
    pendingVerificationEmail: null,
    pendingRecoveryEmail: null,
    isPasswordRecoveryMode: false,
    isSubmitting: false,
    lastError: null,
    lastErrorCode: null,
    lastErrorMessageKey: null,
    lastAuthEvent: null,

    initialize: async () => {
      initializeAuthSessionListener((event, user) => {
        set({ lastAuthEvent: event });

        if (event === 'PASSWORD_RECOVERY') {
          set({
            status: 'unauthenticated',
            workspaceMode: 'local_only',
            isInitialized: true,
            user,
            isPasswordRecoveryMode: true,
            lastError: null,
            lastErrorCode: null,
            lastErrorMessageKey: null,
          });
          return;
        }

        if (
          event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'USER_UPDATED'
        ) {
          if (user && !get().isPasswordRecoveryMode) {
            applyAuthenticatedIdentity(user);
          }
          return;
        }

        if (event === 'SIGNED_OUT') {
          handleAccountIdentityTransition(null);
          set({
            status: hasActiveDemoSessionStorage()
              ? 'local_only'
              : 'unauthenticated',
            workspaceMode: 'local_only',
            isInitialized: true,
            user: null,
            isPasswordRecoveryMode: false,
          });
        }
      });

      if (!isSupabaseConfigured()) {
        if (get().status === 'authenticated' && get().user) {
          set({ isInitialized: true });
          return;
        }
        if (!hasActiveDemoSessionStorage()) {
          createDemoSessionStorage();
        }
        set({
          status: 'local_only',
          workspaceMode: 'local_only',
          isInitialized: true,
          user: null,
        });
        return;
      }

      try {
        const restoredUser = await authService.restoreSession();
        if (restoredUser) {
          if (get().isPasswordRecoveryMode) {
            set({
              status: 'unauthenticated',
              workspaceMode: 'local_only',
              isInitialized: true,
              user: restoredUser,
            });
          } else {
            applyAuthenticatedIdentity(restoredUser);
          }
          return;
        }
      } catch {
        // Fall through to local/unauthenticated fallback when session restore fails
      }

      if (get().status === 'authenticated' && get().user) {
        set({ isInitialized: true });
        return;
      }

      if (hasActiveDemoSessionStorage()) {
        set({
          status: 'local_only',
          workspaceMode: 'local_only',
          isInitialized: true,
          user: null,
        });
      } else {
        set({
          status: 'unauthenticated',
          workspaceMode: 'local_only',
          isInitialized: true,
          user: null,
        });
      }
    },

    clearError: () =>
      set({
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      }),

    enterLocalWorkspace: () => {
      createDemoSessionStorage();
      handleAccountIdentityTransition(null);
      set({
        status: 'local_only',
        workspaceMode: 'local_only',
        isInitialized: true,
        user: null,
        pendingVerificationEmail: null,
        pendingRecoveryEmail: null,
        isPasswordRecoveryMode: false,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
    },

    markSessionExpired: () => {
      handleAccountIdentityTransition(null);
      set({
        status: 'session_expired',
        workspaceMode: 'session_expired',
        user: null,
        lastError:
          'Your cloud session expired. Sign in again to resume cloud sync; your local study data remains safe.',
        lastErrorCode: 'SESSION_EXPIRED',
        lastErrorMessageKey: 'auth.errors.sessionExpired',
      });
    },

    signUpWithEmail: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const result = await authService.signUpWithEmail(params);
        if (result.status === 'authenticated' && result.user) {
          applyAuthenticatedIdentity(result.user);
        } else {
          set({
            status: 'email_verification_required',
            workspaceMode: 'local_only',
            user: null,
            pendingVerificationEmail: result.email,
            isPasswordRecoveryMode: false,
            isSubmitting: false,
            lastError: null,
            lastErrorCode: null,
            lastErrorMessageKey: null,
          });
        }
        return result;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    signInWithPassword: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const user = await authService.signInWithPassword(params);
        applyAuthenticatedIdentity(user);
        return user;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        if (mapped.code === 'EMAIL_NOT_CONFIRMED') {
          set({
            status: 'email_verification_required',
            pendingVerificationEmail: params.email.trim().toLowerCase(),
            isSubmitting: false,
            lastError,
            lastErrorCode,
            lastErrorMessageKey,
          });
        } else {
          set({
            isSubmitting: false,
            lastError,
            lastErrorCode,
            lastErrorMessageKey,
          });
        }
        throw mapped;
      }
    },

    verifyEmailOtp: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const user = await authService.verifyEmailOtp(params);
        if (params.type === 'recovery') {
          set({
            status: 'unauthenticated',
            workspaceMode: 'local_only',
            user,
            pendingRecoveryEmail: params.email.trim().toLowerCase(),
            isPasswordRecoveryMode: true,
            isSubmitting: false,
            lastError: null,
            lastErrorCode: null,
            lastErrorMessageKey: null,
          });
        } else {
          applyAuthenticatedIdentity(user);
        }
        return user;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    verifyRecoveryOtp: async (params) => {
      return get().verifyEmailOtp({
        email: params.email,
        token: params.token,
        type: 'recovery',
      });
    },

    resendVerificationOtp: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const res = await authService.resendVerificationOtp(params);
        set({
          isSubmitting: false,
          lastError: null,
          lastErrorCode: null,
          lastErrorMessageKey: null,
        });
        return res;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    signInWithGoogle: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const res = await authService.signInWithGoogle(params);
        set({
          isSubmitting: false,
          lastError: null,
          lastErrorCode: null,
          lastErrorMessageKey: null,
        });
        return res;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err, { flow: 'oauth' });
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    completeOAuthCallback: async (params) => {
      // Ensure auth lifecycle listener is active before exchanging the OAuth code
      initializeAuthSessionListener((event, user) => {
        set({ lastAuthEvent: event });
        if (
          (event === 'SIGNED_IN' ||
            event === 'TOKEN_REFRESHED' ||
            event === 'USER_UPDATED') &&
          user &&
          !get().isPasswordRecoveryMode
        ) {
          applyAuthenticatedIdentity(user);
        }
      });

      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });

      try {
        const user = await authService.completeOAuthCallback(params);
        applyAuthenticatedIdentity(user);
        return user;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err, { flow: 'oauth' });
        set((state) => ({
          status:
            state.status === 'authenticated' && state.user
              ? 'authenticated'
              : 'unauthenticated',
          isInitialized: true,
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        }));
        throw mapped;
      }
    },

    requestPasswordRecovery: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const res = await authService.requestPasswordRecovery(params);
        set({
          pendingRecoveryEmail: res.email,
          isSubmitting: false,
          lastError: null,
          lastErrorCode: null,
          lastErrorMessageKey: null,
        });
        return res;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    updatePassword: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      const wasRecoveryMode = get().isPasswordRecoveryMode;
      try {
        const user = await authService.updatePassword(params, {
          signOutRecoverySession: wasRecoveryMode,
        });

        if (wasRecoveryMode) {
          handleAccountIdentityTransition(null);
          set({
            status: 'unauthenticated',
            workspaceMode: 'local_only',
            user: null,
            pendingRecoveryEmail: null,
            isPasswordRecoveryMode: false,
            isSubmitting: false,
            lastError: null,
            lastErrorCode: null,
            lastErrorMessageKey: null,
          });
        } else {
          set({
            user,
            isPasswordRecoveryMode: false,
            isSubmitting: false,
            lastError: null,
            lastErrorCode: null,
            lastErrorMessageKey: null,
          });
        }
        return user;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    signOut: async () => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        await authService.signOut();
      } catch {
        // Still clear local session state even if network signOut fails
      } finally {
        clearDemoSessionStorage();
        clearLatestAuthenticatedUserName();
        handleAccountIdentityTransition(null);
        set({
          status: 'unauthenticated',
          workspaceMode: 'local_only',
          user: null,
          pendingVerificationEmail: null,
          pendingRecoveryEmail: null,
          isPasswordRecoveryMode: false,
          isSubmitting: false,
          lastError: null,
          lastErrorCode: null,
          lastErrorMessageKey: null,
        });
      }
    },

    requestAccountDeletion: async (params) => {
      set({
        isSubmitting: true,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
      });
      try {
        const res = await authService.requestAccountDeletion(params);
        set({ isSubmitting: false });
        return res;
      } catch (err) {
        const { lastError, lastErrorCode, lastErrorMessageKey, mapped } =
          captureErrorState(err);
        set({
          isSubmitting: false,
          lastError,
          lastErrorCode,
          lastErrorMessageKey,
        });
        throw mapped;
      }
    },

    resetForTesting: () => {
      clearDemoSessionStorage();
      clearLatestAuthenticatedUserName();
      handleAccountIdentityTransition(null);
      set({
        status: getInitialStatus(),
        workspaceMode: 'local_only',
        isInitialized: !isSupabaseConfigured(),
        user: null,
        pendingVerificationEmail: null,
        pendingRecoveryEmail: null,
        isPasswordRecoveryMode: false,
        isSubmitting: false,
        lastError: null,
        lastErrorCode: null,
        lastErrorMessageKey: null,
        lastAuthEvent: null,
      });
    },
  };
});
