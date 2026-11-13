import { mcqTopicFileSchema, mcqToQuestionRecord } from './mcqBank';
import type { QuestionRecord, QuestionTaxonomySnapshot } from '@/types/domain';

/** Public endpoint contains only published content, built from content/mcqs. No draft fallback. */
export async function loadPublishedTopicBank(
  topicId: string, taxonomy: QuestionTaxonomySnapshot, fetcher: typeof fetch = fetch,
): Promise<QuestionRecord[]> {
  const topic = taxonomy.topics.find((t) => t.id === topicId && t.isActive && !t.isArchived);
  if (!topic?.topicCode) return [];
  const url = `${import.meta.env.BASE_URL}mcq-bank/${encodeURIComponent(topic.topicCode)}.json`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetcher(url, { cache: 'no-cache', signal: controller.signal });
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`Could not load topic questions (${response.status}).`);
    const bank = mcqTopicFileSchema.parse(await response.json());
    if (bank.topic_id !== topic.id || bank.topic_code !== topic.topicCode || bank.subject_id !== topic.subjectId) {
      throw new Error('Question bank does not match the selected topic.');
    }
    if (bank.question_count !== bank.questions.length) throw new Error('Question count mismatch.');
    return bank.questions.filter((q) => q.status === 'published').map((q) => mcqToQuestionRecord(q, topic));
  } finally { clearTimeout(timeout); }
}
