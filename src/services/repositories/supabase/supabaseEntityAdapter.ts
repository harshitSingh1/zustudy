import {
  getAuthenticatedSupabaseUserId,
  getSupabaseClient,
} from '@/lib/supabase/client';
import { SupabaseBackendError, translateSupabaseError } from '@/lib/supabase/errors';
import {
  mapAcademicProfileToRow,
  mapGoalToRow,
  mapMissionToRow,
  mapMistakeEntryToRow,
  mapPreferenceToRow,
  mapQuizAttemptToRow,
  mapRevisionScheduleToRow,
  mapSavedQuestionToRow,
  mapStudySessionToRow,
  mapSubjectToRow,
  mapTimetableBlockToRow,
  mapXpTransactionToRow,
} from '@/services/repositories/supabase/mappers';
import type { SyncOperation } from '@/types/sync';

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
        if ('educationDetails' in payload) {
          const row = mapAcademicProfileToRow(userId, payload as never);
          const { error } = await client
            .from('academic_profiles')
            .upsert(row as never);
          if (error) throw error;
        } else if ('interfaceLanguage' in payload) {
          const row = mapPreferenceToRow(userId, payload as never);
          const { error } = await client
            .from('user_preferences')
            .upsert(row as never);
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
        const { error } = await client
          .from('user_subjects')
          .upsert(row as never);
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
        const { error } = await client
          .from('timetable_blocks')
          .upsert(row as never);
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
        const { error } = await client
          .from('study_sessions')
          .upsert(row as never);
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
        const { error } = await client
          .from('study_goals')
          .upsert(row as never);
        if (error) throw error;
        return;
      }

      case 'mission': {
        const row = mapMissionToRow(userId, payload as never);
        const { error } = await client
          .from('mission_instances')
          .upsert(row as never);
        if (error) throw error;
        return;
      }

      case 'quiz_attempt': {
        // Quiz attempts are immutable historical facts once completed
        const row = mapQuizAttemptToRow(userId, payload as never);
        const { error } = await client
          .from('quiz_attempts')
          .upsert(row as never, { onConflict: 'user_id,id', ignoreDuplicates: true });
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
          .upsert(row as never);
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
          .upsert(row as never);
        if (error) throw error;
        return;
      }

      case 'revision_schedule': {
        const row = mapRevisionScheduleToRow(userId, payload as never);
        const { error } = await client
          .from('revision_schedules')
          .upsert(row as never);
        if (error) throw error;
        return;
      }

      case 'xp_transaction': {
        // Strictly append-only idempotent insert by (user_id, event_id)
        const row = mapXpTransactionToRow(userId, payload as never);
        const { error } = await client
          .from('xp_transactions')
          .upsert(row as never, {
            onConflict: 'user_id,event_id',
            ignoreDuplicates: true,
          });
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
