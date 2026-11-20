import type { TranslationKey } from '@/i18n';

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'EMAIL_ALREADY_CONFIRMED'
  | 'USER_ALREADY_EXISTS'
  | 'WEAK_PASSWORD'
  | 'PASSWORD_MISMATCH'
  | 'INVALID_OTP'
  | 'INVALID_SIGNUP_OTP'
  | 'EXPIRED_SIGNUP_OTP'
  | 'INVALID_RECOVERY_OTP'
  | 'EXPIRED_RECOVERY_OTP'
  | 'OTP_EXPIRED'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'SUPABASE_NOT_CONFIGURED'
  | 'OAUTH_PROVIDER_ERROR'
  | 'OAUTH_PROVIDER_DISABLED'
  | 'OAUTH_CODE_EXCHANGE_FAILED'
  | 'OAUTH_CALLBACK_FAILED'
  | 'SESSION_EXPIRED'
  | 'RECOVERY_SESSION_REQUIRED'
  | 'REAUTH_REQUIRED'
  | 'SERVER_FUNCTION_UNAVAILABLE'
  | 'VALIDATION_FAILED'
  | 'UNKNOWN_AUTH_ERROR';

export type AuthErrorContextFlow =
  | 'signup'
  | 'login'
  | 'signup_otp'
  | 'recovery_otp'
  | 'oauth'
  | 'reset_password';

export interface AuthErrorOptions {
  messageKey?: TranslationKey;
  retryAfterSeconds?: number;
}

export class AuthServiceError extends Error {
  public readonly code: AuthErrorCode;
  public readonly messageKey: TranslationKey;
  public readonly retryAfterSeconds?: number;

  constructor(
    code: AuthErrorCode,
    message: string,
    options?: AuthErrorOptions | number,
  ) {
    super(message);
    this.name = 'AuthServiceError';
    this.code = code;

    if (typeof options === 'number') {
      this.retryAfterSeconds = options;
      this.messageKey = getDefaultMessageKeyForCode(code, options);
    } else {
      this.retryAfterSeconds = options?.retryAfterSeconds;
      this.messageKey =
        options?.messageKey ??
        getDefaultMessageKeyForCode(code, options?.retryAfterSeconds);
    }
  }
}

function getDefaultMessageKeyForCode(
  code: AuthErrorCode,
  retryAfterSeconds?: number,
): TranslationKey {
  switch (code) {
    case 'INVALID_CREDENTIALS':
      return 'auth.errors.invalidCredentials';
    case 'EMAIL_NOT_CONFIRMED':
      return 'auth.errors.emailNotVerified';
    case 'EMAIL_ALREADY_CONFIRMED':
      return 'auth.errors.emailAlreadyConfirmed';
    case 'USER_ALREADY_EXISTS':
      return 'auth.errors.accountExists';
    case 'WEAK_PASSWORD':
      return 'auth.errors.weakPassword';
    case 'PASSWORD_MISMATCH':
      return 'auth.errors.passwordMismatch';
    case 'INVALID_OTP':
    case 'INVALID_SIGNUP_OTP':
      return 'auth.errors.invalidSignupOtp';
    case 'OTP_EXPIRED':
    case 'EXPIRED_SIGNUP_OTP':
      return 'auth.errors.expiredSignupOtp';
    case 'INVALID_RECOVERY_OTP':
      return 'auth.errors.invalidRecoveryOtp';
    case 'EXPIRED_RECOVERY_OTP':
      return 'auth.errors.expiredRecoveryOtp';
    case 'OAUTH_PROVIDER_DISABLED':
      return 'auth.errors.googleUnavailable';
    case 'OAUTH_PROVIDER_ERROR':
      return 'auth.errors.oauthCancelled';
    case 'OAUTH_CODE_EXCHANGE_FAILED':
      return 'auth.errors.oauthCodeExchangeFailed';
    case 'OAUTH_CALLBACK_FAILED':
      return 'auth.errors.oauthCallbackFailed';
    case 'NETWORK_ERROR':
      return 'auth.errors.networkFailure';
    case 'RATE_LIMITED':
      return retryAfterSeconds && retryAfterSeconds > 0
        ? 'auth.errors.rateLimitedSeconds'
        : 'auth.errors.rateLimited';
    case 'SUPABASE_NOT_CONFIGURED':
      return 'auth.errors.supabaseNotConfigured';
    case 'SESSION_EXPIRED':
    case 'REAUTH_REQUIRED':
      return 'auth.errors.sessionExpired';
    case 'RECOVERY_SESSION_REQUIRED':
      return 'auth.errors.recoverySessionRequired';
    case 'VALIDATION_FAILED':
    case 'SERVER_FUNCTION_UNAVAILABLE':
    case 'UNKNOWN_AUTH_ERROR':
    default:
      return 'auth.errors.unknown';
  }
}

interface ParsedRawError {
  code: string;
  message: string;
  status?: number;
}

function tryParseJsonError(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    // Also check if a JSON object is embedded inside a prefix string
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        const parsed = JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
        if (parsed && typeof parsed === 'object') {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function parseRawAuthErrorPayload(error: unknown): ParsedRawError {
  if (!error) {
    return { code: '', message: '' };
  }

  if (typeof error === 'string') {
    const jsonObj = tryParseJsonError(error);
    if (jsonObj) {
      return parseRawAuthErrorPayload(jsonObj);
    }
    return { code: '', message: error.toLowerCase() };
  }

  if (typeof error === 'object') {
    const errObj = error as {
      code?: unknown;
      error_code?: unknown;
      error?: unknown;
      message?: unknown;
      msg?: unknown;
      error_description?: unknown;
      status?: unknown;
    };

    const rawMessageCandidate =
      typeof errObj.message === 'string'
        ? errObj.message
        : typeof errObj.msg === 'string'
          ? errObj.msg
          : typeof errObj.error_description === 'string'
            ? errObj.error_description
            : typeof errObj.error === 'string'
              ? errObj.error
              : '';

    // Check if the message itself is a serialized JSON payload
    const nestedJson = rawMessageCandidate
      ? tryParseJsonError(rawMessageCandidate)
      : null;

    const rawCodeCandidate =
      typeof errObj.error_code === 'string'
        ? errObj.error_code
        : typeof errObj.code === 'string'
          ? errObj.code
          : typeof errObj.code === 'number'
            ? String(errObj.code)
            : nestedJson && typeof nestedJson.error_code === 'string'
              ? nestedJson.error_code
              : nestedJson && typeof nestedJson.code !== 'undefined'
                ? String(nestedJson.code)
                : '';

    const resolvedMessage =
      nestedJson && typeof nestedJson.msg === 'string'
        ? nestedJson.msg
        : nestedJson && typeof nestedJson.message === 'string'
          ? nestedJson.message
          : rawMessageCandidate;

    const status =
      typeof errObj.status === 'number'
        ? errObj.status
        : nestedJson && typeof nestedJson.code === 'number'
          ? nestedJson.code
          : undefined;

    return {
      code: rawCodeCandidate.toLowerCase(),
      message: resolvedMessage.toLowerCase(),
      status,
    };
  }

  return { code: '', message: '' };
}

/**
 * Checks if a string looks like a raw technical/JSON/SQL/Zod message that must
 * never be displayed directly to a user.
 */
export function isUnsafeRawErrorMessage(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('{') || trimmed.includes('"error_code"')) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('expected boolean, received string') ||
    lower.includes('invalid input:') ||
    lower.includes('unsupported provider') ||
    lower.includes('provider is not enabled') ||
    lower.includes('row-level security') ||
    lower.includes('violates foreign key') ||
    lower.includes('duplicate key value') ||
    lower.includes('syntax error at or near') ||
    lower.includes('relation "public.') ||
    lower.includes('pgrst') ||
    lower.includes('typeerror:') ||
    lower.includes('referenceerror:')
  );
}

/**
 * Translates raw Supabase Auth, OAuth, Zod, or network errors into safe,
 * localized user-facing messages without leaking internal codes, JSON payloads,
 * table names, or stack traces.
 */
export function translateAuthError(
  error: unknown,
  context?: { flow?: AuthErrorContextFlow },
): AuthServiceError {
  if (error instanceof AuthServiceError) {
    return error;
  }

  const { code: rawCode, message: rawMessage, status } =
    parseRawAuthErrorPayload(error);

  // 1. Unsupported / disabled OAuth provider (e.g., {"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"})
  if (
    rawMessage.includes('unsupported provider') ||
    rawMessage.includes('provider is not enabled') ||
    (rawCode === 'validation_failed' && rawMessage.includes('provider'))
  ) {
    return new AuthServiceError(
      'OAUTH_PROVIDER_DISABLED',
      'Google sign-in is not available at the moment. Please use email and password.',
      { messageKey: 'auth.errors.googleUnavailable' },
    );
  }

  // 2. OAuth cancellation, PKCE code exchange, or callback failure
  if (
    rawCode === 'access_denied' ||
    rawMessage.includes('access_denied') ||
    rawMessage.includes('user_cancelled') ||
    rawMessage.includes('consent_required')
  ) {
    return new AuthServiceError(
      'OAUTH_PROVIDER_ERROR',
      'Google sign-in was cancelled. You can try again or use email and password.',
      { messageKey: 'auth.errors.oauthCancelled' },
    );
  }

  if (context?.flow === 'oauth' || rawMessage.includes('oauth')) {
    if (
      rawMessage.includes('network') ||
      rawMessage.includes('failed to fetch') ||
      rawMessage.includes('load failed')
    ) {
      return new AuthServiceError(
        'NETWORK_ERROR',
        'Unable to reach the authentication service. Please check your internet connection and try again.',
        { messageKey: 'auth.errors.networkFailure' },
      );
    }

    if (
      rawCode === 'bad_oauth_callback' ||
      rawCode === 'bad_oauth_state' ||
      rawCode === 'flow_state_expired' ||
      rawCode === 'flow_state_not_found' ||
      rawCode === 'invalid_grant' ||
      rawMessage.includes('code verifier') ||
      rawMessage.includes('pkce') ||
      rawMessage.includes('invalid flow state') ||
      rawMessage.includes('flow state') ||
      rawMessage.includes('invalid_grant') ||
      rawMessage.includes('both auth code and code verifier') ||
      rawMessage.includes('bad_oauth_state') ||
      rawMessage.includes('bad_oauth_callback')
    ) {
      return new AuthServiceError(
        'OAUTH_CODE_EXCHANGE_FAILED',
        'Google sign-in verification expired or could not be completed. Please start Google sign-in again from this browser tab.',
        { messageKey: 'auth.errors.oauthCodeExchangeFailed' },
      );
    }

    return new AuthServiceError(
      'OAUTH_CALLBACK_FAILED',
      'Google sign-in could not establish your session. Please try again or sign in with email and password.',
      { messageKey: 'auth.errors.oauthCallbackFailed' },
    );
  }

  // 3. Zod boolean / terms checkbox validation leak safeguard
  if (
    rawMessage.includes('expected boolean, received string') ||
    (rawMessage.includes('terms') && rawMessage.includes('boolean'))
  ) {
    return new AuthServiceError(
      'VALIDATION_FAILED',
      'Please accept the Terms and Privacy Policy to continue.',
      { messageKey: 'auth.validation.termsRequired' },
    );
  }

  // 4. Invalid email or password (only when NOT in an OTP verification flow)
  if (
    context?.flow !== 'signup_otp' &&
    context?.flow !== 'recovery_otp' &&
    (rawCode === 'invalid_credentials' ||
      rawMessage.includes('invalid login credentials') ||
      rawMessage.includes('invalid_grant'))
  ) {
    return new AuthServiceError(
      'INVALID_CREDENTIALS',
      'Invalid email or password. Please check your credentials and try again.',
      { messageKey: 'auth.errors.invalidCredentials' },
    );
  }

  // 5. Unverified email
  if (
    rawCode === 'email_not_confirmed' ||
    rawMessage.includes('email not confirmed')
  ) {
    return new AuthServiceError(
      'EMAIL_NOT_CONFIRMED',
      'Please verify your email address before signing in. You can enter or resend your verification code below.',
      { messageKey: 'auth.errors.emailNotVerified' },
    );
  }

  // 5.5 Already confirmed email
  if (
    rawCode === 'email_already_confirmed' ||
    rawMessage.includes('already confirmed') ||
    rawMessage.includes('email already confirmed') ||
    rawMessage.includes('user already confirmed')
  ) {
    return new AuthServiceError(
      'EMAIL_ALREADY_CONFIRMED',
      'This email has already been verified. Please sign in with your password.',
      { messageKey: 'auth.errors.emailAlreadyConfirmed' },
    );
  }

  // 6. Account already exists
  if (
    rawCode === 'user_already_exists' ||
    rawCode === 'email_exists' ||
    rawMessage.includes('user already registered') ||
    rawMessage.includes('already been registered')
  ) {
    return new AuthServiceError(
      'USER_ALREADY_EXISTS',
      'An account with this email already exists. Please sign in or reset your password.',
      { messageKey: 'auth.errors.accountExists' },
    );
  }

  // 7. Weak password
  if (
    rawCode === 'weak_password' ||
    rawMessage.includes('password should be at least') ||
    rawMessage.includes('weak password')
  ) {
    return new AuthServiceError(
      'WEAK_PASSWORD',
      'Please choose a stronger password with at least 8 characters, including uppercase, lowercase, and a number.',
      { messageKey: 'auth.errors.weakPassword' },
    );
  }

  // 8. Rate limit
  if (
    status === 429 ||
    rawCode === 'over_email_send_rate_limit' ||
    rawCode === 'over_request_rate_limit' ||
    rawCode === 'too_many_requests' ||
    rawMessage.includes('rate limit') ||
    rawMessage.includes('too many requests') ||
    rawMessage.includes('for security purposes, you can only request this after')
  ) {
    return new AuthServiceError(
      'RATE_LIMITED',
      'Too many attempts. Please wait a moment before trying again.',
      { messageKey: 'auth.errors.rateLimited', retryAfterSeconds: 30 },
    );
  }

  // 9. Invalid OTP / Bad Code / Composite GoTrue message ("Token has expired or is invalid")
  // Supabase GoTrue returns error_code: "otp_expired" and msg: "Token has expired or is invalid"
  // whenever token comparison fails (invalid code, wrong OTP type, or consumed code).
  // This must be treated as INVALID OTP, not prematurely as expired.
  const isOtpFlow =
    context?.flow === 'signup_otp' || context?.flow === 'recovery_otp';
  const isCompositeInvalid =
    rawMessage.includes('token has expired or is invalid') ||
    rawMessage.includes('invalid token') ||
    rawMessage.includes('token is invalid') ||
    rawMessage.includes('email link is invalid') ||
    rawCode === 'bad_code' ||
    rawCode === 'otp_disabled' ||
    (isOtpFlow && rawCode === 'invalid_grant');

  if (isCompositeInvalid) {
    if (context?.flow === 'recovery_otp') {
      return new AuthServiceError(
        'INVALID_RECOVERY_OTP',
        'That password recovery code is invalid or has already been used. Please check the 6 digits and try again.',
        { messageKey: 'auth.errors.invalidRecoveryOtp' },
      );
    }
    return new AuthServiceError(
      'INVALID_OTP',
      'That verification code is invalid or has already been used. Please check the 6 digits and try again.',
      { messageKey: 'auth.errors.invalidSignupOtp' },
    );
  }

  // 10. Genuinely Expired OTP (explicitly expired without "or is invalid")
  const isExplicitlyExpired =
    (rawMessage.includes('token has expired') &&
      !rawMessage.includes('or is invalid')) ||
    rawMessage.includes('otp has expired') ||
    rawMessage.includes('code has expired') ||
    (rawCode === 'otp_expired' &&
      !rawMessage.includes('is invalid') &&
      !rawMessage.includes('invalid'));

  if (isExplicitlyExpired) {
    if (context?.flow === 'recovery_otp') {
      return new AuthServiceError(
        'EXPIRED_RECOVERY_OTP',
        'This password recovery code has expired. Please request a new recovery code.',
        { messageKey: 'auth.errors.expiredRecoveryOtp' },
      );
    }
    return new AuthServiceError(
      'OTP_EXPIRED',
      'This verification code has expired. Please request a new 6-digit code.',
      { messageKey: 'auth.errors.expiredSignupOtp' },
    );
  }

  // 11. Catch-all OTP message if still in OTP flow
  if (isOtpFlow && (rawMessage.includes('otp') || rawMessage.includes('token'))) {
    if (context?.flow === 'recovery_otp') {
      return new AuthServiceError(
        'INVALID_RECOVERY_OTP',
        'That password recovery code is invalid or has already been used. Please check the 6 digits and try again.',
        { messageKey: 'auth.errors.invalidRecoveryOtp' },
      );
    }
    return new AuthServiceError(
      'INVALID_OTP',
      'That verification code is invalid or has already been used. Please check the 6 digits and try again.',
      { messageKey: 'auth.errors.invalidSignupOtp' },
    );
  }

  // 11. Session expired or reauthentication required
  if (
    rawCode === 'session_not_found' ||
    rawCode === 'refresh_token_not_found' ||
    rawMessage.includes('jwt expired') ||
    rawMessage.includes('session_not_found')
  ) {
    return new AuthServiceError(
      'SESSION_EXPIRED',
      'Your session has expired. Please sign in again to continue.',
      { messageKey: 'auth.errors.sessionExpired' },
    );
  }

  if (
    rawCode === 'reauthentication_needed' ||
    rawMessage.includes('reauthentication')
  ) {
    return new AuthServiceError(
      'REAUTH_REQUIRED',
      'For your security, please sign in again before making this change.',
      { messageKey: 'auth.errors.sessionExpired' },
    );
  }

  // 12. Network / connectivity failure
  if (
    rawMessage.includes('failed to fetch') ||
    rawMessage.includes('networkerror') ||
    rawMessage.includes('network request failed') ||
    rawMessage.includes('load failed')
  ) {
    return new AuthServiceError(
      'NETWORK_ERROR',
      'Unable to reach the authentication service. Please check your internet connection and try again.',
      { messageKey: 'auth.errors.networkFailure' },
    );
  }

  return new AuthServiceError(
    'UNKNOWN_AUTH_ERROR',
    'We could not complete your request right now. Please try again.',
    { messageKey: 'auth.errors.unknown' },
  );
}

/**
 * Resolves a localized, user-friendly message for any authentication error.
 * Never returns raw JSON, SQL errors, or Zod internal type errors.
 */
export function resolveLocalizedAuthErrorMessage(
  error: unknown,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
  context?: { flow?: AuthErrorContextFlow },
): string {
  const authError = translateAuthError(error, context);

  // If the error carries explicit retryAfterSeconds, interpolate it when using rateLimitedSeconds
  if (
    authError.code === 'RATE_LIMITED' &&
    typeof authError.retryAfterSeconds === 'number' &&
    authError.retryAfterSeconds > 0
  ) {
    return t('auth.errors.rateLimitedSeconds', {
      seconds: authError.retryAfterSeconds,
    });
  }

  const translated = t(authError.messageKey);
  if (translated && !isUnsafeRawErrorMessage(translated)) {
    return translated;
  }

  return authError.message;
}

/**
 * Masks an email address in a privacy-conscious way for display on OTP verification screens.
 * Example: "aarav.sharma@example.com" -> "a***a@example.com"
 */
export function maskEmailAddress(email: string): string {
  const normalized = email.trim();
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0) {
    return normalized || 'your email';
  }
  const localPart = normalized.slice(0, atIndex);
  const domainPart = normalized.slice(atIndex + 1);
  if (!domainPart) {
    return normalized;
  }
  if (localPart.length <= 1) {
    return `${localPart}***@${domainPart}`;
  }
  if (localPart.length === 2) {
    return `${localPart[0]}***@${domainPart}`;
  }
  return `${localPart[0]}***${localPart[localPart.length - 1]}@${domainPart}`;
}

/**
 * Logs sanitized developer diagnostics without ever exposing passwords, OTPs,
 * tokens, secrets, or sensitive user payloads.
 */
export function logSanitizedAuthDiagnostic(
  operation: string,
  error: unknown,
): void {
  if (import.meta.env.MODE === 'test') {
    return;
  }
  const parsed = parseRawAuthErrorPayload(error);
  const mapped = translateAuthError(error);
  console.warn('[ZUSTUDY Auth Diagnostic]', {
    operation,
    mappedCode: mapped.code,
    providerCode: parsed.code || 'none',
    status: parsed.status ?? null,
  });
}
