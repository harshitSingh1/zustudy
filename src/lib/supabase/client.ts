import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  readSupabaseConfig,
  type BackendAvailabilityStatus,
  type SupabaseEnvironmentConfig,
} from '@/lib/supabase/config';
import type { Database } from '@/lib/supabase/database.types';
import { translateSupabaseError } from '@/lib/supabase/errors';

export type TypedSupabaseClient = SupabaseClient<Database>;

let singletonClient: TypedSupabaseClient | null = null;
let injectedTestClient: TypedSupabaseClient | null = null;
let forceLocalTestMode = false;

/** Isolate legacy in-memory commerce tests from a developer's .env.local.
 * Explicitly unavailable outside Vitest/test mode; never alters deployed behavior.
 */
export function setLocalBackendModeForTesting(enabled: boolean): void {
  if (import.meta.env.MODE !== 'test') {
    throw new Error('Local test backend override is only allowed in test mode.');
  }
  forceLocalTestMode = enabled;
}

/**
 * Allows unit and integration tests to inject a mocked Supabase client cleanly.
 */
export function setSupabaseClientForTesting(
  client: TypedSupabaseClient | null,
): void {
  injectedTestClient = client;
}

/**
 * Returns true when a test client is injected or Supabase environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  if (import.meta.env.MODE === 'test' && forceLocalTestMode) return false;
  if (injectedTestClient) {
    return true;
  }
  return readSupabaseConfig().isConfigured;
}

/**
 * Returns the active Supabase client singleton if configured, or null if not configured.
 * Never crashes the application if environment variables are missing or invalid.
 */
export function getSupabaseClient(): TypedSupabaseClient | null {
  if (import.meta.env.MODE === 'test' && forceLocalTestMode) return null;
  if (injectedTestClient) {
    return injectedTestClient;
  }

  if (singletonClient) {
    return singletonClient;
  }

  const config = readSupabaseConfig();
  if (!config.isConfigured || !config.url || !config.anonKey) {
    return null;
  }

  singletonClient = createClient<Database>(config.url, config.anonKey, {
    auth: {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  return singletonClient;
}

export interface BackendHealthCheckResult {
  status: BackendAvailabilityStatus;
  config: SupabaseEnvironmentConfig;
  authenticatedUserId: string | null;
  latencyMs: number | null;
  errorMessage: string | null;
  checkedAt: string;
}

/**
 * Performs a real, lightweight health check against the public taxonomy table
 * and checks current authentication session state.
 * Never reports 'connected' merely because environment variables exist.
 */
export async function checkSupabaseHealth(
  envOverride?: Record<string, string | undefined>,
): Promise<BackendHealthCheckResult> {
  const checkedAt = new Date().toISOString();
  const config = readSupabaseConfig(envOverride);

  if (!config.isConfigured && !injectedTestClient) {
    return {
      status: 'not_configured',
      config,
      authenticatedUserId: null,
      latencyMs: null,
      errorMessage: config.validationIssue,
      checkedAt,
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      status: 'not_configured',
      config,
      authenticatedUserId: null,
      latencyMs: null,
      errorMessage: 'Supabase client could not be initialized.',
      checkedAt,
    };
  }

  const startMs = performance.now();

  try {
    const { data: sessionData } = await client.auth.getSession();
    const authenticatedUserId = sessionData?.session?.user?.id ?? null;

    const { error } = await client
      .from('taxonomy_exams')
      .select('id', { count: 'exact', head: true })
      .limit(1);

    const latencyMs = Math.round(performance.now() - startMs);

    if (error) {
      const translated = translateSupabaseError(error);
      if (translated.category === 'PERMISSION_DENIED') {
        return {
          status: 'permission_denied',
          config,
          authenticatedUserId,
          latencyMs,
          errorMessage: translated.message,
          checkedAt,
        };
      }
      if (translated.category === 'AUTH_REQUIRED') {
        return {
          status: 'auth_required',
          config,
          authenticatedUserId,
          latencyMs,
          errorMessage: translated.message,
          checkedAt,
        };
      }
      return {
        status: 'temporarily_unavailable',
        config,
        authenticatedUserId,
        latencyMs,
        errorMessage: translated.message,
        checkedAt,
      };
    }

    return {
      status: 'connected',
      config,
      authenticatedUserId,
      latencyMs,
      errorMessage: null,
      checkedAt,
    };
  } catch (err) {
    const translated = translateSupabaseError(err);
    return {
      status: 'temporarily_unavailable',
      config,
      authenticatedUserId: null,
      latencyMs: Math.round(performance.now() - startMs),
      errorMessage: translated.message,
      checkedAt,
    };
  }
}

/**
 * Returns the authenticated Supabase user ID if a valid session exists.
 * Returns null when unauthenticated (never returns a hardcoded or demo ID).
 */
export async function getAuthenticatedSupabaseUserId(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data?.session?.user?.id) {
      return null;
    }
    return data.session.user.id;
  } catch {
    return null;
  }
}
