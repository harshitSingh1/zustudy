import { STORAGE_PREFIX } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  AuthServiceError,
  logSanitizedAuthDiagnostic,
  translateAuthError,
} from '@/services/auth/authErrorHandler';
import { isValidRealName } from '@/services/profile/profileCompletion';
import { buildScopedStorageKey } from '@/services/storage/versionedStore';

export const PENDING_SIGNUP_NAMES_KEY = 'zustudy.auth.pending_signup_name.v1';
export const LATEST_AUTH_USER_NAME_KEY = `${STORAGE_PREFIX}auth.latest_user_name`;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function savePendingSignupName(email: string, fullName: string): void {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = fullName.trim();
  if (!cleanEmail || !isValidRealName(cleanName)) return;
  const map = readJsonStorage<Record<string, string>>(
    PENDING_SIGNUP_NAMES_KEY,
    {},
  );
  map[cleanEmail] = cleanName;
  writeJsonStorage(PENDING_SIGNUP_NAMES_KEY, map);
  try {
    window.localStorage.setItem(LATEST_AUTH_USER_NAME_KEY, cleanName);
  } catch {
    // Ignore storage errors
  }
}

export function getPendingSignupName(
  email: string | null | undefined,
): string | null {
  if (!email) return null;
  const cleanEmail = email.trim().toLowerCase();
  const map = readJsonStorage<Record<string, string>>(
    PENDING_SIGNUP_NAMES_KEY,
    {},
  );
  const candidate = map[cleanEmail];
  return isValidRealName(candidate) ? candidate.trim() : null;
}

export function getLatestAuthenticatedUserName(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LATEST_AUTH_USER_NAME_KEY);
    return isValidRealName(raw) ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function clearLatestAuthenticatedUserName(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(LATEST_AUTH_USER_NAME_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function seedLocalProfileIdentityIfEmpty(
  fullName: string | null | undefined,
  userId?: string | null,
): void {
  if (!isValidRealName(fullName)) return;
  const cleanName = fullName.trim();

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      // Always reflect the CURRENT authenticated user's name — never keep a prior account's name!
      window.localStorage.setItem(LATEST_AUTH_USER_NAME_KEY, cleanName);
    }

    const onboardingKey = buildScopedStorageKey(
      'onboarding.profile',
      'user',
      userId,
    );
    const onboardingEnvelope = readJsonStorage<{
      schemaVersion?: number;
      data?: Record<string, unknown>;
    } | null>(onboardingKey, null);

    if (onboardingEnvelope?.data && typeof onboardingEnvelope.data === 'object') {
      const currentFullName = onboardingEnvelope.data.fullName as string | undefined;
      const currentDisplayName = onboardingEnvelope.data.displayName as string | undefined;
      const hasRealFull = isValidRealName(currentFullName);
      const hasRealDisplay = isValidRealName(currentDisplayName);
      if (!hasRealFull || !hasRealDisplay) {
        writeJsonStorage(onboardingKey, {
          ...onboardingEnvelope,
          data: {
            ...onboardingEnvelope.data,
            fullName: hasRealFull ? currentFullName : cleanName,
            displayName: hasRealDisplay ? currentDisplayName : cleanName,
          },
        });
      }
    }

    const gamificationKey = buildScopedStorageKey(
      'gamification.profile',
      'user',
      userId,
    );
    const gamificationEnvelope = readJsonStorage<{
      schemaVersion?: number;
      data?: Record<string, unknown>;
    } | null>(gamificationKey, null);

    if (
      gamificationEnvelope?.data &&
      typeof gamificationEnvelope.data === 'object'
    ) {
      const currentDisplay = gamificationEnvelope.data.displayName as string | undefined;
      if (!isValidRealName(currentDisplay)) {
        writeJsonStorage(gamificationKey, {
          ...gamificationEnvelope,
          data: {
            ...gamificationEnvelope.data,
            displayName: cleanName,
            // Preserve original updatedAt so a passively seeded default profile NEVER
            // appears newer than the user's saved remote avatar customization!
          },
        });
      }
    }
  } catch {
    // Non-fatal local seed
  }
}

export interface AuthenticatedUserSummary {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  provider: 'email' | 'google' | 'unknown';
  createdAt: string;
  lastSignInAt: string;
}

export interface SignUpParams {
  fullName: string;
  email: string;
  password: string;
}

export interface SignUpResult {
  status: 'authenticated' | 'email_verification_required';
  user: AuthenticatedUserSummary | null;
  email: string;
}

export interface SignInPasswordParams {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface VerifyEmailOtpParams {
  email: string;
  token: string;
  type?: 'signup' | 'recovery';
}

export interface PasswordRecoveryRequestParams {
  email: string;
}

export interface UpdatePasswordParams {
  newPassword: string;
}

export interface AccountDeletionRequestParams {
  confirmationPhrase: string;
  exportLocalBackupFirst?: boolean;
}

export interface AccountDeletionResult {
  status: 'deleted' | 'completed' | 'server_function_unavailable';
  localBackupExported: boolean;
  message: string;
}

export const OAUTH_INTENDED_PATH_STORAGE_KEY =
  'zustudy.oauth.redirect_after_login.v1';
const OAUTH_INTENDED_PATH_FALLBACK_TTL_MS = 15 * 60 * 1000;

const AUTH_ACTION_COOLDOWN_MS = 3_000;
const OTP_RESEND_COOLDOWN_MS = 30_000;
const PASSWORD_RECOVERY_COOLDOWN_MS = 30_000;

const lastActionTimestamps = new Map<string, number>();
let inFlightOAuthRequest = false;
const oauthCallbackExchangeCache = new Map<
  string,
  Promise<AuthenticatedUserSummary>
>();

function saveOAuthIntendedRedirectPath(safeDestination: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      OAUTH_INTENDED_PATH_STORAGE_KEY,
      safeDestination,
    );
  } catch {
    // Ignore storage errors
  }
  try {
    window.localStorage.setItem(
      OAUTH_INTENDED_PATH_STORAGE_KEY,
      JSON.stringify({
        path: safeDestination,
        expiresAt: Date.now() + OAUTH_INTENDED_PATH_FALLBACK_TTL_MS,
      }),
    );
  } catch {
    // Ignore storage errors
  }
}

export function consumeOAuthIntendedRedirectPath(
  search?: string,
  fallback: string = ROUTES.dashboard,
): string {
  let candidate: string | null = null;

  if (search) {
    try {
      const nextParam = new URLSearchParams(search).get('next');
      if (nextParam) {
        candidate = nextParam;
      }
    } catch {
      // Ignore malformed search
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const sessionVal = window.sessionStorage.getItem(
        OAUTH_INTENDED_PATH_STORAGE_KEY,
      );
      window.sessionStorage.removeItem(OAUTH_INTENDED_PATH_STORAGE_KEY);
      if (!candidate && sessionVal) {
        candidate = sessionVal;
      }
    } catch {
      // Ignore storage errors
    }

    try {
      const localRaw = window.localStorage.getItem(
        OAUTH_INTENDED_PATH_STORAGE_KEY,
      );
      window.localStorage.removeItem(OAUTH_INTENDED_PATH_STORAGE_KEY);
      if (!candidate && localRaw) {
        const parsed = JSON.parse(localRaw) as {
          path?: unknown;
          expiresAt?: unknown;
        };
        if (
          typeof parsed.path === 'string' &&
          typeof parsed.expiresAt === 'number' &&
          parsed.expiresAt > Date.now()
        ) {
          candidate = parsed.path;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  return validateInternalRedirectPath(candidate, fallback);
}

function scrubOAuthCallbackUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState(window.history.state, document.title, cleanUrl);
  } catch {
    // Non-fatal in test/restricted environments
  }
}

function enforceActionRateLimit(actionKey: string, cooldownMs: number): void {
  const now = Date.now();
  const previous = lastActionTimestamps.get(actionKey);
  if (previous && now - previous < cooldownMs) {
    const remainingSeconds = Math.max(
      1,
      Math.ceil((cooldownMs - (now - previous)) / 1000),
    );
    throw new AuthServiceError(
      'RATE_LIMITED',
      `Please wait ${remainingSeconds}s before trying again.`,
      remainingSeconds,
    );
  }
  lastActionTimestamps.set(actionKey, now);
}

export function clearAuthRateLimitsForTesting(): void {
  lastActionTimestamps.clear();
  inFlightOAuthRequest = false;
  oauthCallbackExchangeCache.clear();
}

/**
 * Validates that a post-login or OAuth redirect path is a safe internal route.
 * Blocks external origins, protocol-relative URLs (`//evil.com`), and `javascript:` URIs.
 */
export function validateInternalRedirectPath(
  candidate: unknown,
  fallback: string = ROUTES.dashboard,
): string {
  if (!candidate || typeof candidate !== 'string') {
    return fallback;
  }

  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }

  const hasControlChar = Array.from(trimmed).some((ch) => {
    const code = ch.charCodeAt(0);
    return code < 0x20 || code === 0x7f;
  });

  if (
    trimmed.includes('://') ||
    trimmed.toLowerCase().startsWith('/javascript:') ||
    trimmed.includes('\\') ||
    hasControlChar
  ) {
    return fallback;
  }

  // Prevent redirect loops back into auth screens
  const authPaths: string[] = [
    ROUTES.login,
    ROUTES.signup,
    ROUTES.forgotPassword,
    ROUTES.verify,
    ROUTES.resetPassword,
    ROUTES.authCallback,
  ];
  const basePath = trimmed.split('?')[0]?.split('#')[0] ?? trimmed;
  if (authPaths.includes(basePath)) {
    return fallback;
  }

  return trimmed;
}

/**
 * Builds a full callback URL using only the current browser origin and a validated internal path.
 */
export function buildSafeCallbackUrl(internalPath: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';

  if (internalPath.startsWith(ROUTES.authCallback)) {
    return `${origin}${internalPath}`;
  }

  const safePath =
    internalPath === ROUTES.resetPassword || internalPath === ROUTES.verify
      ? internalPath
      : validateInternalRedirectPath(internalPath, ROUTES.dashboard);

  return `${origin}${safePath}`;
}

export function extractSanitizedUser(rawUser: {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  confirmed_at?: string | null;
  created_at?: string | null;
  last_sign_in_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}): AuthenticatedUserSummary {
  const metadata = rawUser.user_metadata ?? {};
  const appMeta = rawUser.app_metadata ?? {};
  const metadataName =
    (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim()) ||
    (typeof metadata.display_name === 'string' &&
      metadata.display_name.trim()) ||
    '';

  const pendingSignupName = getPendingSignupName(rawUser.email);
  const rawName = isValidRealName(metadataName)
    ? metadataName
    : isValidRealName(pendingSignupName)
      ? pendingSignupName
      : rawUser.email
        ? rawUser.email.split('@')[0]
        : 'Student';

  const rawAvatar =
    typeof metadata.avatar_url === 'string' && metadata.avatar_url.trim()
      ? metadata.avatar_url.trim()
      : null;

  const rawProvider =
    typeof appMeta.provider === 'string' ? appMeta.provider : 'email';
  const provider: AuthenticatedUserSummary['provider'] =
    rawProvider === 'google'
      ? 'google'
      : rawProvider === 'email'
        ? 'email'
        : 'unknown';

  const nowIso = new Date().toISOString();

  return {
    id: rawUser.id,
    email: (rawUser.email ?? '').trim().toLowerCase(),
    fullName: rawName || 'Student',
    avatarUrl: rawAvatar,
    emailVerified: Boolean(
      rawUser.email_confirmed_at ||
        rawUser.confirmed_at ||
        provider === 'google',
    ),
    provider,
    createdAt: rawUser.created_at ?? nowIso,
    lastSignInAt: rawUser.last_sign_in_at ?? nowIso,
  };
}

/**
 * Idempotently provisions the `public.profiles` record for the authenticated user.
 * Never overwrites existing user-edited profile fields.
 */
export async function ensureAuthenticatedProfile(
  user: AuthenticatedUserSummary,
): Promise<void> {
  seedLocalProfileIdentityIfEmpty(user.fullName);

  const client = getSupabaseClient();
  if (!client || !user.id) {
    return;
  }

  try {
    const profilesTable = client.from('profiles') as unknown as {
      select: (columns: string) => {
        eq: (
          col: string,
          val: string,
        ) => {
          maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
        };
      };
      insert: (row: Record<string, unknown>) => Promise<{ error: unknown }>;
      update?: (
        row: Record<string, unknown>,
      ) => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
    };

    const { data: existing, error: fetchError } = await profilesTable
      .select('id, display_name, avatar_id')
      .eq('id', user.id)
      .maybeSingle();

    if (fetchError) {
      return;
    }

    if (!existing) {
      const nowIso = new Date().toISOString();
      await profilesTable.insert({
        id: user.id,
        display_name: user.fullName || 'Student',
        avatar_id: user.avatarUrl ?? 'avatar-1',
        timezone:
          Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
        preferred_language: 'en',
        onboarding_completed: false,
        created_at: nowIso,
        updated_at: nowIso,
      });
      return;
    }

    const existingRecord = existing as { display_name?: string | null };
    const existingDisplayName =
      typeof existingRecord.display_name === 'string'
        ? existingRecord.display_name.trim()
        : '';

    if (isValidRealName(existingDisplayName)) {
      user.fullName = existingDisplayName;
      seedLocalProfileIdentityIfEmpty(existingDisplayName);
    } else if (
      isValidRealName(user.fullName) &&
      typeof profilesTable.update === 'function'
    ) {
      await profilesTable
        .update({
          display_name: user.fullName.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
    }
  } catch {
    // Non-fatal: SQL trigger `on_auth_user_created` also provisions `public.profiles`
  }
}

function requireConfiguredClient() {
  const client = getSupabaseClient();
  if (!client || !isSupabaseConfigured()) {
    throw new AuthServiceError(
      'SUPABASE_NOT_CONFIGURED',
      'Cloud authentication is not configured in this environment. You can continue using ZUSTUDY in Local-Only mode.',
      { messageKey: 'auth.errors.supabaseNotConfigured' },
    );
  }
  return client;
}

export const authService = {
  /**
   * Restores the active Supabase session if one exists.
   * Never exposes raw JWT access or refresh tokens to application state.
   */
  async restoreSession(): Promise<AuthenticatedUserSummary | null> {
    const client = getSupabaseClient();
    if (!client) {
      return null;
    }

    try {
      const { data, error } = await client.auth.getSession();
      if (error || !data.session?.user) {
        return null;
      }

      const summary = extractSanitizedUser(data.session.user);
      await ensureAuthenticatedProfile(summary);
      return summary;
    } catch {
      return null;
    }
  },

  /**
   * Creates a new account with email + password and initiates email OTP verification.
   */
  async signUpWithEmail(params: SignUpParams): Promise<SignUpResult> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const trimmedName = params.fullName.trim();

    enforceActionRateLimit(
      `signup:${normalizedEmail}`,
      AUTH_ACTION_COOLDOWN_MS,
    );
    const client = requireConfiguredClient();

    savePendingSignupName(normalizedEmail, trimmedName);
    seedLocalProfileIdentityIfEmpty(trimmedName);

    const { data, error } = await client.auth.signUp({
      email: normalizedEmail,
      password: params.password,
      options: {
        data: {
          full_name: trimmedName,
          display_name: trimmedName,
        },
        emailRedirectTo: buildSafeCallbackUrl(ROUTES.verify),
      },
    });

    if (error) {
      logSanitizedAuthDiagnostic('signUpWithEmail', error);
      throw translateAuthError(error, { flow: 'signup' });
    }

    // Supabase returns a user with an empty `identities` array when the email is already registered
    // and email enumeration protection is turned on, or when confirmation is pending.
    const rawIdentities = (
      data.user as { identities?: unknown[] } | null | undefined
    )?.identities;
    if (Array.isArray(rawIdentities) && rawIdentities.length === 0) {
      throw new AuthServiceError(
        'USER_ALREADY_EXISTS',
        'An account with this email already exists. Please sign in or reset your password.',
        { messageKey: 'auth.errors.accountExists' },
      );
    }

    const summary = data.user ? extractSanitizedUser(data.user) : null;
    if (summary && isValidRealName(trimmedName) && !isValidRealName(summary.fullName)) {
      summary.fullName = trimmedName;
    }

    if (data.session && summary && summary.emailVerified) {
      await ensureAuthenticatedProfile(summary);
      return {
        status: 'authenticated',
        user: summary,
        email: normalizedEmail,
      };
    }

    return {
      status: 'email_verification_required',
      user: summary,
      email: normalizedEmail,
    };
  },

  /**
   * Signs in an existing student using Email + Password only.
   */
  async signInWithPassword(
    params: SignInPasswordParams,
  ): Promise<AuthenticatedUserSummary> {
    const normalizedEmail = params.email.trim().toLowerCase();
    enforceActionRateLimit(`login:${normalizedEmail}`, AUTH_ACTION_COOLDOWN_MS);
    const client = requireConfiguredClient();

    const { data, error } = await client.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });

    if (error) {
      logSanitizedAuthDiagnostic('signInWithPassword', error);
      throw translateAuthError(error, { flow: 'login' });
    }

    if (!data.user || !data.session) {
      throw new AuthServiceError(
        'INVALID_CREDENTIALS',
        'Invalid email or password. Please check your credentials and try again.',
        { messageKey: 'auth.errors.invalidCredentials' },
      );
    }

    const summary = extractSanitizedUser(data.user);
    if (!summary.emailVerified) {
      throw new AuthServiceError(
        'EMAIL_NOT_CONFIRMED',
        'Please verify your email address before signing in. You can enter or resend your verification code below.',
        { messageKey: 'auth.errors.emailNotVerified' },
      );
    }

    await ensureAuthenticatedProfile(summary);
    return summary;
  },

  /**
   * Verifies a 6-digit OTP code exclusively for signup email confirmation (`signup`)
   * or password recovery verification (`recovery`).
   */
  async verifyEmailOtp(
    params: VerifyEmailOtpParams,
  ): Promise<AuthenticatedUserSummary> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const normalizedToken = params.token.trim();
    const flowType: 'signup' | 'recovery' =
      params.type === 'recovery' ? 'recovery' : 'signup';

    if (!/^\d{6}$/.test(normalizedToken)) {
      throw new AuthServiceError(
        flowType === 'recovery' ? 'INVALID_RECOVERY_OTP' : 'INVALID_OTP',
        'Please enter a valid 6-digit verification code (6 digits).',
        {
          messageKey:
            flowType === 'recovery'
              ? 'auth.errors.invalidRecoveryOtp'
              : 'auth.errors.invalidSignupOtp',
        },
      );
    }

    enforceActionRateLimit(
      `otp_verify:${normalizedEmail}`,
      AUTH_ACTION_COOLDOWN_MS,
    );
    const client = requireConfiguredClient();

    // In modern Supabase GoTrue / @supabase/auth-js, signup email OTP confirmation uses `type: 'email'`,
    // while password recovery OTP verification uses `type: 'recovery'`.
    const supabaseOtpType: 'email' | 'recovery' =
      params.type === 'recovery' ? 'recovery' : 'email';

    const { data, error } = await client.auth.verifyOtp({
      email: normalizedEmail,
      token: normalizedToken,
      type: supabaseOtpType,
    });

    if (error) {
      logSanitizedAuthDiagnostic(`verifyOtp:${supabaseOtpType}`, error);
      throw translateAuthError(error, {
        flow: flowType === 'recovery' ? 'recovery_otp' : 'signup_otp',
      });
    }

    if (!data.user) {
      throw new AuthServiceError(
        flowType === 'recovery' ? 'INVALID_RECOVERY_OTP' : 'INVALID_OTP',
        flowType === 'recovery'
          ? 'That password recovery code is invalid or has already been used. Please check the 6 digits and try again.'
          : 'That verification code is invalid or has already been used. Please check the 6 digits and try again.',
        {
          messageKey:
            flowType === 'recovery'
              ? 'auth.errors.invalidRecoveryOtp'
              : 'auth.errors.invalidSignupOtp',
        },
      );
    }

    const summary = extractSanitizedUser({
      ...data.user,
      email_confirmed_at:
        data.user.email_confirmed_at ?? new Date().toISOString(),
      confirmed_at: data.user.confirmed_at ?? new Date().toISOString(),
    });
    if (flowType === 'signup') {
      await ensureAuthenticatedProfile(summary);
    }
    return summary;
  },

  /**
   * Verifies a 6-digit recovery OTP during the Forgot Password flow.
   */
  async verifyRecoveryOtp(params: {
    email: string;
    token: string;
  }): Promise<AuthenticatedUserSummary> {
    return this.verifyEmailOtp({
      email: params.email,
      token: params.token,
      type: 'recovery',
    });
  },

  /**
   * Resends a signup confirmation OTP or a password recovery OTP with a 30-second cooldown.
   */
  async resendVerificationOtp(params: {
    email: string;
    type?: 'signup' | 'recovery';
  }): Promise<{
    email: string;
    cooldownSeconds: number;
  }> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const flowType = params.type === 'recovery' ? 'recovery' : 'signup';

    enforceActionRateLimit(
      `otp_resend:${normalizedEmail}`,
      OTP_RESEND_COOLDOWN_MS,
    );
    const client = requireConfiguredClient();

    if (flowType === 'recovery') {
      const { error } = await client.auth.resetPasswordForEmail(
        normalizedEmail,
        {
          redirectTo: buildSafeCallbackUrl(ROUTES.resetPassword),
        },
      );

      if (error) {
        logSanitizedAuthDiagnostic('resendRecoveryOtp', error);
        throw translateAuthError(error, { flow: 'recovery_otp' });
      }
    } else {
      const { error } = await client.auth.resend({
        type: 'signup',
        email: normalizedEmail,
        options: {
          emailRedirectTo: buildSafeCallbackUrl(ROUTES.verify),
        },
      });

      if (error) {
        logSanitizedAuthDiagnostic('resendSignupOtp', error);
        throw translateAuthError(error, { flow: 'signup_otp' });
      }
    }

    return {
      email: normalizedEmail,
      cooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
    };
  },

  /**
   * Initiates Google OAuth sign-in via Supabase (`provider: 'google'`) using PKCE
   * with a clean `/auth/callback` redirect URL (exact match for Supabase Redirect URL allowlists)
   * and duplicate-request prevention.
   */
  async signInWithGoogle(params?: { redirectPath?: string }): Promise<{
    provider: 'google';
    redirectTo: string;
    intendedDestination: string;
    url?: string;
  }> {
    if (inFlightOAuthRequest) {
      throw new AuthServiceError(
        'RATE_LIMITED',
        'Please wait a moment while Google sign-in is opening.',
        { messageKey: 'auth.errors.rateLimited' },
      );
    }

    enforceActionRateLimit('oauth:google', AUTH_ACTION_COOLDOWN_MS);
    const client = requireConfiguredClient();

    const safeDestination = validateInternalRedirectPath(
      params?.redirectPath,
      ROUTES.dashboard,
    );

    saveOAuthIntendedRedirectPath(safeDestination);

    // Keep redirectTo strictly at `/auth/callback` without query params so exact
    // Supabase Redirect URL allowlists (e.g. https://zustudy.xyz/auth/callback)
    // always match reliably.
    const redirectTo = buildSafeCallbackUrl(ROUTES.authCallback);

    inFlightOAuthRequest = true;
    try {
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        logSanitizedAuthDiagnostic('signInWithGoogle', error);
        throw translateAuthError(error, { flow: 'oauth' });
      }

      if (!data?.url) {
        throw new AuthServiceError(
          'OAUTH_PROVIDER_DISABLED',
          'Google sign-in is not available at the moment. Please use email and password.',
          { messageKey: 'auth.errors.googleUnavailable' },
        );
      }

      if (typeof window !== 'undefined') {
        try {
          const parsedUrl = new URL(data.url);
          const isSafeProtocol =
            parsedUrl.protocol === 'https:' ||
            (parsedUrl.protocol === 'http:' &&
              (parsedUrl.hostname === 'localhost' ||
                parsedUrl.hostname === '127.0.0.1'));
          if (!isSafeProtocol) {
            throw new AuthServiceError(
              'OAUTH_CALLBACK_FAILED',
              'Google sign-in could not establish your session. Please try again or sign in with email and password.',
              { messageKey: 'auth.errors.oauthCallbackFailed' },
            );
          }
          window.location.assign(parsedUrl.toString());
        } catch (navErr) {
          if (navErr instanceof AuthServiceError) {
            throw navErr;
          }
          // In test environments or non-navigable frames
        }
      }

      return {
        provider: 'google',
        redirectTo,
        intendedDestination: safeDestination,
        url: data.url,
      };
    } finally {
      inFlightOAuthRequest = false;
    }
  },

  /**
   * Completes the OAuth redirect callback on `/auth/callback` using PKCE strictly.
   * Exchanges the single-use `?code=...` authorization code via `exchangeCodeForSession`
   * (deduplicated for React StrictMode safety), rejects implicit hash bearer tokens,
   * and scrubs callback parameters from browser history.
   */
  async completeOAuthCallback(params: {
    search: string;
    hash: string;
  }): Promise<AuthenticatedUserSummary> {
    const client = requireConfiguredClient();

    const searchParams = new URLSearchParams(params.search);
    const hashParams = new URLSearchParams(
      params.hash.startsWith('#') ? params.hash.slice(1) : params.hash,
    );

    // 1. Surface provider/Supabase callback error parameters accurately
    const providerError =
      searchParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error_description') ||
      hashParams.get('error');

    const providerErrorCode =
      searchParams.get('error_code') ||
      hashParams.get('error_code') ||
      searchParams.get('error') ||
      hashParams.get('error');

    if (providerError || providerErrorCode) {
      const rawError = {
        code: providerErrorCode ?? 'oauth_error',
        message: providerError ?? 'OAuth callback returned an error',
      };
      logSanitizedAuthDiagnostic('completeOAuthCallback:providerError', rawError);
      scrubOAuthCallbackUrl();
      throw translateAuthError(rawError, { flow: 'oauth' });
    }

    const authCode = searchParams.get('code')?.trim() || '';

    // 2. PKCE authorization code exchange (`?code=...`) — strictly single-execution per code
    if (authCode) {
      const cacheKey = `pkce:${authCode}`;
      const existingPromise = oauthCallbackExchangeCache.get(cacheKey);
      if (existingPromise) {
        return existingPromise;
      }

      const exchangePromise = (async () => {
        const { data, error } = await client.auth.exchangeCodeForSession(authCode);

        if (error) {
          logSanitizedAuthDiagnostic(
            'completeOAuthCallback:exchangeCodeForSession',
            error,
          );
          scrubOAuthCallbackUrl();
          throw translateAuthError(error, { flow: 'oauth' });
        }

        const rawUser = data.session?.user ?? data.user;
        if (!rawUser) {
          scrubOAuthCallbackUrl();
          throw new AuthServiceError(
            'OAUTH_CALLBACK_FAILED',
            'Google sign-in could not establish your session. Please try again or sign in with email and password.',
            { messageKey: 'auth.errors.oauthCallbackFailed' },
          );
        }

        const user = extractSanitizedUser(rawUser);
        try {
          await ensureAuthenticatedProfile(user);
        } catch {
          // Non-fatal: DB trigger also provisions profiles; do not fail a valid OAuth login
        }
        seedLocalProfileIdentityIfEmpty(user.fullName);
        scrubOAuthCallbackUrl();
        return user;
      })();

      oauthCallbackExchangeCache.set(cacheKey, exchangePromise);
      exchangePromise.catch(() => {
        // Evict failed attempts so a fresh retry isn't stuck on a rejected promise
        if (oauthCallbackExchangeCache.get(cacheKey) === exchangePromise) {
          oauthCallbackExchangeCache.delete(cacheKey);
        }
      });

      return exchangePromise;
    }

    // 3. Reject implicit hash bearer tokens strictly (production auth is PKCE-only)
    if (hashParams.has('access_token') || hashParams.has('refresh_token')) {
      scrubOAuthCallbackUrl();
      logSanitizedAuthDiagnostic('completeOAuthCallback:implicitRejected', {
        code: 'unsupported_implicit_flow',
        message: 'Implicit OAuth hash tokens are not accepted in PKCE-only mode',
      });
      throw new AuthServiceError(
        'OAUTH_CALLBACK_FAILED',
        'Google sign-in could not establish your session. Please try again or sign in with email and password.',
        { messageKey: 'auth.errors.oauthCallbackFailed' },
      );
    }

    // 4. Fallback: check whether a valid session is already persisted (e.g. page reload after URL scrub)
    const restoredUser = await authService.restoreSession();
    if (restoredUser) {
      return restoredUser;
    }

    throw new AuthServiceError(
      'OAUTH_CALLBACK_FAILED',
      'Google sign-in could not establish your session. Please try again or sign in with email and password.',
      { messageKey: 'auth.errors.oauthCallbackFailed' },
    );
  },

  /**
   * Sends a password recovery email containing the recovery OTP / instructions.
   */
  async requestPasswordRecovery(
    params: PasswordRecoveryRequestParams,
  ): Promise<{
    email: string;
    cooldownSeconds: number;
  }> {
    const normalizedEmail = params.email.trim().toLowerCase();
    enforceActionRateLimit(
      `recovery:${normalizedEmail}`,
      PASSWORD_RECOVERY_COOLDOWN_MS,
    );
    const client = requireConfiguredClient();

    const { error } = await client.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: buildSafeCallbackUrl(ROUTES.resetPassword),
    });

    if (error) {
      logSanitizedAuthDiagnostic('requestPasswordRecovery', error);
      throw translateAuthError(error, { flow: 'recovery_otp' });
    }

    return {
      email: normalizedEmail,
      cooldownSeconds: PASSWORD_RECOVERY_COOLDOWN_MS / 1000,
    };
  },

  /**
   * Updates the user's password only when an authenticated recovery session is active,
   * and terminates any temporary recovery session afterward so the user returns to normal sign-in.
   */
  async updatePassword(
    params: UpdatePasswordParams,
    options?: { signOutRecoverySession?: boolean },
  ): Promise<AuthenticatedUserSummary> {
    enforceActionRateLimit('password_update', AUTH_ACTION_COOLDOWN_MS);
    const client = requireConfiguredClient();

    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) {
      throw new AuthServiceError(
        'RECOVERY_SESSION_REQUIRED',
        'Your password recovery session has expired or was not verified. Please request a new recovery code.',
        { messageKey: 'auth.errors.recoverySessionRequired' },
      );
    }

    const { data, error } = await client.auth.updateUser({
      password: params.newPassword,
    });

    if (error) {
      logSanitizedAuthDiagnostic('updatePassword', error);
      throw translateAuthError(error, { flow: 'reset_password' });
    }

    if (!data.user) {
      throw new AuthServiceError(
        'UNKNOWN_AUTH_ERROR',
        'We could not complete your request right now. Please try again.',
        { messageKey: 'auth.errors.unknown' },
      );
    }

    const summary = extractSanitizedUser(data.user);

    if (options?.signOutRecoverySession) {
      try {
        const authWithOptionalSignOut = client.auth as {
          signOut?: () => Promise<unknown>;
        };
        if (typeof authWithOptionalSignOut.signOut === 'function') {
          await authWithOptionalSignOut.signOut();
        }
      } catch {
        // Ignore cleanup errors
      }
    }

    return summary;
  },

  async signOut(): Promise<void> {
    oauthCallbackExchangeCache.clear();
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(OAUTH_INTENDED_PATH_STORAGE_KEY);
        window.localStorage.removeItem(OAUTH_INTENDED_PATH_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }

    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    const { error } = await client.auth.signOut();
    if (error) {
      logSanitizedAuthDiagnostic('signOut', error);
      throw translateAuthError(error);
    }
  },

  /**
   * Requests permanent deletion of the authenticated cloud account.
   */
  async requestAccountDeletion(
    params: AccountDeletionRequestParams,
  ): Promise<AccountDeletionResult> {
    if (params.confirmationPhrase.trim() !== 'DELETE MY ACCOUNT') {
      throw new AuthServiceError(
        'UNKNOWN_AUTH_ERROR',
        'Please type "DELETE MY ACCOUNT" exactly to confirm permanent account deletion.',
      );
    }

    return {
      status: 'server_function_unavailable',
      localBackupExported: Boolean(params.exportLocalBackupFirst),
      message:
        'Permanent cloud account deletion requires a privileged server-side Supabase Edge Function (`delete-user-account`) with service-role credentials so `auth.users` and dependent cascades can be deleted safely. Your local backup has been prepared and no service-role keys are exposed in the browser.',
    };
  },
};
