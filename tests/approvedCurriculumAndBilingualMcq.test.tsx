import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import {
  evaluateTopicBilingualCompleteness,
  filterProfessionalKnowledgeTopicsForExams,
  resolveEducationalContentLanguage,
  toStructuredBilingualLearnContent,
  toStructuredBilingualTricksContent,
} from '@/services/questionBank/approvedCurriculum';
import {
  generateBilingualCsvTemplate,
  generateBilingualJsonTemplate,
} from '@/services/questionBank/exportService';
import { buildImportPreview } from '@/services/questionBank/importProcessor';
import { buildOriginalSampleQuestions } from '@/services/questionBank/sampleQuestionBank';
import {
  STARTER_TAXONOMY_EXAMS,
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { questionTaxonomyRepository } from '@/services/repositories';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { QuestionTaxonomySnapshot } from '@/types/domain';

const TEST_TAXONOMY: QuestionTaxonomySnapshot = {
  subjects: STARTER_TAXONOMY_SUBJECTS,
  topics: STARTER_TAXONOMY_TOPICS,
  exams: STARTER_TAXONOMY_EXAMS,
};

describe('Approved Subject Curriculum, Unique Topic Codes & Bilingual MCQ System', () => {
  beforeEach(async () => {
    localStorage.clear();
    await questionTaxonomyRepository.resetToStarterTaxonomy();
  });

  it('1. defines 62 active approved parent topics across the 7 core competitive exam subjects (with 2 IT Officer PK topics) and unique topicCodes', () => {
    const coreActiveSubjectCounts: Record<string, number> = {
      tax_subj_mathematics: 30,
      tax_subj_reasoning: 10,
      tax_subj_english: 6,
      tax_subj_general_awareness: 6,
      tax_subj_professional_knowledge: 2,
      tax_subj_speed_maths: 4,
      tax_subj_computer: 4,
    };

    const activeParentTopics = STARTER_TAXONOMY_TOPICS.filter(
      (t) =>
        t.parentTopicId === null &&
        t.isActive &&
        !t.isArchived &&
        Object.prototype.hasOwnProperty.call(
          coreActiveSubjectCounts,
          t.subjectId,
        ),
    );

    expect(activeParentTopics.length).toBe(62);

    for (const [subjectId, expectedCount] of Object.entries(
      coreActiveSubjectCounts,
    )) {
      const count = activeParentTopics.filter(
        (t) => t.subjectId === subjectId,
      ).length;
      expect(count).toBe(expectedCount);
    }

    // Verify all topicCodes are globally unique and non-empty
    const seenCodes = new Set<string>();
    for (const topic of STARTER_TAXONOMY_TOPICS) {
      expect(topic.topicCode).toBeTruthy();
      expect(seenCodes.has(topic.topicCode)).toBe(false);
      seenCodes.add(topic.topicCode);
    }

    // Verify English Topic 6 is titled "Reading Comprehension & Sentence Improvement" with code EN-REA-001
    const enRea001 = STARTER_TAXONOMY_TOPICS.find(
      (t) => t.topicCode === 'EN-REA-001',
    );
    expect(enRea001?.name).toBe(
      'Reading Comprehension & Sentence Improvement',
    );
  });

  it('2. ensures every approved topic has complete English (en) and Hindi (hi) Learn and Tricks content', () => {
    const coreParentTopics = STARTER_TAXONOMY_TOPICS.filter(
      (t) =>
        t.parentTopicId === null &&
        t.isActive &&
        !t.isArchived &&
        t.subjectId !== 'tax_subj_science' &&
        t.subjectId !== 'tax_subj_hindi',
    );

    for (const topic of coreParentTopics) {
      const completeness = evaluateTopicBilingualCompleteness(topic);
      expect(completeness.isFullyBilingual).toBe(true);
      expect(completeness.isPublishReady).toBe(true);
      expect(completeness.missingFields).toEqual([]);

      const learn = toStructuredBilingualLearnContent(topic);
      expect(learn).not.toBeNull();
      expect(learn!.en.overview.length).toBeGreaterThan(10);
      expect(learn!.hi.overview.length).toBeGreaterThan(10);

      const tricks = toStructuredBilingualTricksContent(topic);
      expect(tricks).not.toBeNull();
      expect(tricks!.en.shortcuts_and_tricks.length).toBeGreaterThan(0);
      expect(tricks!.hi.shortcuts_and_tricks.length).toBeGreaterThan(0);
      expect(tricks!.en.common_mistakes_to_avoid.length).toBeGreaterThan(0);
      expect(tricks!.hi.common_mistakes_to_avoid.length).toBeGreaterThan(0);
    }
  });

  it('3. enforces immutable permanent topic_code and rejects image-based reasoning topics', async () => {
    // Attempt to mutate topicCode on an existing topic
    await expect(
      questionTaxonomyRepository.upsertTopic({
        id: 'tax_topic_reas_analogy',
        subjectId: 'tax_subj_reasoning',
        name: 'Analogy & Classification Updated',
        topicCode: 'VR-VER-999',
      }),
    ).rejects.toThrow(/is permanent and cannot be modified/i);

    // Attempt to create an image-based reasoning topic
    await expect(
      questionTaxonomyRepository.upsertTopic({
        subjectId: 'tax_subj_reasoning',
        name: 'Mirror Image and Paper Folding Figures',
      }),
    ).rejects.toThrow(/image-based|non-verbal/i);
  });

  it('4. scopes Professional Knowledge strictly to the 2 active IT Officer topics (PK-IT-001 and PK-IT-002) while archiving retired non-IT topics', () => {
    const pkTopics = STARTER_TAXONOMY_TOPICS.filter(
      (t) =>
        t.subjectId === 'tax_subj_professional_knowledge' &&
        t.parentTopicId === null,
    );
    expect(pkTopics.length).toBe(5);

    const activePkTopics = filterProfessionalKnowledgeTopicsForExams(pkTopics, [
      'IBPS_SO_IT',
    ]);
    expect(activePkTopics.map((t) => t.topicCode)).toEqual([
      'PK-IT-001',
      'PK-IT-002',
    ]);
    expect(activePkTopics.map((t) => t.name)).toEqual([
      'DBMS, Software Engineering & Data Structures',
      'Operating Systems & Computer Networks',
    ]);

    // Non-IT retired PK topics remain archived and never appear in active student filtering
    const fallbackFiltered = filterProfessionalKnowledgeTopicsForExams(
      pkTopics,
      ['CTET'],
    );
    expect(fallbackFiltered.map((t) => t.topicCode)).toEqual([
      'PK-IT-001',
      'PK-IT-002',
    ]);
  });

  it('5. validates bilingual CSV and JSON templates and enforces all 11 strict validation rules', () => {
    // Valid Bilingual CSV template passes with 0 errors
    const validCsv = generateBilingualCsvTemplate('VR-VER-001');
    const csvPreview = buildImportPreview({
      fileName: 'valid_bilingual.csv',
      format: 'csv',
      content: validCsv,
      mode: 'add_new',
      existingQuestions: [],
      taxonomy: TEST_TAXONOMY,
    });
    expect(csvPreview.fatalParseErrors).toEqual([]);
    expect(csvPreview.validCount).toBe(2);
    expect(csvPreview.invalidCount).toBe(0);
    expect(csvPreview.rows[0].parsedQuestion?.topicCode).toBe('VR-VER-001');
    expect(csvPreview.rows[0].parsedQuestion?.statementHi).toContain(
      'डॉक्टर : अस्पताल',
    );

    // Valid Bilingual JSON template passes with 0 errors
    const validJson = generateBilingualJsonTemplate('QA-ARI-005');
    const jsonPreview = buildImportPreview({
      fileName: 'valid_bilingual.json',
      format: 'json',
      content: validJson,
      mode: 'add_new',
      existingQuestions: [],
      taxonomy: TEST_TAXONOMY,
    });
    expect(jsonPreview.fatalParseErrors).toEqual([]);
    expect(jsonPreview.validCount).toBe(1);
    expect(jsonPreview.invalidCount).toBe(0);
    expect(jsonPreview.rows[0].parsedQuestion?.topicCode).toBe(
      'QA-ARI-005',
    );

    // Test invalid bilingual JSON records triggering the 11 strict validation rules
    const invalidJsonPayload = JSON.stringify([
      // Row 1: Unknown topic_code + missing Hindi question + missing Hindi explanation + invalid correct_option + missing exam_codes
      {
        question_id: 'BAD-Q-01',
        topic_code: 'UNKNOWN-999',
        subject_code: 'VR',
        difficulty: 'easy',
        question_type: 'single_correct_mcq',
        question: {
          en: 'Which word is the odd one out?',
          hi: '',
        },
        options: {
          A: { en: 'Apple', hi: 'सेब' },
          B: { en: 'Mango', hi: 'आम' },
          C: { en: 'Potato', hi: '' },
          D: { en: 'Banana', hi: 'केला' },
        },
        correct_option: 'E',
        explanation: {
          en: 'Potato is a root vegetable while others are fruits.',
          hi: '',
        },
        exam_codes: [],
      },
      // Row 2: Duplicate question_id + multiple correct options + non-MCQ type + disallowed image field
      {
        question_id: 'BAD-Q-01',
        topic_code: 'VR-VER-001',
        subject_code: 'VR',
        difficulty: 'medium',
        question_type: 'multiple_choice',
        image_url: 'https://example.com/figure1.png',
        question: {
          en: 'Refer to the figure below and find the mirror image.',
          hi: 'नीचे दी गई आकृति का दर्पण प्रतिबिंब ज्ञात कीजिए।',
        },
        options: {
          A: { en: 'Fig 1', hi: 'आकृति 1' },
          B: { en: 'Fig 2', hi: 'आकृति 2' },
          C: { en: 'Fig 3', hi: 'आकृति 3' },
        },
        correct_option: 'A,B',
        explanation: {
          en: 'Mirror image flips horizontally.',
          hi: 'दर्पण प्रतिबिंब क्षैतिज रूप से पलटता है।',
        },
        exam_codes: ['SSC_CGL'],
      },
    ]);

    const invalidPreview = buildImportPreview({
      fileName: 'invalid_bilingual.json',
      format: 'json',
      content: invalidJsonPayload,
      mode: 'add_new',
      existingQuestions: [],
      taxonomy: TEST_TAXONOMY,
    });

    expect(invalidPreview.validCount).toBe(0);
    expect(invalidPreview.invalidCount).toBe(2);

    const row1Errors = invalidPreview.rows[0].errors.join(' | ');
    expect(row1Errors).toMatch(/topic_code/i);
    expect(row1Errors).toMatch(/Hindi/i);
    expect(row1Errors).toMatch(/Option C/i);
    expect(row1Errors).toMatch(/correct_option/i);
    expect(row1Errors).toMatch(/exam/i);

    const row2Errors = invalidPreview.rows[1].errors.join(' | ');
    expect(row2Errors).toMatch(/Duplicate/i);
    expect(row2Errors).toMatch(/single_correct_mcq/i);
    expect(row2Errors).toMatch(/Multiple correct/i);
    expect(row2Errors).toMatch(/4 options/i);
    expect(row2Errors).toMatch(/Image|media|figure/i);
  });

  it('6. ensures all 24 starter sample questions are bilingual 4-option MCQs with valid topicCode', () => {
    const sampleQuestions = buildOriginalSampleQuestions('published');
    expect(sampleQuestions.length).toBeGreaterThanOrEqual(24);
    for (const q of sampleQuestions) {
      expect(q.type).toBe('single_choice');
      expect(q.topicCode).toBeTruthy();
      expect(q.statement.length).toBeGreaterThan(5);
      expect(q.statementHi?.length).toBeGreaterThan(5);
      expect(q.explanation.length).toBeGreaterThan(5);
      expect(q.explanationHi?.length).toBeGreaterThan(5);
      expect(q.options.length).toBe(4);
      for (const opt of q.options) {
        expect(opt.text.length).toBeGreaterThan(0);
        expect(opt.textHi?.length).toBeGreaterThan(0);
      }
    }
  });

  it('7. follows the Language Policy on Student SubjectWorkspacePage (en->EN, hi->HI, hinglish->EN content) with no separate in-topic language toggle and no student-visible topic_code', async () => {
    expect(resolveEducationalContentLanguage('en')).toBe('en');
    expect(resolveEducationalContentLanguage('hi')).toBe('hi');
    expect(resolveEducationalContentLanguage('hinglish')).toBe('en');

    await useSubjectStore.getState().loadSubjects();
    await useQuestionBankStore.getState().loadQuestionBank();

    // Render Quantitative Aptitude workspace in Hindi ('hi')
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/subjects/tax_subj_mathematics']}>
        <Routes>
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    // TopicCode must never appear in student-facing workspace
    expect(screen.queryByText(/QA-ARI-001/)).toBeNull();
    expect(screen.queryByText(/QA-ARI-005/)).toBeNull();

    // Hindi topic title should be visible when website language is 'hi'
    expect(screen.getAllByText(/संख्या पद्धति/).length).toBeGreaterThan(0);

    unmount();

    // Render Quantitative Aptitude workspace in Hinglish ('hinglish') -> educational content must be in English
    await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
    render(
      <MemoryRouter initialEntries={['/app/subjects/tax_subj_mathematics']}>
        <Routes>
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText(/QA-ARI-001/)).toBeNull();
    expect(screen.getAllByText(/Number System/).length).toBeGreaterThan(0);
  });
});
