import { z } from 'zod';
import { getPublishedQuestionsForPractice } from './questionSearch';
import type { QuestionRecord, QuestionTaxonomySnapshot, QuizAttemptConfig } from '@/types/domain';

const schema = z.object({ schemaVersion: z.literal(1), topics: z.array(z.object({
  topic_id: z.string(), topic_code: z.string(), subject_id: z.string(), questions: z.array(z.object({
    id: z.string(), difficulty: z.enum(['easy', 'medium', 'hard']),
  })),
})) });
export type PublishedBankIndex = z.infer<typeof schema>['topics'];
export async function loadPublishedBankIndex(): Promise<PublishedBankIndex> {
  const response = await fetch(`${import.meta.env.BASE_URL}mcq-bank/index.json`, { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`Question catalogue request failed (${response.status}).`);
  return schema.parse(await response.json()).topics;
}

export function publishedQuestionSummaries(questions: QuestionRecord[], taxonomy: QuestionTaxonomySnapshot, index: PublishedBankIndex) {
  const map = new Map<string, { id: string; topicId: string; subjectId: string; difficulty: 'easy' | 'medium' | 'hard'; examIds: string[]; bilingual: boolean; type: string; tags: string[] }>();
  for (const entry of index) {
    const topic = taxonomy.topics.find((t) => t.id === entry.topic_id && t.topicCode === entry.topic_code && t.subjectId === entry.subject_id && t.isActive && !t.isArchived);
    if (!topic) throw new Error(`Published catalogue topic mismatch: ${entry.topic_code}`);
    for (const q of entry.questions) map.set(q.id, { ...q, topicId: topic.id, subjectId: topic.subjectId,
      examIds: topic.applicableExamIds ?? [], bilingual: true, type: 'single_choice', tags: ['mcq-bank', 'bilingual', 'ai-authored'] });
  }
  const indexedTopics = new Set(index.filter((e) => e.questions.length).map((e) => e.topic_id));
  for (const q of getPublishedQuestionsForPractice(questions, taxonomy)) {
    if (q.source.isSampleData || /Practice Question #|for this concept/i.test(q.statement) || indexedTopics.has(q.topicId)) continue;
    map.set(q.id, { id: q.id, topicId: q.topicId,
      subjectId: q.subjectId, difficulty: q.difficulty, examIds: q.examCategoryIds, bilingual: Boolean(q.statementHi), type: q.type, tags: q.tags });
  }
  for (const q of questions) if (q.status !== 'published' && !indexedTopics.has(q.topicId)) map.delete(q.id);
  return [...map.values()];
}

export function filterQuestionSummaries(summaries: ReturnType<typeof publishedQuestionSummaries>, config: QuizAttemptConfig) {
  return summaries.filter((q) => (!config.topicId || config.topicId === 'all' || q.topicId === config.topicId) &&
    (!config.subjectIds.length || config.subjectIds.includes(q.subjectId)) &&
    (!config.examId || config.examId === 'all' || q.examIds.includes(config.examId)) &&
    (config.difficulty === 'mixed' || q.difficulty === config.difficulty) &&
    (!config.questionTypes.length || config.questionTypes.includes(q.type as QuestionRecord['type'])) &&
    (!config.tag || q.tags.includes(config.tag)) && (config.subtopicId === 'all' || !config.subtopicId));
}
