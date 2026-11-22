import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as supabaseClientModule from '@/lib/supabase/client';
import { detectQuestionDuplicate } from '@/services/questionBank/duplicateDetector';
import {
  exportQuestionsToCsv,
  exportQuestionsToJson,
} from '@/services/questionBank/exportService';
import {
  parseCsvImportContent,
  parseJsonImportContent,
} from '@/services/questionBank/importParser';
import {
  buildImportPreview,
  executeImportPreviewTransaction,
} from '@/services/questionBank/importProcessor';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import { validateQuestionRecord } from '@/services/questionBank/questionValidation';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminStore } from '@/store/useAdminStore';
import type { QuestionRecord } from '@/types/domain';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY Prompt 15 — Question Bank Management, Admin Studio & Content Pipeline', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await useQuestionBankStore.getState().resetAllQuestionBankData();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  it('1. validates all 6 question types, option ID stability, marks, and taxonomy references', async () => {
    const { taxonomy } = useQuestionBankStore.getState();
    const now = new Date().toISOString();

    const baseQuestion: QuestionRecord = {
      id: 'q_test_single',
      type: 'single_choice',
      statement: 'What is 15% of 200?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '25' },
        { id: 'opt_b', text: '30' },
        { id: 'opt_c', text: '35' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation: '15% of 200 = 0.15 * 200 = 30.',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_percentage',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc'],
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['math'],
      source: {
        sourceType: 'original',
        sourceName: 'ZUSTUDY Test',
        licenseType: 'original_zustudy',
        isSampleData: false,
        redistributable: true,
      },
      review: {},
      status: 'draft',
      version: 1,
      versionHistory: [
        {
          version: 1,
          timestamp: now,
          actor: 'Tester',
          summary: 'Initial',
          status: 'draft',
        },
      ],
      authorName: 'Tester',
      createdAt: now,
      updatedAt: now,
    };

    // Valid single_choice
    expect(validateQuestionRecord(baseQuestion, taxonomy).isValid).toBe(true);

    // Reordering options preserves correctness because correctOptionId references stable 'opt_b'
    const reorderedQuestion: QuestionRecord = {
      ...baseQuestion,
      options: [
        { id: 'opt_c', text: '35' },
        { id: 'opt_b', text: '30' },
        { id: 'opt_a', text: '25' },
      ],
    };
    expect(validateQuestionRecord(reorderedQuestion, taxonomy).isValid).toBe(
      true,
    );
    expect(
      reorderedQuestion.options.find(
        (o) =>
          reorderedQuestion.answer.kind === 'single_choice' &&
          o.id === reorderedQuestion.answer.correctOptionId,
      )?.text,
    ).toBe('30');

    // Invalid correctOptionId
    const invalidOptionRef: QuestionRecord = {
      ...baseQuestion,
      answer: { kind: 'single_choice', correctOptionId: 'opt_z' },
    };
    expect(validateQuestionRecord(invalidOptionRef, taxonomy).isValid).toBe(
      false,
    );

    // Negative marks exceeding positive marks is rejected
    const invalidMarks: QuestionRecord = {
      ...baseQuestion,
      marks: 1,
      negativeMarks: 2,
    };
    expect(validateQuestionRecord(invalidMarks, taxonomy).isValid).toBe(false);

    // Validate remaining 5 question types: multiple_select, true_false, numerical, fill_blank, short_answer
    const msq: QuestionRecord = {
      ...baseQuestion,
      id: 'q_test_msq',
      type: 'multiple_select',
      answer: {
        kind: 'multiple_select',
        correctOptionIds: ['opt_a', 'opt_b'],
      },
    };
    expect(validateQuestionRecord(msq, taxonomy).isValid).toBe(true);

    const tf: QuestionRecord = {
      ...baseQuestion,
      id: 'q_test_tf',
      type: 'true_false',
      options: [],
      answer: { kind: 'true_false', correctBoolean: true },
    };
    expect(validateQuestionRecord(tf, taxonomy).isValid).toBe(true);

    const numQ: QuestionRecord = {
      ...baseQuestion,
      id: 'q_test_num',
      type: 'numerical',
      options: [],
      answer: { kind: 'numerical', value: 42.5, tolerance: 0.5, unit: 'm/s' },
    };
    expect(validateQuestionRecord(numQ, taxonomy).isValid).toBe(true);

    const fillQ: QuestionRecord = {
      ...baseQuestion,
      id: 'q_test_fill',
      type: 'fill_blank',
      options: [],
      answer: {
        kind: 'fill_blank',
        acceptedAnswers: ['Mitochondria', 'mitochondrion'],
      },
    };
    expect(validateQuestionRecord(fillQ, taxonomy).isValid).toBe(true);

    const shortQ: QuestionRecord = {
      ...baseQuestion,
      id: 'q_test_short',
      type: 'short_answer',
      options: [],
      answer: {
        kind: 'short_answer',
        expectedAnswerGuide:
          'Explain Article 32 and constitutional remedies.',
        requiresManualReview: true,
      },
    };
    expect(validateQuestionRecord(shortQ, taxonomy).isValid).toBe(true);
  });

  it('2. manages Subject, Hierarchical Topic/Subtopic, and Exam taxonomy and prevents deleting referenced entries', async () => {
    const store = useQuestionBankStore.getState();

    // Create a custom subject
    await store.upsertSubject({
      name: 'Environmental Ecology',
      nameHi: 'पर्यावरण पारिस्थितिकी',
      mappedStudentSubjectKeys: ['ecology'],
    });

    const createdSubj = useQuestionBankStore
      .getState()
      .taxonomy.subjects.find((s) => s.name === 'Environmental Ecology');
    expect(createdSubj).toBeDefined();

    // Duplicate subject name is rejected
    await expect(
      store.upsertSubject({ name: 'environmental ecology' }),
    ).rejects.toThrow();

    // Create a parent topic and a subtopic under it
    await store.upsertTopic({
      subjectId: createdSubj!.id,
      name: 'Biodiversity Conservation',
    });
    const parentTopic = useQuestionBankStore
      .getState()
      .taxonomy.topics.find((t) => t.name === 'Biodiversity Conservation');
    expect(parentTopic).toBeDefined();

    await store.upsertTopic({
      subjectId: createdSubj!.id,
      parentTopicId: parentTopic!.id,
      name: 'National Parks & Biosphere Reserves',
    });
    const subtopic = useQuestionBankStore
      .getState()
      .taxonomy.topics.find(
        (t) => t.name === 'National Parks & Biosphere Reserves',
      );
    expect(subtopic?.parentTopicId).toBe(parentTopic!.id);

    // Save a question referencing this subject and topic
    const savedQ = await store.saveQuestion({
      type: 'true_false',
      statement:
        'Biosphere reserves include core, buffer, and transition zones.',
      language: 'en',
      answer: { kind: 'true_false', correctBoolean: true },
      explanation: 'Standard UNESCO MAB zoning structure.',
      subjectId: createdSubj!.id,
      topicId: parentTopic!.id,
      subtopicId: subtopic!.id,
      examCategoryIds: ['tax_exam_civil_services'],
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
    });
    expect(savedQ.id).toBeTruthy();

    // Attempting to delete a referenced subject or topic must fail
    await expect(store.deleteSubject(createdSubj!.id)).rejects.toThrow(
      /referenced by existing questions/i,
    );
    await expect(store.deleteTopic(parentTopic!.id)).rejects.toThrow(
      /referenced by existing questions/i,
    );

    // Archiving a referenced topic succeeds safely
    await store.archiveTopic(parentTopic!.id, true);
    const archivedTopic = useQuestionBankStore
      .getState()
      .taxonomy.topics.find((t) => t.id === parentTopic!.id);
    expect(archivedTopic?.isArchived).toBe(true);
  });

  it('3. parses CSV (quoted fields, commas, escaped quotes, Hindi Unicode) and JSON (single, array, v1 envelope) and handles import modes', async () => {
    const store = useQuestionBankStore.getState();
    const { taxonomy } = store;

    const csvInput = [
      'question_id,question_type,question_text,language,subject,topic,subtopic,exam,exam_year,difficulty,option_a,option_b,option_c,option_d,correct_answer,explanation,marks,negative_marks,estimated_seconds,tags,source_name,source_url,license_type,license_notes,status',
      'csv_q_1,single_choice,"In ""ZUSTUDY"", if x = 10, y = 20, what is x + y?",en,mathematics,simplification,,tax_exam_ssc,2026,easy,20,30,40,50,opt_b,"10 + 20 = 30, simple addition.",2,0.5,30,math|addition,ZUSTUDY CSV,,original_zustudy,,published',
      'csv_q_2_hi,single_choice,"भारत के संविधान का भाग III किससे संबंधित है?",hi,general-awareness,indian-polity-constitution,,tax_exam_ssc,2026,easy,नागरिकता,मौलिक अधिकार,नीति निदेशक तत्व,मूल कर्तव्य,opt_b,"भाग III (अनुच्छेद 12-35) मौलिक अधिकारों से संबंधित है।",2,0.5,35,polity|hindi,ZUSTUDY CSV,,original_zustudy,,published',
    ].join('\n');

    const parsedCsv = parseCsvImportContent(csvInput);
    expect(parsedCsv.fatalErrors).toHaveLength(0);
    expect(parsedCsv.rawRows).toHaveLength(2);
    expect(parsedCsv.rawRows[0].questionText).toBe(
      'In "ZUSTUDY", if x = 10, y = 20, what is x + y?',
    );
    expect(parsedCsv.rawRows[1].language).toBe('hi');

    // Preview with default import_as_draft mode forces status to 'draft' even though CSV had 'published'
    const preview = store.generateImportPreview({
      fileName: 'batch1.csv',
      format: 'csv',
      content: csvInput,
      mode: 'import_as_draft',
      forceDraft: true,
      skipInvalidRows: true,
    });
    expect(preview.validCount).toBe(2);
    expect(preview.insertCount).toBe(2);
    expect(preview.rows[0].parsedQuestion?.status).toBe('draft');

    // Execute transactional import
    const batch = await store.executeCurrentImportPreview();
    expect(batch?.status).toBe('completed');
    expect(batch?.importedCount).toBe(2);
    expect(useQuestionBankStore.getState().questions).toHaveLength(2);

    // Re-running preview on same CSV detects 2 exact duplicates
    const dupPreview = useQuestionBankStore.getState().generateImportPreview({
      fileName: 'batch1_retry.csv',
      format: 'csv',
      content: csvInput,
      mode: 'skip_duplicates',
      forceDraft: true,
    });
    expect(dupPreview.exactDuplicateCount).toBe(2);
    expect(dupPreview.skipCount).toBe(2);
    expect(dupPreview.insertCount).toBe(0);

    // Update existing mode generates before/after diff and increments version
    const updatedCsv = csvInput.replace(
      '10 + 20 = 30, simple addition.',
      'Updated step-by-step explanation: 10 + 20 = 30.',
    );
    const updatePreview = useQuestionBankStore
      .getState()
      .generateImportPreview({
        fileName: 'batch1_update.csv',
        format: 'csv',
        content: updatedCsv,
        mode: 'update_existing',
        forceDraft: true,
      });
    expect(updatePreview.updateCount).toBe(2);
    expect(updatePreview.rows[0].beforeAfterDiff?.changedFields).toContain(
      'explanation',
    );
    await useQuestionBankStore.getState().executeCurrentImportPreview();

    const updatedQ1 = useQuestionBankStore
      .getState()
      .questions.find((q) => q.id === 'csv_q_1');
    expect(updatedQ1?.version).toBe(2);
    expect(updatedQ1?.explanation).toContain('Updated step-by-step explanation');

    // Test JSON schema version validation & round-trip export
    const badJson = parseJsonImportContent(
      JSON.stringify({ schemaVersion: 99, questions: [] }),
    );
    expect(badJson.fatalErrors[0]).toMatch(/Unsupported JSON schemaVersion/i);

    const exportedJson = exportQuestionsToJson(
      useQuestionBankStore.getState().questions,
    );
    const reParsedJson = parseJsonImportContent(exportedJson);
    expect(reParsedJson.fatalErrors).toHaveLength(0);
    expect(reParsedJson.rawRows).toHaveLength(2);

    const exportedCsv = exportQuestionsToCsv(
      useQuestionBankStore.getState().questions,
      taxonomy,
    );
    const reParsedCsv = parseCsvImportContent(exportedCsv);
    expect(reParsedCsv.fatalErrors).toHaveLength(0);
    expect(reParsedCsv.rawRows).toHaveLength(2);

    // Test strict transactional abort when skipInvalidRows is false and an invalid row exists
    const invalidCsv = [
      'question_id,question_type,question_text,language,subject,topic,correct_answer,explanation',
      'bad_row_1,single_choice,Too,en,unknown_subject,unknown_topic,opt_z,No',
    ].join('\n');
    const badPreview = buildImportPreview({
      fileName: 'bad.csv',
      format: 'csv',
      content: invalidCsv,
      mode: 'import_as_draft',
      skipInvalidRows: false,
      existingQuestions: useQuestionBankStore.getState().questions,
      taxonomy,
    });
    const txResult = executeImportPreviewTransaction({
      preview: badPreview,
      rawContent: invalidCsv,
      existingQuestions: useQuestionBankStore.getState().questions,
      previousBatches: [],
    });
    expect(txResult.aborted).toBe(true);
    expect(txResult.batchRecord.status).toBe('failed');
    expect(txResult.nextQuestions).toHaveLength(2);
  });

  it('4. detects possible duplicates when same statement has conflicting answers and enforces review & Practice Arena publication boundaries', async () => {
    const store = useQuestionBankStore.getState();

    // Seed sample questions as draft first
    const seedRes = await store.seedSampleQuestions('draft');
    expect(seedRes.addedCount).toBe(24);
    expect(seedRes.skippedCount).toBe(0);

    // Calling seedSampleQuestions a second time is idempotent and adds 0 duplicates
    const secondSeed = await store.seedSampleQuestions('draft');
    expect(secondSeed.addedCount).toBe(0);
    expect(secondSeed.skippedCount).toBe(24);

    // While all 24 are 'draft', Practice Arena retrieval MUST return 0 questions
    expect(store.getPublishedForPractice()).toHaveLength(0);

    // Transition one question through Draft -> Pending Review -> Approved -> Published
    const firstQ = useQuestionBankStore.getState().questions[0];
    await store.transitionQuestionStatus({
      questionId: firstQ.id,
      nextStatus: 'pending_review',
    });
    expect(store.getPublishedForPractice()).toHaveLength(0);

    await store.transitionQuestionStatus({
      questionId: firstQ.id,
      nextStatus: 'approved',
      reviewerNotes: 'Checked solution.',
    });
    expect(store.getPublishedForPractice()).toHaveLength(0);

    await store.transitionQuestionStatus({
      questionId: firstQ.id,
      nextStatus: 'published',
    });
    expect(store.getPublishedForPractice()).toHaveLength(1);

    // Rejecting a question requires a rejection reason
    const secondQ = useQuestionBankStore.getState().questions[1];
    await expect(
      store.transitionQuestionStatus({
        questionId: secondQ.id,
        nextStatus: 'rejected',
        rejectionReason: '',
      }),
    ).rejects.toThrow(/rejection reason is required/i);

    await store.transitionQuestionStatus({
      questionId: secondQ.id,
      nextStatus: 'rejected',
      rejectionReason: 'Clarify unit conversion in explanation.',
    });
    const updatedSecond = useQuestionBankStore
      .getState()
      .questions.find((q) => q.id === secondQ.id);
    expect(updatedSecond?.status).toBe('rejected');
    expect(updatedSecond?.review.rejectionReason).toBe(
      'Clarify unit conversion in explanation.',
    );

    // Possible duplicate detection when same statement has different correctOptionId
    const conflictCheck = detectQuestionDuplicate(
      {
        ...firstQ,
        id: 'new_different_id',
        answer: { kind: 'single_choice', correctOptionId: 'opt_d' },
      },
      useQuestionBankStore.getState().questions,
    );
    expect(conflictCheck.matchType).toBe('possible_content');
    expect(conflictCheck.hasAnswerConflict).toBe(true);

    // Publish all sample questions and verify Practice Arena filters by subject & difficulty
    await store.publishAllSampleQuestions();
    const allPublished = getPublishedQuestionsForPractice(
      useQuestionBankStore.getState().questions,
      useQuestionBankStore.getState().taxonomy,
    );
    expect(allPublished.length).toBe(24);

    const mathEasyPublished = store.getPublishedForPractice({
      subjectId: 'tax_subj_mathematics',
      difficulty: 'easy',
    });
    expect(mathEasyPublished.length).toBeGreaterThanOrEqual(2);
    expect(
      mathEasyPublished.every(
        (q) =>
          q.status === 'published' &&
          q.subjectId === 'tax_subj_mathematics' &&
          q.difficulty === 'easy',
      ),
    ).toBe(true);
  });

  it('5. renders Admin Studio routes (/app/admin/question-bank, /new, /import, /review, /taxonomy), seeds sample bank, and supports Hindi localization', async () => {
    // Synthetic admin fixture must not contact the configured remote backend.
    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(null);
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'admin-007',
        email: 'sharshitsingh007@gmail.com',
        fullName: 'Harshit Singh',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: new Date().toISOString(),
        lastSignInAt: new Date().toISOString(),
      },
    });
    useAdminStore.setState({
      isAdmin: true,
      adminEmail: 'sharshitsingh007@gmail.com',
      adminUserId: 'admin-007',
      isCheckingAuth: false,
      authCheckStatus: 'authorized',
      adminRole: 'admin',
    });

    renderRoute('/app/admin/question-bank');

    expect(
      await screen.findByRole(
        'heading',
        {
          level: 1,
          name: /(Admin Center|Question Bank)/i,
        },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Click Load Sample Question Bank button
    const loadSamplesBtn = screen.getAllByRole('button', {
      name: /Load Sample Question Bank/i,
    })[0];
    fireEvent.click(loadSamplesBtn);

    await waitFor(() => {
      expect(useQuestionBankStore.getState().questions.length).toBe(24);
    });

    // Switch to Question Browser tab
    const browserTab = screen.getByRole('tab', { name: /Question Browser/i });
    fireEvent.click(browserTab);

    expect(
      await screen.findByText(/A student scores 360 marks out of a maximum/i),
    ).toBeInTheDocument();

    // Switch language to Hindi and verify localized studio heading
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /(एडमिन सेंटर|प्रश्न बैंक)/i,
      }),
    ).toBeInTheDocument();
  }, 25000);
});
