import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { createVersionedStore, type VersionedStore } from '@/services/storage/versionedStore';
import { z } from 'zod';

export interface AdminAuditLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  actionType:
    | 'question_create'
    | 'question_edit'
    | 'question_publish'
    | 'question_archive'
    | 'bulk_import'
    | 'taxonomy_edit'
    | 'student_account_ban'
    | 'student_account_unban'
    | 'student_account_delete'
    | 'student_workspace_read'
    | 'student_profile_update'
    | 'admin_support_note'
    | 'notification_broadcast'
    | 'league_season_manage'
    | 'virtual_opponent_config'
    | 'commerce_price_update'
    | 'commerce_promotion_manage'
    | 'commerce_coupon_manage'
    | 'commerce_membership_adjust'
    | 'commerce_zcoin_config_update'
    | 'commerce_zcoin_adjustment'
    | 'commerce_reward_catalog_update'
    | 'commerce_league_reward_update'
    | 'commerce_referral_review'
    | 'commerce_flag_update';
  targetType:
    | 'question'
    | 'taxonomy'
    | 'student'
    | 'import_batch'
    | 'system'
    | 'league_season'
    | 'membership_plan'
    | 'promotion'
    | 'coupon'
    | 'membership_entitlement'
    | 'zcoin_wallet'
    | 'reward_item'
    | 'referral'
    | 'commerce_settings';
  targetId: string;
  details: Record<string, unknown>;
  reason?: string | null;
  createdAt: string;
}

const adminAuditLogRecordSchema = z.object({
  id: z.string(),
  adminId: z.string(),
  adminEmail: z.string(),
  actionType: z.enum([
    'question_create',
    'question_edit',
    'question_publish',
    'question_archive',
    'bulk_import',
    'taxonomy_edit',
    'student_account_ban',
    'student_account_unban',
    'student_account_delete',
    'student_workspace_read',
    'student_profile_update',
    'admin_support_note',
    'notification_broadcast',
    'league_season_manage',
    'virtual_opponent_config',
    'commerce_price_update',
    'commerce_promotion_manage',
    'commerce_coupon_manage',
    'commerce_membership_adjust',
    'commerce_zcoin_config_update',
    'commerce_zcoin_adjustment',
    'commerce_reward_catalog_update',
    'commerce_league_reward_update',
    'commerce_referral_review',
    'commerce_flag_update',
  ]),

  targetType: z.enum([
    'question',
    'taxonomy',
    'student',
    'import_batch',
    'system',
    'league_season',
    'membership_plan',
    'promotion',
    'coupon',
    'membership_entitlement',
    'zcoin_wallet',
    'reward_item',
    'referral',
    'commerce_settings',
  ]),
  targetId: z.string(),
  details: z.record(z.string(), z.unknown()),
  reason: z.string().nullable().optional(),
  createdAt: z.string(),
});

const auditLogsListSchema = z.array(adminAuditLogRecordSchema);

const localAuditLogsStore: VersionedStore<AdminAuditLogRecord[]> = createVersionedStore(
  'admin.audit_logs',
  1,
  auditLogsListSchema,
);

export interface LogAdminActionParams {
  adminId: string;
  adminEmail: string;
  actionType: AdminAuditLogRecord['actionType'];
  targetType: AdminAuditLogRecord['targetType'];
  targetId: string;
  details?: Record<string, unknown>;
  reason?: string;
}

export async function logAdminAction(params: LogAdminActionParams): Promise<AdminAuditLogRecord> {
  const record: AdminAuditLogRecord = {
    id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    adminId: params.adminId,
    adminEmail: params.adminEmail,
    actionType: params.actionType,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details ?? {},
    reason: params.reason ?? null,
    createdAt: new Date().toISOString(),
  };

  // 1. If Supabase configured, attempt to persist in public.admin_audit_logs
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const client = supabase as unknown as {
          from: (table: string) => {
            insert: (values: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
          };
        };
        const { error } = await client.from('admin_audit_logs').insert({
          id: record.id.startsWith('audit-') ? undefined : record.id,
          admin_id: record.adminId,
          admin_email: record.adminEmail,
          action_type: record.actionType,
          target_type: record.targetType,
          target_id: record.targetId,
          details: record.details,
          reason: record.reason,
          created_at: record.createdAt,
        });
        if (error) {
          console.warn('[AdminAuditService] Error writing to Supabase audit logs:', error.message);
        }
      } catch (err) {
        console.warn('[AdminAuditService] Failed inserting into Supabase audit logs:', err);
      }
    }
  }

  // 2. Always maintain local append-only log for resilience and offline support
  const currentLogs = localAuditLogsStore.read();
  const nextLogs = [record, ...(currentLogs ?? [])];
  localAuditLogsStore.write(nextLogs);

  return record;
}

interface AuditRowResponse {
  id: string;
  admin_id: string;
  admin_email: string;
  action_type: AdminAuditLogRecord['actionType'];
  target_type: AdminAuditLogRecord['targetType'];
  target_id: string;
  details?: Record<string, unknown>;
  reason?: string | null;
  created_at: string;
}

type QueryFilterable = Promise<{ data: AuditRowResponse[] | null; error: { message: string } | null }> & {
  eq: (col: string, val: unknown) => QueryFilterable;
};

export async function fetchAdminAuditLogs(options?: {
  actionType?: string;
  targetType?: string;
  limit?: number;
}): Promise<AdminAuditLogRecord[]> {
  const limit = options?.limit ?? 100;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const client = supabase as unknown as {
          from: (table: string) => {
            select: (cols: string) => {
              order: (col: string, opts: { ascending: boolean }) => {
                limit: (lim: number) => QueryFilterable;
              };
            };
          };
        };

        let query = client
          .from('admin_audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (options?.actionType && options.actionType !== 'all') {
          query = query.eq('action_type', options.actionType);
        }
        if (options?.targetType && options.targetType !== 'all') {
          query = query.eq('target_type', options.targetType);
        }

        const { data, error } = await query;
        if (!error && Array.isArray(data) && data.length > 0) {
          return data.map((row: AuditRowResponse) => ({
            id: row.id,
            adminId: row.admin_id,
            adminEmail: row.admin_email,
            actionType: row.action_type,
            targetType: row.target_type,
            targetId: row.target_id,
            details: row.details ?? {},
            reason: row.reason,
            createdAt: row.created_at,
          }));
        }
      } catch (err) {
        console.warn('[AdminAuditService] Falling back to local audit logs:', err);
      }
    }
  }

  const localLogs = localAuditLogsStore.read() ?? [];
  return localLogs.filter((log) => {
    if (options?.actionType && options.actionType !== 'all' && log.actionType !== options.actionType) {
      return false;
    }
    if (options?.targetType && options.targetType !== 'all' && log.targetType !== options.targetType) {
      return false;
    }
    return true;
  }).slice(0, limit);
}
