export type BackendAvailabilityStatus =
  | 'not_configured'
  | 'configured_not_connected'
  | 'connected'
  | 'temporarily_unavailable'
  | 'auth_required'
  | 'permission_denied';

export interface SupabaseEnvironmentConfig {
  url: string | null;
  anonKey: string | null;
  isConfigured: boolean;
  validationIssue: string | null;
}

const PLACEHOLDER_URLS = new Set([
  'https://your-project-id.supabase.co',
  'https://example.supabase.co',
  'http://localhost',
]);

const PLACEHOLDER_KEYS = new Set([
  'your-public-anon-key-here',
  'your-anon-key',
  'placeholder',
]);

export function readSupabaseConfig(
  envOverride?: Record<string, string | undefined>,
): SupabaseEnvironmentConfig {
  const rawUrl =
    envOverride !== undefined
      ? envOverride.VITE_SUPABASE_URL
      : typeof import.meta !== 'undefined' && import.meta.env
        ? (import.meta.env.VITE_SUPABASE_URL as string | undefined)
        : undefined;

  const rawKey =
    envOverride !== undefined
      ? envOverride.VITE_SUPABASE_ANON_KEY
      : typeof import.meta !== 'undefined' && import.meta.env
        ? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
        : undefined;

  const url = rawUrl?.trim() || null;
  const anonKey = rawKey?.trim() || null;

  if (!url || !anonKey) {
    return {
      url: null,
      anonKey: null,
      isConfigured: false,
      validationIssue: 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set.',
    };
  }

  if (PLACEHOLDER_URLS.has(url) || PLACEHOLDER_KEYS.has(anonKey)) {
    return {
      url: null,
      anonKey: null,
      isConfigured: false,
      validationIssue: 'Supabase configuration contains placeholder values.',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return {
      url: null,
      anonKey: null,
      isConfigured: false,
      validationIssue: 'VITE_SUPABASE_URL is not a valid HTTP/HTTPS URL.',
    };
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost' && parsedUrl.hostname !== '127.0.0.1') {
    return {
      url: null,
      anonKey: null,
      isConfigured: false,
      validationIssue: 'VITE_SUPABASE_URL must use HTTPS in non-local environments.',
    };
  }

  // Security guard: ensure service_role key is never passed to browser client
  if (anonKey.includes('service_role') || isJwtServiceRole(anonKey)) {
    return {
      url: null,
      anonKey: null,
      isConfigured: false,
      validationIssue:
        'SECURITY VIOLATION: A service_role key was detected in VITE_SUPABASE_ANON_KEY. Never expose service_role keys in the browser.',
    };
  }

  return {
    url,
    anonKey,
    isConfigured: true,
    validationIssue: null,
  };
}

function isJwtServiceRole(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(payloadJson) as { role?: string };
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}
