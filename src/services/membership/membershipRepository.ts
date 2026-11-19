import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { readLocalPersistedEntitlementSync } from '@/services/commerce/commerceRepository';
import { isDevMembershipOverrideAllowed } from './entitlementService';
import type {
  MembershipSource,
  MembershipStatus,
  MembershipTier,
  UserMembershipEntitlementRecord,
} from './membershipTypes';

const DEV_OVERRIDE_STORAGE_KEY = 'zustudy.dev.membership.override.v1';

interface RawMembershipRow {
  user_id?: string;
  userId?: string;
  tier?: string;
  status?: string;
  source?: string;
  started_at?: string;
  startedAt?: string;
  expires_at?: string | null;
  expiresAt?: string | null;
  cancelled_at?: string | null;
  cancelledAt?: string | null;
  granted_by?: string | null;
  grantedBy?: string | null;
  notes?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

const normalizeTier = (value: unknown): MembershipTier =>
  value === 'pro' ? 'pro' : 'free';

const normalizeStatus = (value: unknown): MembershipStatus => {
  if (
    value === 'active' ||
    value === 'expired' ||
    value === 'cancelled' ||
    value === 'grace_period' ||
    value === 'pending_verification'
  ) {
    return value;
  }
  return 'active';
};

const normalizeSource = (value: unknown): MembershipSource => {
  if (
    value === 'default_free' ||
    value === 'manual_grant' ||
    value === 'promo_grant' ||
    value === 'payment' ||
    value === 'coin_redemption' ||
    value === 'future_subscription' ||
    value === 'future_coin_redemption' ||
    value === 'dev_override'
  ) {
    return value;
  }
  return 'default_free';
};

export const mapRawMembershipRow = (
  row: RawMembershipRow,
  fallbackUserId: string
): UserMembershipEntitlementRecord => {
  const nowIso = new Date().toISOString();
  return {
    userId: String(row.user_id ?? row.userId ?? fallbackUserId),
    tier: normalizeTier(row.tier),
    status: normalizeStatus(row.status),
    source: normalizeSource(row.source),
    startedAt: String(row.started_at ?? row.startedAt ?? nowIso),
    expiresAt: (row.expires_at ?? row.expiresAt ?? null) as string | null,
    cancelledAt: (row.cancelled_at ?? row.cancelledAt ?? null) as string | null,
    grantedBy: (row.granted_by ?? row.grantedBy ?? null) as string | null,
    notes: (row.notes ?? null) as string | null,
    metadata:
      row.metadata && typeof row.metadata === 'object' ? row.metadata : {},
    createdAt: String(row.created_at ?? row.createdAt ?? nowIso),
    updatedAt: String(row.updated_at ?? row.updatedAt ?? nowIso),
  };
};

export const createDefaultFreeMembershipRecord = (
  userId: string = 'guest'
): UserMembershipEntitlementRecord => {
  const nowIso = new Date().toISOString();
  return {
    userId,
    tier: 'free',
    status: 'active',
    source: 'default_free',
    startedAt: nowIso,
    expiresAt: null,
    cancelledAt: null,
    grantedBy: null,
    notes: null,
    metadata: {},
    createdAt: nowIso,
    updatedAt: nowIso,
  };
};

/**
 * Fetch the authenticated student's membership entitlement record from Supabase.
 * Falls back safely to a default Free record if no row exists or when offline.
 */
export const fetchUserMembershipEntitlement = async (
  userId?: string | null
): Promise<UserMembershipEntitlementRecord> => {
  const normalizedUserId = userId?.trim() || 'guest';
  if (!userId || !isSupabaseConfigured()) {
    const localEnt = readLocalPersistedEntitlementSync(normalizedUserId);
    if (localEnt) {
      return localEnt;
    }
    return createDefaultFreeMembershipRecord(normalizedUserId);
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return createDefaultFreeMembershipRecord(normalizedUserId);
  }

  try {
    const { data, error } = await supabase
      .from('user_membership_entitlements')
      .select('*')
      .eq('user_id', normalizedUserId)
      .maybeSingle();

    if (error || !data) {
      return createDefaultFreeMembershipRecord(normalizedUserId);
    }

    return mapRawMembershipRow(data as RawMembershipRow, normalizedUserId);
  } catch {
    return createDefaultFreeMembershipRecord(normalizedUserId);
  }
};

/**
 * Development-only override reader. Always returns `null` in production builds.
 */
export const readDevMembershipOverride = (): MembershipTier | null => {
  if (!isDevMembershipOverrideAllowed() || typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(DEV_OVERRIDE_STORAGE_KEY);
    if (raw === 'free' || raw === 'pro') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
};

/**
 * Development-only override writer. Strictly a no-op in production builds.
 */
export const writeDevMembershipOverride = (
  tier: MembershipTier | null
): MembershipTier | null => {
  if (!isDevMembershipOverrideAllowed() || typeof window === 'undefined') {
    return null;
  }
  try {
    if (tier === 'free' || tier === 'pro') {
      window.localStorage.setItem(DEV_OVERRIDE_STORAGE_KEY, tier);
      return tier;
    }
    window.localStorage.removeItem(DEV_OVERRIDE_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
};
