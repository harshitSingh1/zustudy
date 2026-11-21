import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';

export const ALLOWLISTED_ADMIN_EMAILS = Object.freeze([
  'sharshitsingh007@gmail.com',
]);

export const ADMIN_AUTH_TIMEOUT_MS = 7500;

export function normalizeEmail(email: string | null | undefined): string {
  if (!email) return '';
  return email.trim().toLowerCase();
}

export function isAllowlistedAdminEmail(email: string | null | undefined): boolean {
  const clean = normalizeEmail(email);
  return ALLOWLISTED_ADMIN_EMAILS.includes(clean);
}

export type AdminVerificationStatus = 'authorized' | 'unauthorized' | 'error';

export type AdminAuthErrorCode =
  | 'migration_missing'
  | 'permission_denied'
  | 'network_error'
  | 'timeout'
  | 'session_expired'
  | 'unknown'
  | null;

export interface AdminAuthCheckResult {
  isAdmin: boolean;
  role: 'admin' | 'super_admin' | 'content_reviewer' | null;
  email: string | null;
  userId: string | null;
  status: AdminVerificationStatus;
  errorCode: AdminAuthErrorCode;
  errorMessage: string | null;
}

interface SupabaseErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

export function classifySupabaseAdminError(err: unknown): {
  code: Exclude<AdminAuthErrorCode, null>;
  message: string;
} {
  if (!err) {
    return {
      code: 'unknown',
      message: 'Administrator access could not be verified.',
    };
  }

  const errObj = err as SupabaseErrorLike;
  const rawCode = typeof errObj.code === 'string' ? errObj.code.trim().toUpperCase() : '';
  const rawMessage =
    typeof errObj.message === 'string'
      ? errObj.message
      : err instanceof Error
        ? err.message
        : String(err);

  if (/timed?\s*out/i.test(rawMessage) || rawCode === 'ETIMEDOUT') {
    return {
      code: 'timeout',
      message:
        'Verification timed out while contacting the database. Please check your connection and try again.',
    };
  }

  if (
    rawCode === 'PGRST205' ||
    rawCode === 'PGRST202' ||
    rawCode === '42P01' ||
    rawCode === '42883' ||
    /schema cache|Could not find the (table|function)|relation .* does not exist|function .* does not exist/i.test(
      rawMessage,
    )
  ) {
    return {
      code: 'migration_missing',
      message:
        'Database schema migrations have not been applied to the connected Supabase project (missing public.admin_roles table or public.is_admin() function).',
    };
  }

  if (
    rawCode === '42501' ||
    rawCode === 'PGRST301' ||
    /permission denied|row-level security/i.test(rawMessage)
  ) {
    return {
      code: 'permission_denied',
      message:
        'Database security policy rejected the administrator verification query. Ensure the latest RLS migration has been applied.',
    };
  }

  if (/jwt|token|session|expired|unauthorized/i.test(rawMessage)) {
    return {
      code: 'session_expired',
      message: 'Your authentication session has expired. Please sign in again.',
    };
  }

  if (/fetch|network|failed to fetch|offline|load failed/i.test(rawMessage)) {
    return {
      code: 'network_error',
      message:
        'Network error while verifying administrator access. Please check your internet connection and try again.',
    };
  }

  return {
    code: 'unknown',
    message: rawMessage || 'Administrator access could not be verified.',
  };
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, ms);

    Promise.resolve(promise)
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

let inFlightVerification: Promise<AdminAuthCheckResult> | null = null;

/**
 * Authoritative admin verification.
 * 1. Checks Supabase session & queries `public.admin_roles` and `public.is_admin()` RPC.
 * 2. Strict defense-in-depth: Requires verified email to match the strict allowlist (`sharshitsingh007@gmail.com`).
 * 3. Never hangs indefinitely: enforces an explicit timeout and classifies missing-migration (`PGRST205`/`PGRST202`), RLS, or network errors into a terminal `'error'` status.
 */
export async function verifyAdminStatus(options?: {
  force?: boolean;
  timeoutMs?: number;
}): Promise<AdminAuthCheckResult> {
  if (inFlightVerification && !options?.force) {
    return inFlightVerification;
  }

  const timeoutMs = options?.timeoutMs ?? ADMIN_AUTH_TIMEOUT_MS;

  const runVerification = async (): Promise<AdminAuthCheckResult> => {
    const authState = useAuthStore.getState();
    const clientUser = authState.user;

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const {
            data: { user },
            error: getUserError,
          } = await withTimeout(
            supabase.auth.getUser(),
            timeoutMs,
            'Administrator session verification timed out.',
          );

          if (getUserError && !user && authState.workspaceMode === 'cloud_authenticated') {
            const classified = classifySupabaseAdminError(getUserError);
            return {
              isAdmin: false,
              role: null,
              email: normalizeEmail(clientUser?.email) || null,
              userId: clientUser?.id ?? null,
              status: 'error',
              errorCode: classified.code,
              errorMessage: classified.message,
            };
          }

          if (user) {
            const userEmail = normalizeEmail(user.email);
            const isEmailVerified = Boolean(user.email_confirmed_at);

            // Both the authoritative Supabase user and the deployment's strict
            // email allowlist must agree before any database role can grant access.
            // A stale or mistakenly assigned admin_roles row must never bypass
            // the allowlist, even if is_admin() returns true.
            if (!isEmailVerified || !isAllowlistedAdminEmail(userEmail)) {
              return {
                isAdmin: false,
                role: null,
                email: userEmail || null,
                userId: user.id,
                status: 'unauthorized',
                errorCode: null,
                errorMessage: null,
              };
            }

            interface RoleRow {
              role: string;
            }
            const client = supabase as unknown as {
              from: (table: string) => {
                select: (col: string) => {
                  eq: (col: string, val: string) => {
                    maybeSingle: () => PromiseLike<{
                      data: RoleRow | null;
                      error: SupabaseErrorLike | null;
                    }>;
                  };
                };
              };
              rpc: (
                fn: string,
              ) => PromiseLike<{ data: boolean | string | null; error: SupabaseErrorLike | null }>;
            };

            // 1. Authoritative database check via public.is_admin() RPC
            const { data: rpcIsAdmin, error: rpcError } = await withTimeout(
              client.rpc('is_admin'),
              timeoutMs,
              'Database RPC public.is_admin() timed out.',
            );

            if (!rpcError && rpcIsAdmin === true) {
              // Fetch authoritative role string via get_my_admin_role() or public.admin_roles
              const { data: rpcRole, error: roleRpcErr } = await withTimeout(
                client.rpc('get_my_admin_role'),
                timeoutMs,
                'Database RPC public.get_my_admin_role() timed out.',
              );

              if (
                !roleRpcErr &&
                typeof rpcRole === 'string' &&
                (rpcRole === 'admin' || rpcRole === 'super_admin' || rpcRole === 'content_reviewer')
              ) {
                return {
                  isAdmin: true,
                  role: rpcRole,
                  email: userEmail,
                  userId: user.id,
                  status: 'authorized',
                  errorCode: null,
                  errorMessage: null,
                };
              }

              return {
                isAdmin: true,
                role: 'admin',
                email: userEmail,
                userId: user.id,
                status: 'authorized',
                errorCode: null,
                errorMessage: null,
              };
            }

            if (!rpcError && rpcIsAdmin === false) {
              return {
                isAdmin: false,
                role: null,
                email: userEmail,
                userId: user.id,
                status: 'unauthorized',
                errorCode: null,
                errorMessage: null,
              };
            }

            // 2. Fallback check against public.admin_roles table if RPC returned an error
            const { data: roleRows, error: roleError } = await withTimeout(
              client.from('admin_roles').select('role').eq('user_id', user.id).maybeSingle(),
              timeoutMs,
              'Database query for public.admin_roles timed out.',
            );

            if (
              !roleError &&
              roleRows?.role &&
              (roleRows.role === 'admin' ||
                roleRows.role === 'super_admin' ||
                roleRows.role === 'content_reviewer') &&
              isAllowlistedAdminEmail(userEmail)
            ) {
              return {
                isAdmin: true,
                role: roleRows.role,
                email: userEmail,
                userId: user.id,
                status: 'authorized',
                errorCode: null,
                errorMessage: null,
              };
            }

            if (rpcError || roleError) {
              const classified = classifySupabaseAdminError(rpcError ?? roleError);
              return {
                isAdmin: false,
                role: null,
                email: userEmail,
                userId: user.id,
                status: 'error',
                errorCode: classified.code,
                errorMessage: classified.message,
              };
            }

            return {
              isAdmin: false,
              role: null,
              email: userEmail,
              userId: user.id,
              status: 'unauthorized',
              errorCode: null,
              errorMessage: null,
            };
          }
        } catch (err) {
          if (authState.workspaceMode === 'cloud_authenticated') {
            const classified = classifySupabaseAdminError(err);
            return {
              isAdmin: false,
              role: null,
              email: normalizeEmail(clientUser?.email) || null,
              userId: clientUser?.id ?? null,
              status: 'error',
              errorCode: classified.code,
              errorMessage: classified.message,
            };
          }
        }
      }
    }

    // Security hardening: In production builds or whenever Supabase is configured,
    // NEVER authorize admin access from client-side store state alone.
    const allowLocalDevFallback =
      !isSupabaseConfigured() &&
      !(typeof import.meta !== 'undefined' && import.meta.env?.PROD === true);

    if (allowLocalDevFallback && clientUser && clientUser.email) {
      const normalized = normalizeEmail(clientUser.email);
      const verified = clientUser.emailVerified !== false;
      if (isAllowlistedAdminEmail(normalized) && verified) {
        return {
          isAdmin: true,
          role: 'super_admin',
          email: normalized,
          userId: clientUser.id,
          status: 'authorized',
          errorCode: null,
          errorMessage: null,
        };
      }
      return {
        isAdmin: false,
        role: null,
        email: normalized,
        userId: clientUser.id,
        status: 'unauthorized',
        errorCode: null,
        errorMessage: null,
      };
    }

    return {
      isAdmin: false,
      role: null,
      email: null,
      userId: null,
      status: 'unauthorized',
      errorCode: null,
      errorMessage: null,
    };
  };

  inFlightVerification = runVerification().finally(() => {
    inFlightVerification = null;
  });

  return inFlightVerification;
}

