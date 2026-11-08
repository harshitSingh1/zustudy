export {
  AuthServiceError,
  isUnsafeRawErrorMessage,
  logSanitizedAuthDiagnostic,
  maskEmailAddress,
  parseRawAuthErrorPayload,
  resolveLocalizedAuthErrorMessage,
  translateAuthError,
  type AuthErrorCode,
  type AuthErrorContextFlow,
  type AuthErrorOptions,
} from '@/services/auth/authErrorHandler';
