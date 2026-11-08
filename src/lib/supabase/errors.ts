export type BackendErrorCategory =
  | 'NOT_CONFIGURED'
  | 'NETWORK_ERROR'
  | 'DATABASE_UNAVAILABLE'
  | 'AUTH_REQUIRED'
  | 'PERMISSION_DENIED'
  | 'VALIDATION_ERROR'
  | 'UNIQUE_VIOLATION'
  | 'FOREIGN_KEY_VIOLATION'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'UNKNOWN_ERROR';

export class SupabaseBackendError extends Error {
  readonly category: BackendErrorCategory;
  readonly code?: string;
  readonly isRetryable: boolean;
  readonly status?: number;

  constructor(params: {
    message: string;
    category: BackendErrorCategory;
    code?: string;
    status?: number;
    isRetryable?: boolean;
  }) {
    super(params.message);
    this.name = 'SupabaseBackendError';
    this.category = params.category;
    this.code = params.code;
    this.status = params.status;
    this.isRetryable =
      params.isRetryable ??
      (params.category === 'NETWORK_ERROR' ||
        params.category === 'DATABASE_UNAVAILABLE' ||
        params.category === 'RATE_LIMITED' ||
        params.category === 'TIMEOUT');
  }
}

/**
 * Translates raw Supabase / PostgREST / network errors into typed application errors
 * without leaking sensitive credentials or internal stack traces.
 */
export function translateSupabaseError(err: unknown): SupabaseBackendError {
  if (err instanceof SupabaseBackendError) {
    return err;
  }

  if (typeof err === 'object' && err !== null) {
    const record = err as Record<string, unknown>;
    const code = typeof record.code === 'string' ? record.code : undefined;
    const status = typeof record.status === 'number' ? record.status : undefined;
    const rawMsg =
      typeof record.message === 'string'
        ? record.message
        : 'Database operation failed.';

    // PostgreSQL / PostgREST error codes
    if (code === '42501' || status === 403 || rawMsg.toLowerCase().includes('row-level security')) {
      return new SupabaseBackendError({
        message: 'Permission denied by database security policy.',
        category: 'PERMISSION_DENIED',
        code,
        status: 403,
        isRetryable: false,
      });
    }

    if (status === 401 || code === 'PGRST301' || rawMsg.toLowerCase().includes('jwt')) {
      return new SupabaseBackendError({
        message: 'Authentication is required to perform this cloud operation.',
        category: 'AUTH_REQUIRED',
        code,
        status: 401,
        isRetryable: false,
      });
    }

    if (code === '23505') {
      return new SupabaseBackendError({
        message: 'Record already exists (unique constraint violation).',
        category: 'UNIQUE_VIOLATION',
        code,
        status: 409,
        isRetryable: false,
      });
    }

    if (code === '23503') {
      return new SupabaseBackendError({
        message: 'Referenced parent record does not exist (foreign key violation).',
        category: 'FOREIGN_KEY_VIOLATION',
        code,
        status: 400,
        isRetryable: false,
      });
    }

    if (code === '23514' || code === '22P02' || status === 400) {
      return new SupabaseBackendError({
        message: `Invalid data format: ${rawMsg}`,
        category: 'VALIDATION_ERROR',
        code,
        status: 400,
        isRetryable: false,
      });
    }

    if (status === 429) {
      return new SupabaseBackendError({
        message: 'Too many requests. Please wait before retrying.',
        category: 'RATE_LIMITED',
        code,
        status: 429,
        isRetryable: true,
      });
    }

    if (
      rawMsg.toLowerCase().includes('fetch') ||
      rawMsg.toLowerCase().includes('network') ||
      rawMsg.toLowerCase().includes('failed to fetch')
    ) {
      return new SupabaseBackendError({
        message: 'Network error while communicating with Supabase.',
        category: 'NETWORK_ERROR',
        code,
        isRetryable: true,
      });
    }

    if (rawMsg.toLowerCase().includes('timeout') || status === 504) {
      return new SupabaseBackendError({
        message: 'Database request timed out.',
        category: 'TIMEOUT',
        code,
        status: 504,
        isRetryable: true,
      });
    }

    if (status && status >= 500) {
      return new SupabaseBackendError({
        message: 'Supabase database is temporarily unavailable.',
        category: 'DATABASE_UNAVAILABLE',
        code,
        status,
        isRetryable: true,
      });
    }

    return new SupabaseBackendError({
      message: rawMsg,
      category: 'UNKNOWN_ERROR',
      code,
      status,
      isRetryable: false,
    });
  }

  return new SupabaseBackendError({
    message: err instanceof Error ? err.message : 'Unknown backend error',
    category: 'UNKNOWN_ERROR',
    isRetryable: false,
  });
}
