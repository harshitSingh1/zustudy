import {
  getAuthenticatedSupabaseUserId,
  getSupabaseClient,
} from '@/lib/supabase/client';
import { SupabaseBackendError, translateSupabaseError } from '@/lib/supabase/errors';
import {
  CORE_SUBJECT_TEMPLATES,
  CURATED_ADDITIONAL_SUBJECTS,
} from '@/features/onboarding/constants/onboardingCatalog';
import {
  onboardingProfileStore,
  subjectsStore,
} from '@/services/repositories';
import {
  mapAcademicProfileToRow,
  mapDailyStoryToRow,
  mapDailySubjectTargetToRow,
  mapGamificationProfileToRow,
  mapGoalToRow,
  mapMissionToRow,
  mapMistakeEntryToRow,
  mapPreferenceToRow,
  mapQuizAttemptToRow,
  mapRevisionScheduleToRow,
  mapSavedQuestionToRow,
  mapStudyActivityRecordToRow,
  mapStudySessionToRow,
  mapSubjectToRow,
  mapTimetableBlockToRow,
  mapXpTransactionToRow,
} from '@/services/repositories/supabase/mappers';
import { resolveCanonicalTargetSubject } from '@/services/subjects/subjectDeduplicator';
import type { SubjectRecord } from '@/types/domain';
import type { SyncOperation } from '@/types/sync';

function isForeignKeyViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = String((error as { code?: string }).code ?? '').toLowerCase();
  const message = String(
    (error as { message?: string; details?: string }).message ?? '',
  ).toLowerCase();
  const details = String(
    (error as { details?: string }).details ?? '',
  ).toLowerCase();
  return (
    code === '23503' ||
    message.includes('foreign key constraint') ||
    details.includes('is not present in table')
  );
}

function isMissingSchemaColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = String((error as { code?: string }).code ?? '').toUpperCase();
  const message = String(
    (error as { message?: string }).message ?? '',
  ).toLowerCase();
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    (message.includes('could not find the') && message.includes('column')) ||
    (message.includes('column') && message.includes('does not exist'))
  );
}

function stripExtendedAcademicProfileColumns(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const baseRow: Record<string, unknown> = { ...row };
  delete baseRow.daily_available_min_minutes;
  delete baseRow.daily_available_max_minutes;
  delete baseRow.canonical_daily_goal_minutes;
  delete baseRow.weekly_goal_minutes;
  return baseRow;
}

function stripExtendedSubjectColumns(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const baseRow: Record<string, unknown> = { ...row };
  delete baseRow.target_source;
  return baseRow;
}

function buildFallbackSubjectRecord(
  userId: string,
  subjectId: string,
  hintName?: string,
): SubjectRecord {
  const localSubjects = subjectsStore.read() ?? [];
  const existingLocal =
    localSubjects.find((s) => s.id === subjectId) ??
    resolveCanonicalTargetSubject(subjectId, localSubjects);
  if (existingLocal) {
    return { ...existingLocal, userId };
  }

  const profile = onboardingProfileStore.read();
  const onboardingSubject = profile?.subjects?.find(
    (s) => s.id === subjectId || s.subjectKey === subjectId || s.name === subjectId,
  );
  const template = [...CORE_SUBJECT_TEMPLATES, ...CURATED_ADDITIONAL_SUBJECTS].find(
    (t) => t.id === subjectId || t.subjectKey === subjectId,
  );

  const nowIso = new Date().toISOString();
  const normalizedKey = (
    template?.subjectKey ??
    subjectId.replace(/^sub_/, '').replace(/_/g, '-')
  );

  return {
    id: subjectId,
    userId,
    name:
      hintName?.trim() ||
      onboardingSubject?.name?.trim() ||
      template?.name ||
      subjectId.replace(/^sub_/, '').replace(/[-_]+/g, ' ').trim() ||
      'Study Subject',
    subjectKey: normalizedKey,
    category: onboardingSubject?.category ?? 'competitive',
    colorKey: template?.colorKey ?? 'sky',
    iconKey: template?.iconKey ?? 'book-open',
    isCustom: Boolean(onboardingSubject?.isCustom),
    priority: onboardingSubject?.priority ?? 'medium',
    difficulty: onboardingSubject?.difficulty ?? 'medium',
    dailyTargetMinutes:
      onboardingSubject?.dailyTargetMinutes ??
      template?.dailyTargetMinutes ??
      45,
    examIds: Array.isArray(profile?.examinations)
      ? profile.examinations.map((e) => e.id)
      : [],
    targetTopicCount: undefined,
    isActive: true,
    displayOrder: 0,
    source: 'user',
    createdAt: nowIso,
    updatedAt: nowIso,
  } as SubjectRecord;
}

async function ensureParentProfileRow(
  client: NonNullable<ReturnType<typeof getSupabaseClient>>,
  userId: string,
  options?: { displayName?: string | null; forceUpdateDisplayName?: boolean },
): Promise<void> {
  const profile = onboardingProfileStore.read();
  const displayName =
    options?.displayName?.trim() ||
    profile?.displayName?.trim() ||
    profile?.fullName?.trim() ||
    'Student';
  const nowIso = new Date().toISOString();
  const { error } = await client
    .from('profiles')
    .upsert(
      {
        id: userId,
        display_name: displayName,
        updated_at: nowIso,
      } as never,
      {
        onConflict: 'id',
        ignoreDuplicates: !options?.forceUpdateDisplayName,
      },
    );
  if (error) {
    console.warn('[sync] Failed ensuring public.profiles row:', error);
  }
}

async function ensureParentSubjectRow(
  client: NonNullable<ReturnType<typeof getSupabaseClient>>,
  userId: string,
  subjectId: string,
  hintName?: string,
): Promise<void> {
  if (!subjectId) return;
  await ensureParentProfileRow(client, userId);
  const subjectRecord = buildFallbackSubjectRecord(userId, subjectId, hintName);
  const row = mapSubjectToRow(userId, subjectRecord);
  let { error } = await client
    .from('user_subjects')
    .upsert(row as never, { onConflict: 'user_id,id' });
  if (error && isMissingSchemaColumnError(error)) {
    console.warn(
      '[sync] user_subjects missing newer column (apply 20261115000001 migration); retrying with base schema columns.',
      error,
    );
    ({ error } = await client
      .from('user_subjects')
      .upsert(
        stripExtendedSubjectColumns(row as unknown as Record<string, unknown>) as never,
        { onConflict: 'user_id,id' },
      ));
  }
  if (error) {
    console.warn('[sync] Failed ensuring parent user_subjects row:', error);
  }
}

/**
 * Applies a single outbox operation to the authenticated user's Supabase tables.
 * Enforces strict authentication and user ownership checks before any remote write.
 */
export async function applySyncOperationToSupabase(
  operation: SyncOperation,
  explicitAuthUserId?: string | null,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new SupabaseBackendError({
      message: 'Supabase client is not configured.',
      category: 'NOT_CONFIGURED',
      isRetryable: false,
    });
  }

  const userId =
    explicitAuthUserId !== undefined
      ? explicitAuthUserId
      : await getAuthenticatedSupabaseUserId();

  if (!userId || userId === 'demo-user' || userId === 'demo-student') {
    throw new SupabaseBackendError({
      message:
        'A verified Supabase authenticated user session is required before uploading private records.',
      category: 'AUTH_REQUIRED',
      isRetryable: false,
    });
  }

  const payload = operation.payload ?? {};

  try {
    switch (operation.entityType) {
      case 'profile': {
        if (operation.operationType === 'DELETE') return;
        if ('education' in payload || 'educationDetails' in payload) {
          const typedProfile = payload as {
            displayName?: string;
            fullName?: string;
          };
          const resolvedDisplayName =
            typedProfile.displayName?.trim() || typedProfile.fullName?.trim();
          if (resolvedDisplayName) {
            await ensureParentProfileRow(client, userId, {
              displayName: resolvedDisplayName,
              forceUpdateDisplayName: true,
            });
          }

          const row = mapAcademicProfileToRow(userId, payload as never);
          const upsertAcademic = async (candidate: Record<string, unknown>) =>
            client
              .from('academic_profiles')
              .upsert(candidate as never, { onConflict: 'user_id' });

          let { error } = await upsertAcademic(
            row as unknown as Record<string, unknown>,
          );
          if (error && isMissingSchemaColumnError(error)) {
            console.warn(
              '[sync] academic_profiles missing extended goal columns (apply 20261115000001 migration); persisting core profile fields.',
              error,
            );
            ({ error } = await upsertAcademic(
              stripExtendedAcademicProfileColumns(
                row as unknown as Record<string, unknown>,
              ),
            ));
          }
          if (error && isForeignKeyViolation(error)) {
            await ensureParentProfileRow(client, userId, {
              displayName: resolvedDisplayName,
              forceUpdateDisplayName: Boolean(resolvedDisplayName),
            });
            ({ error } = await upsertAcademic(
              row as unknown as Record<string, unknown>,
            ));
            if (error && isMissingSchemaColumnError(error)) {
              ({ error } = await upsertAcademic(
                stripExtendedAcademicProfileColumns(
                  row as unknown as Record<string, unknown>,
                ),
              ));
            }
          }
          if (error) throw error;
        } else if ('interfaceLanguage' in payload) {
          const row = mapPreferenceToRow(userId, payload as never);
          let { error } = await client
            .from('user_preferences')
            .upsert(row as never, { onConflict: 'user_id' });
          if (error && isForeignKeyViolation(error)) {
            await ensureParentProfileRow(client, userId);
            ({ error } = await client
              .from('user_preferences')
              .upsert(row as never, { onConflict: 'user_id' }));
          }
          if (error) throw error;
        }
        return;
      }

      case 'subject': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('user_subjects')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapSubjectToRow(userId, payload as never);
        const upsertSubject = async (candidate: Record<string, unknown>) =>
          client
            .from('user_subjects')
            .upsert(candidate as never, { onConflict: 'user_id,id' });

        let { error } = await upsertSubject(
          row as unknown as Record<string, unknown>,
        );
        if (error && isMissingSchemaColumnError(error)) {
          console.warn(
            '[sync] user_subjects missing target_source column (apply 20261115000001 migration); persisting base subject columns.',
            error,
          );
          ({ error } = await upsertSubject(
            stripExtendedSubjectColumns(
              row as unknown as Record<string, unknown>,
            ),
          ));
        }
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await upsertSubject(
            row as unknown as Record<string, unknown>,
          ));
          if (error && isMissingSchemaColumnError(error)) {
            ({ error } = await upsertSubject(
              stripExtendedSubjectColumns(
                row as unknown as Record<string, unknown>,
              ),
            ));
          }
        }
        if (error) throw error;
        return;
      }

      case 'timetable': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('timetable_blocks')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapTimetableBlockToRow(userId, payload as never);
        let { error } = await client
          .from('timetable_blocks')
          .upsert(row as never, { onConflict: 'user_id,id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentSubjectRow(
            client,
            userId,
            row.subject_id,
            typeof (payload as { subjectName?: unknown }).subjectName === 'string'
              ? ((payload as { subjectName: string }).subjectName)
              : undefined,
          );
          ({ error } = await client
            .from('timetable_blocks')
            .upsert(row as never, { onConflict: 'user_id,id' }));
        }
        if (error) throw error;
        return;
      }

      case 'study_session': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('study_sessions')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapStudySessionToRow(userId, payload as never);
        let { error } = await client
          .from('study_sessions')
          .upsert(row as never, { onConflict: 'user_id,id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentSubjectRow(
            client,
            userId,
            row.subject_id,
            typeof (payload as { subjectName?: unknown }).subjectName === 'string'
              ? ((payload as { subjectName: string }).subjectName)
              : undefined,
          );
          ({ error } = await client
            .from('study_sessions')
            .upsert(row as never, { onConflict: 'user_id,id' }));
        }
        if (error) throw error;
        return;
      }

      case 'goal': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('study_goals')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapGoalToRow(userId, payload as never);
        let { error } = await client
          .from('study_goals')
          .upsert(row as never, { onConflict: 'user_id,id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('study_goals')
            .upsert(row as never, { onConflict: 'user_id,id' }));
        }
        if (error) throw error;
        return;
      }

      case 'mission': {
        const row = mapMissionToRow(userId, payload as never);
        let { error } = await client
          .from('mission_instances')
          .upsert(row as never, { onConflict: 'user_id,id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('mission_instances')
            .upsert(row as never, { onConflict: 'user_id,id' }));
        }
        if (error) throw error;
        return;
      }

      case 'quiz_attempt': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('quiz_attempts')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        // Always upsert on (user_id, id) WITHOUT ignoreDuplicates so in_progress -> completed transitions persist
        const row = mapQuizAttemptToRow(userId, payload as never);
        let { error } = await client
          .from('quiz_attempts')
          .upsert(row as never, { onConflict: 'user_id,id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('quiz_attempts')
            .upsert(row as never, { onConflict: 'user_id,id' }));
        }
        if (error) throw error;
        return;
      }

      case 'mistake': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('mistake_notebook_entries')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapMistakeEntryToRow(userId, payload as never);
        const { error } = await client
          .from('mistake_notebook_entries')
          .upsert(row as never, { onConflict: 'user_id,question_id' });
        if (error) throw error;
        return;
      }

      case 'saved_question': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('saved_questions')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapSavedQuestionToRow(userId, payload as never);
        const { error } = await client
          .from('saved_questions')
          .upsert(row as never, { onConflict: 'user_id,question_id' });
        if (error) throw error;
        return;
      }

      case 'revision_schedule': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('revision_schedules')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapRevisionScheduleToRow(userId, payload as never);
        const { error } = await client
          .from('revision_schedules')
          .upsert(row as never, { onConflict: 'user_id,question_id' });
        if (error) throw error;
        return;
      }

      case 'xp_transaction': {
        // Guard SQL CHECK (xp_delta > 0) and apply idempotent insert by (user_id, event_id)
        const row = mapXpTransactionToRow(userId, payload as never);
        if (!Number.isFinite(row.xp_delta) || row.xp_delta <= 0) {
          return;
        }
        let { error } = await client
          .from('xp_transactions')
          .upsert(row as never, {
            onConflict: 'user_id,event_id',
            ignoreDuplicates: true,
          });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('xp_transactions')
            .upsert(row as never, {
              onConflict: 'user_id,event_id',
              ignoreDuplicates: true,
            }));
        }
        if (error) throw error;
        return;
      }

      case 'gamification_profile': {
        if (operation.operationType === 'DELETE') return;
        const row = mapGamificationProfileToRow(userId, payload as never);
        let { error } = await client
          .from('gamification_profiles')
          .upsert(row as never, { onConflict: 'user_id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('gamification_profiles')
            .upsert(row as never, { onConflict: 'user_id' }));
        }
        if (error) throw error;
        return;
      }

      case 'daily_subject_story': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('daily_subject_stories')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapDailyStoryToRow(userId, payload as never);
        let { error } = await client
          .from('daily_subject_stories')
          .upsert(row as never, { onConflict: 'user_id,date_key,canonical_subject_key' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('daily_subject_stories')
            .upsert(row as never, { onConflict: 'user_id,date_key,canonical_subject_key' }));
        }
        if (error) throw error;
        return;
      }

      case 'daily_subject_target': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('daily_subject_targets')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapDailySubjectTargetToRow(userId, payload as never);
        let { error } = await client
          .from('daily_subject_targets')
          .upsert(row as never, { onConflict: 'user_id,date_key,subject_id' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('daily_subject_targets')
            .upsert(row as never, { onConflict: 'user_id,date_key,subject_id' }));
        }
        if (error) throw error;
        return;
      }

      case 'study_activity_record': {
        if (operation.operationType === 'DELETE') {
          const { error } = await client
            .from('study_activity_records')
            .delete()
            .eq('user_id', userId)
            .eq('id', operation.entityId);
          if (error) throw error;
          return;
        }
        const row = mapStudyActivityRecordToRow(userId, payload as never);
        let { error } = await client
          .from('study_activity_records')
          .upsert(row as never, { onConflict: 'user_id,idempotency_key' });
        if (error && isForeignKeyViolation(error)) {
          await ensureParentProfileRow(client, userId);
          ({ error } = await client
            .from('study_activity_records')
            .upsert(row as never, { onConflict: 'user_id,idempotency_key' }));
        }
        if (error) throw error;
        return;
      }

      case 'module_snapshot': {
        // Only user-owned, non-authoritative preference snapshots belong here.
        // XP, achievements, League ratings, payments and entitlements must
        // never be accepted through this generic write path.
        if (operation.operationType === 'DELETE') return;
        const allowed = new Set(['consistency.preferences', 'consistency.comeback']);
        if (!allowed.has(operation.entityId)) {
          throw new Error('Unsupported user preference snapshot key');
        }
        const rawTimestamp = payload.updatedAt;
        const timestamp = typeof rawTimestamp === 'string' &&
          Number.isFinite(Date.parse(rawTimestamp))
          ? rawTimestamp : operation.timestamp;
        const table = client.from('user_module_snapshots') as unknown as {
          upsert: (
            row: Record<string, unknown>,
            options: { onConflict: string },
          ) => Promise<{ error: { message: string } | null }>;
        };
        const { error } = await table.upsert({
          user_id: userId,
          module_key: operation.entityId,
          payload: { ...payload, userId },
          client_updated_at: timestamp,
        }, { onConflict: 'user_id,module_key' });
        if (error) throw error;
        return;
      }

      case 'notification_preference':
      case 'tour_state':
      default:
        return;
    }
  } catch (err) {
    throw translateSupabaseError(err);
  }
}
