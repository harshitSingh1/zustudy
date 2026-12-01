import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { STARTER_TAXONOMY_SUBJECTS, STARTER_TAXONOMY_TOPICS, STARTER_TAXONOMY_EXAMS } from '@/services/questionBank/starterTaxonomy';
import { loadPublishedTopicBank } from '@/services/questionBank/topicBankLoader';
import { mcqTopicFileSchema } from '@/services/questionBank/mcqBank';
import { publishedTopicAsset } from '../scripts/mcq-vite-plugin';
import { publishedQuestionSummaries } from '@/services/questionBank/publishedBankIndex';
import { mcqTopics } from '../scripts/mcq-catalogue';
import { usePracticeStore } from '@/store/usePracticeStore';
import { setLocalBackendModeForTesting } from '@/lib/supabase/client';

const manifest = JSON.parse(readFileSync('content/mcqs/manifest.json', 'utf8')) as { topics: Array<{ topic_id: string; topic_code: string; subject_id: string; file: string }> };
const taxonomy = { subjects: STARTER_TAXONOMY_SUBJECTS, topics: STARTER_TAXONOMY_TOPICS, exams: STARTER_TAXONOMY_EXAMS };
const files = manifest.topics.map((t) => mcqTopicFileSchema.parse(JSON.parse(readFileSync(`content/mcqs/${t.file}`, 'utf8'))));
const index = files.map((f) => ({ topic_id: f.topic_id, topic_code: f.topic_code, subject_id: f.subject_id,
  questions: f.questions.filter((q) => q.status === 'published').map((q) => ({ id: q.question_id, difficulty: q.difficulty })) }));
const serveFile: typeof fetch = vi.fn(async (input) => {
  const path = String(input);
  const body = path.endsWith('/index.json') ? JSON.stringify({ schemaVersion: 1, topics: index }) :
    (() => { const file = files.find((f) => path.endsWith(`/${f.topic_code}.json`)); return file ? publishedTopicAsset(file) : null; })();
  return { ok: Boolean(body), status: body ? 200 : 404, json: async () => JSON.parse(body!) } as Response;
});

describe('Real repository MCQ files and shared practice counts', () => {
  it('resolves every approved topic to exactly one source file without inventing counts', () => {
    expect(mcqTopics).toHaveLength(62);
    for (const topic of mcqTopics) {
      const matching = files.filter((f) => f.topic_id === topic.id && f.topic_code === topic.topicCode && f.subject_id === topic.subjectId);
      expect(matching).toHaveLength(1);
      expect(matching[0].question_count).toBe(50);
      expect(matching[0].questions).toHaveLength(50);
      expect(matching[0].questions.every(q => q.status === 'published')).toBe(true);
      expect(new Set(matching[0].questions.map(q => q.question_id)).size).toBe(50);
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        expect(matching[0].questions.filter(q => q.difficulty === difficulty)).toHaveLength(
          { easy: 15, medium: 25, hard: 10 }[difficulty]
        );
      }
      expect(matching[0].questions.every(q => !/Practice Question #|for this concept/i.test(q.question_en))).toBe(true);
    }
  });
  for (const code of manifest.topics.map(t => t.topic_code)) it(`loads the actual 50 bilingual ${code} records`, async () => {
    const file = files.find((f) => f.topic_code === code)!;
    const questions = await loadPublishedTopicBank(file.topic_id, taxonomy, serveFile);
    expect(questions).toHaveLength(50);
    expect(questions.map((q) => q.id)).toEqual(file.questions.map((q) => q.question_id));
    expect(questions.every((q) => q.topicCode === code && q.topicId === file.topic_id && q.statementHi && q.explanationHi && q.options.length === 4 && q.options.every((o) => o.textHi))).toBe(true);
  });
  it('keeps subject discovery and selected-topic counts in agreement with real published files', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(serveFile);
    setLocalBackendModeForTesting(true);
    try {
      await usePracticeStore.getState().loadPracticeArena();
      const state = usePracticeStore.getState();
      expect(state.error).toBeNull();
      for (const subject of state.subjectDiscovery) {
        const expected = index.filter((t) => t.subject_id === subject.subjectId).reduce((n,t) => n+t.questions.length,0);
        expect(subject.publishedQuestionCount).toBe(expected);
        for (const topic of subject.topics) expect(topic.publishedQuestionCount).toBe(index.find((t) => t.topic_id === topic.topicId)?.questions.length ?? 0);
      }
      const summaries = publishedQuestionSummaries([], taxonomy, index);
      expect(new Set(summaries.map((q) => q.id)).size).toBe(summaries.length);
    } finally {
      spy.mockRestore();
      setLocalBackendModeForTesting(false);
    }
  });
});
