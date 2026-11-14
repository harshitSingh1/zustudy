import { getSupabaseClient } from '@/lib/supabase/client';
import { SupabaseBackendError, translateSupabaseError } from '@/lib/supabase/errors';
import {
  mapRowToQuestion,
  mapRowToTaxonomyExam,
  mapRowToTaxonomySubject,
  mapRowToTaxonomyTopic,
} from '@/services/repositories/supabase/mappers';
import type { QuestionRepository } from '@/services/repositories/interfaces/QuestionRepository';
import type {
  Id,
  QuestionRecord,
  QuestionSearchFilters,
  QuestionTaxonomySnapshot,
} from '@/types/domain';

export interface PaginatedQuestionQueryOptions {
  examId?: Id;
  subjectId?: Id;
  topicId?: Id;
  subtopic?: string;
  difficulty?: string;
  languageMode?: string;
  type?: string;
  tags?: string[];
  page?: number;
  pageSize?: number;
  updatedSince?: string;
}

export interface PaginatedQuestionResult {
  items: QuestionRecord[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasMore: boolean;
}

/**
 * Fetches published questions from Supabase with strict publication guard
 * (`status = 'published'`), deterministic ordering, and pagination.
 * Never exposes draft, review, rejected, or archived questions.
 */
export async function fetchPublishedQuestionsFromSupabase(
  options: PaginatedQuestionQueryOptions = {},
): Promise<PaginatedQuestionResult> {
  const client = getSupabaseClient();
  if (!client) {
    throw new SupabaseBackendError({
      message: 'Supabase is not configured.',
      category: 'NOT_CONFIGURED',
      isRetryable: false,
    });
  }

  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    let query = client
      .from('questions')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .abortSignal(controller.signal);

    if (options.subjectId && options.subjectId !== 'all') {
      query = query.eq('subject_id', options.subjectId);
    }
    if (options.topicId && options.topicId !== 'all') {
      query = query.eq('topic_id', options.topicId);
    }
    if (options.subtopic) {
      query = query.eq('subtopic', options.subtopic);
    }
    if (options.difficulty && options.difficulty !== 'all') {
      query = query.eq('difficulty', options.difficulty);
    }
    if (options.type && options.type !== 'all') {
      query = query.eq('type', options.type);
    }
    if (options.languageMode && options.languageMode !== 'all') {
      query = query.in('language_mode', [options.languageMode, 'bilingual']);
    }
    if (options.examId && options.examId !== 'all') {
      query = query.contains('exam_ids', [options.examId]);
    }
    if (options.tags && options.tags.length > 0) {
      query = query.overlaps('tags', options.tags);
    }
    if (options.updatedSince) {
      query = query.gt('updated_at', options.updatedSince);
    }

    const { data, error, count } = await query
      .order('updated_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to);

    if (error) {
      throw translateSupabaseError(error);
    }

    // Defensive client-side verification: strictly filter status === 'published'
    const items = (data ?? [])
      .map(mapRowToQuestion)
      .filter((q) => q.status === 'published');

    const totalCount = count ?? items.length;

    return {
      items,
      page,
      pageSize,
      totalCount,
      hasMore: from + items.length < totalCount,
    };
  } catch (err) {
    throw translateSupabaseError(err);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches global approved taxonomy from Supabase.
 */
export async function fetchGlobalTaxonomyFromSupabase(): Promise<QuestionTaxonomySnapshot> {
  const client = getSupabaseClient();
  if (!client) {
    throw new SupabaseBackendError({
      message: 'Supabase is not configured.',
      category: 'NOT_CONFIGURED',
      isRetryable: false,
    });
  }

  try {
    const [examsRes, subjectsRes, topicsRes] = await Promise.all([
      client
        .from('taxonomy_exams')
        .select('*')
        .eq('is_archived', false)
        .order('sort_order', { ascending: true }),
      client
        .from('taxonomy_subjects')
        .select('*')
        .eq('is_archived', false)
        .order('sort_order', { ascending: true }),
      client
        .from('taxonomy_topics')
        .select('*')
        .eq('is_archived', false)
        .order('sort_order', { ascending: true }),
    ]);

    if (examsRes.error) throw translateSupabaseError(examsRes.error);
    if (subjectsRes.error) throw translateSupabaseError(subjectsRes.error);
    if (topicsRes.error) throw translateSupabaseError(topicsRes.error);

    return {
      exams: Array.from(
        new Map((examsRes.data ?? []).map(mapRowToTaxonomyExam).map((e) => [e.id, e])).values(),
      ),
      subjects: Array.from(
        new Map((subjectsRes.data ?? []).map(mapRowToTaxonomySubject).map((s) => [s.id, s])).values(),
      ),
      topics: Array.from(
        new Map((topicsRes.data ?? []).map(mapRowToTaxonomyTopic).map((t) => [t.id, t])).values(),
      ),
    };
  } catch (err) {
    throw translateSupabaseError(err);
  }
}

/**
 * Merges remote published questions into local question cache safely:
 * - Never overwrites locally authored drafts or in-review questions.
 * - Updates published questions only when remote updatedAt is newer.
 */
export function mergeRemotePublishedQuestions(
  localQuestions: QuestionRecord[],
  remotePublished: QuestionRecord[],
): QuestionRecord[] {
  const map = new Map<string, QuestionRecord>();
  for (const localQ of localQuestions) {
    map.set(localQ.id, localQ);
  }

  for (const remoteQ of remotePublished) {
    if (remoteQ.status !== 'published') continue;
    const existing = map.get(remoteQ.id);
    if (!existing) {
      map.set(remoteQ.id, remoteQ);
      continue;
    }

    // Never overwrite a local draft or pending_review question
    if (existing.status === 'draft' || existing.status === 'pending_review') {
      continue;
    }

    const existingTime = new Date(existing.updatedAt).getTime();
    const remoteTime = new Date(remoteQ.updatedAt).getTime();
    if (remoteTime >= existingTime) {
      map.set(remoteQ.id, remoteQ);
    }
  }

  return Array.from(map.values());
}

/**
 * Hybrid QuestionRepository wrapper that preserves local Admin Studio & offline
 * operation while synchronizing published questions from Supabase when available.
 */
export function createSupabaseHybridQuestionRepository(
  localRepo: QuestionRepository,
): QuestionRepository {
  return {
    ...localRepo,

    async getById(questionId: Id): Promise<QuestionRecord | null> {
      const local = await localRepo.getById(questionId);
      if (local) return local;

      const client = getSupabaseClient();
      if (!client) return null;

      try {
        const { data, error } = await client
          .from('questions')
          .select('*')
          .eq('id', questionId)
          .eq('status', 'published')
          .maybeSingle();

        if (error || !data) return null;
        return mapRowToQuestion(data);
      } catch {
        return null;
      }
    },

    async getPublishedForPractice(
      taxonomy: QuestionTaxonomySnapshot,
      filters?: Omit<
        QuestionSearchFilters,
        'status' | 'onlyPublished' | 'includeArchived'
      >,
    ): Promise<QuestionRecord[]> {
      const client = getSupabaseClient();
      if (client) {
        try {
          const remotePage = await fetchPublishedQuestionsFromSupabase({
            subjectId: filters?.subjectId,
            topicId: filters?.topicId,
            examId: filters?.examId,
            difficulty: filters?.difficulty,
            type: filters?.type,
            languageMode: filters?.language,
            pageSize: 100,
          });
          if (remotePage.items.length > 0) {
            const currentLocal = await localRepo.getAll();
            const merged = mergeRemotePublishedQuestions(
              currentLocal,
              remotePage.items,
            );
            await localRepo.replaceAll(merged);
          }
        } catch (error) {
          const cached = await localRepo.getPublishedForPractice(taxonomy, filters);
          if (cached.length) return cached;
          // A failed query is not evidence that a topic has no published questions.
          throw error;
        }
      }

      return localRepo.getPublishedForPractice(taxonomy, filters);
    },
  };
}
