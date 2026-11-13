import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { mcqTopicFileSchema, mcqToQuestionRecord } from '@/services/questionBank/mcqBank';
import { loadPublishedTopicBank } from '@/services/questionBank/topicBankLoader';
import { withTopicBank } from '@/services/repositories/topicBankQuestionRepository';
import { STARTER_TAXONOMY_SUBJECTS, STARTER_TAXONOMY_TOPICS, STARTER_TAXONOMY_EXAMS } from '@/services/questionBank/starterTaxonomy';
import { resolveEducationalContentLanguage } from '@/services/questionBank/approvedCurriculum';
import { buildDefaultPracticeConfig, createQuizAttemptRecord, updateAttemptQuestionResponse, checkQuestionImmediateFeedback, submitQuizAttempt } from '@/services/practice/quizAttemptEngine';
import { createLocalQuizAttemptRepository } from '@/services/repositories/local/localQuizAttemptRepository';
import { quizAttemptRecordListSchema } from '@/lib/validation/practice';
import { createVersionedStore } from '@/services/storage/versionedStore';
import type { QuestionRepository } from '@/services/repositories/interfaces/QuestionRepository';
import type { QuizAttemptRecord } from '@/types/domain';
import { publishedTopicAsset } from '../scripts/mcq-vite-plugin';
import { similarity } from '../scripts/validate-mcq-bank';
import { mapQuestionToRow, mapRowToQuestion } from '@/services/repositories/supabase/mappers';
import type { Database } from '@/lib/supabase/database.types';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';

const taxonomy = { subjects: STARTER_TAXONOMY_SUBJECTS, topics: STARTER_TAXONOMY_TOPICS, exams: STARTER_TAXONOMY_EXAMS };
const bank = mcqTopicFileSchema.parse(JSON.parse(readFileSync('content/mcqs/professional-knowledge/PK-IT-001.json', 'utf8')));
const topic = taxonomy.topics.find((t) => t.id === bank.topic_id)!;
const published = { ...bank, questions: bank.questions.map((q) => ({ ...q, status: 'published' as const })) };
const fetcher = (body: unknown, status = 200) => vi.fn(async () => ({ ok: status === 200, status, json: async () => body })) as unknown as typeof fetch;

describe('Dedicated MCQ bank', () => {
  it('preserves query failures when neither cache nor published static content is available', async () => {
    const failure = new Error('Question query denied');
    const repo = { getPublishedForPractice: vi.fn().mockRejectedValue(failure), getAll: vi.fn(async () => []) } as unknown as QuestionRepository;
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(fetcher({}, 404));
    try {
      await expect(withTopicBank(repo).getPublishedForPractice(taxonomy, { topicId: topic.id })).rejects.toThrow('Question query denied');
    } finally { spy.mockRestore(); }
  });
  it('loads only the requested topic and excludes drafts', async () => {
    const fetch = fetcher({ ...published, questions: [...published.questions.slice(0, 49), { ...bank.questions[49], status: 'draft' }] });
    const records = await loadPublishedTopicBank(topic.id, taxonomy, fetch);
    expect(records).toHaveLength(49);
    expect(records.every((q) => q.topicId === topic.id && q.topicCode === topic.topicCode)).toBe(true);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('mcq-bank/PK-IT-001.json'), expect.objectContaining({ cache: 'no-cache', signal: expect.any(AbortSignal) }));
  });
  it('rejects cross-topic responses and malformed options', async () => {
    await expect(loadPublishedTopicBank(topic.id, taxonomy, fetcher({ ...published, topic_id: 'other' }))).rejects.toThrow('selected topic');
    const invalid = structuredClone(published);
    invalid.questions[0].option_d_hi = '';
    await expect(loadPublishedTopicBank(topic.id, taxonomy, fetcher(invalid))).rejects.toThrow();
  });
  it('distinguishes unavailable content from request failures', async () => {
    expect(await loadPublishedTopicBank(topic.id, taxonomy, fetcher({}, 404))).toEqual([]);
    await expect(loadPublishedTopicBank(topic.id, taxonomy, fetcher({}, 503))).rejects.toThrow('503');
    const fetch = fetcher(published);
    expect(await loadPublishedTopicBank('unknown-topic', taxonomy, fetch)).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('maps bilingual statements, options, answers, and Hindi/Hinglish selection without changing answers', () => {
    const record = mcqToQuestionRecord(bank.questions[0], topic);
    expect(record.statementHi).toBe(bank.questions[0].question_hi);
    expect(record.options.every((o) => o.text && o.textHi)).toBe(true);
    expect(record.answer).toEqual({ kind: 'single_choice', correctOptionId: `opt_${bank.questions[0].correct_option.toLowerCase()}` });
    expect(['hi', 'en', 'hinglish'].map(resolveEducationalContentLanguage)).toEqual(['hi', 'en', 'en']);
  });
  it('round-trips bilingual database rows without an unsupported local language value', () => {
    const record = mcqToQuestionRecord(published.questions[0], topic);
    const row = mapQuestionToRow(record) as Database['public']['Tables']['questions']['Row'];
    expect(row.language_mode).toBe('bilingual');
    const restored = mapRowToQuestion(row);
    expect(restored.language).toBe('en');
    expect(restored.statementHi).toBe(record.statementHi);
    expect(getPublishedQuestionsForPractice([restored], taxonomy, { topicId: topic.id, language: 'hi' })).toHaveLength(1);
  });
  it('evaluates correct and incorrect answers and saves an immutable finalized attempt exactly once', async () => {
    localStorage.clear();
    const record = mcqToQuestionRecord(published.questions[0], topic);
    const repo = createLocalQuizAttemptRepository(createVersionedStore<QuizAttemptRecord[]>('mcq-test.attempts', 1, quizAttemptRecordListSchema));
    const attempt = createQuizAttemptRecord({ config: buildDefaultPracticeConfig({ topicId: topic.id, requestedQuestionCount: 1, shuffleQuestions: false }), questions: [record], taxonomy });
    const correctId = `opt_${published.questions[0].correct_option.toLowerCase()}`;
    const answer = (id: string) => checkQuestionImmediateFeedback({ questionId: record.id, attempt: updateAttemptQuestionResponse({ attempt, questionId: record.id, response: { kind: 'single_choice', selectedOptionId: id } }) });
    expect(answer(record.options.find((o) => o.id !== correctId)!.id).itemStates[record.id].evaluation?.status).toBe('incorrect');
    const checked = answer(correctId);
    expect(checked.itemStates[record.id].evaluation?.status).toBe('correct');
    await repo.saveAttempt(checked);
    expect((await repo.getById(attempt.id))?.itemStates[record.id].immediateChecked).toBe(true);
    const finalized = submitQuizAttempt({ attempt: checked });
    await repo.saveAttempt(finalized);
    await repo.saveAttempt(attempt);
    await repo.saveAttempt({ ...finalized, submittedAt: '2099-01-01T00:00:00.000Z' });
    expect(await repo.getAll()).toHaveLength(1);
    expect((await repo.getById(attempt.id))?.submittedAt).toBe(finalized.submittedAt);
  });
  it('never requests a topic bank for broad discovery', async () => {
    const local = { getPublishedForPractice: vi.fn(async () => []), getAll: vi.fn(async () => []) } as unknown as QuestionRepository;
    const fetch = vi.spyOn(globalThis, 'fetch');
    expect(await withTopicBank(local).getPublishedForPractice(taxonomy)).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRestore();
  });
  it('detects number-only variants and emits no draft content into the build', () => {
    expect(similarity('Find 25 percent of 200 rupees.', 'Find 30 percent of 400 rupees.')).toBe(1);
    const drafts = { ...bank, questions: bank.questions.map((q) => ({ ...q, status: 'draft' })) };
    expect(publishedTopicAsset(drafts)).toBeNull();
    const mixed = { ...drafts, questions: [published.questions[0], ...drafts.questions.slice(1)] };
    const asset = JSON.parse(publishedTopicAsset(mixed)!);
    expect(asset.question_count).toBe(1);
    expect(asset.questions.map((q: { question_id: string }) => q.question_id)).toEqual([published.questions[0].question_id]);
  });
});
