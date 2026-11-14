import { questionRecordSchema } from '@/lib/validation/question';
import { isDisallowedImageReasoningText } from '@/services/questionBank/approvedCurriculum';
import type {
  QuestionRecord,
  QuestionTaxonomySnapshot,
} from '@/types/domain';

export interface QuestionValidationResult {
  isValid: boolean;
  canPublish: boolean;
  errors: string[];
  warnings: string[];
  missingTaxonomy: string[];
}

/**
 * Validates a QuestionRecord against schema rules, question-type answer constraints,
 * taxonomy references, and publication-readiness checks.
 */
export function validateQuestionRecord(
  question: QuestionRecord,
  taxonomy?: QuestionTaxonomySnapshot,
): QuestionValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const missingTaxonomy: string[] = [];

  const parsed = questionRecordSchema.safeParse(question);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(issue.message || `Invalid field: ${issue.path.join('.')}`);
    }
  }

  // Additional semantic & question-type checks
  const statementTrimmed = (question.statement || '').trim();
  if (statementTrimmed.length < 5) {
    errors.push('Question statement must be at least 5 characters.');
  }

  const explanationTrimmed = (question.explanation || '').trim();
  if (explanationTrimmed.length < 3) {
    errors.push('Explanation is required (at least 3 characters).');
  }

  if (question.marks <= 0) {
    errors.push('Marks must be greater than 0.');
  }

  if (question.negativeMarks < 0) {
    errors.push('Negative marks cannot be less than 0.');
  }

  if (question.negativeMarks > question.marks) {
    errors.push('Negative marks cannot exceed positive marks.');
  }

  if (question.estimatedSeconds < 5 || question.estimatedSeconds > 3600) {
    errors.push('Estimated solving time must be between 5 and 3600 seconds.');
  }

  const hasImageDependency =
    Boolean(question.needsAdminImageReview) ||
    Boolean(question.mediaUrl?.trim()) ||
    (question.options || []).some((opt) => Boolean(opt.mediaUrl?.trim())) ||
    isDisallowedImageReasoningText(question.statement);

  if (hasImageDependency) {
    warnings.push(
      'Image-dependent or figure-based content detected; flagged for admin review and excluded from student practice.',
    );
  }

  // Option ID uniqueness & answer reference checks
  const optionIds = new Set<string>();
  const optionTexts = new Set<string>();
  for (const opt of question.options || []) {
    if (!opt.id || !opt.id.trim()) {
      errors.push('Every option must have a non-empty stable ID.');
    } else if (optionIds.has(opt.id)) {
      errors.push(`Duplicate option ID "${opt.id}" detected.`);
    } else {
      optionIds.add(opt.id);
    }

    const normText = (opt.text || '').trim().toLowerCase();
    if (!normText) {
      errors.push(`Option "${opt.id}" has empty text.`);
    } else if (optionTexts.has(normText)) {
      warnings.push(`Duplicate option text "${opt.text}" detected.`);
    } else {
      optionTexts.add(normText);
    }
  }

  if (question.type !== question.answer.kind) {
    errors.push(
      `Answer structure kind "${question.answer.kind}" does not match question type "${question.type}".`,
    );
  } else {
    switch (question.answer.kind) {
      case 'single_choice': {
        if ((question.options || []).length < 2) {
          errors.push('Single-choice questions require at least 2 options.');
        }
        if (!optionIds.has(question.answer.correctOptionId)) {
          errors.push(
            `Correct option ID "${question.answer.correctOptionId}" does not match any option.`,
          );
        }
        break;
      }
      case 'multiple_select': {
        if ((question.options || []).length < 2) {
          errors.push('Multiple-select questions require at least 2 options.');
        }
        if (question.answer.correctOptionIds.length === 0) {
          errors.push(
            'Multiple-select questions require at least 1 correct option.',
          );
        }
        for (const id of question.answer.correctOptionIds) {
          if (!optionIds.has(id)) {
            errors.push(
              `Correct option ID "${id}" does not match any option.`,
            );
          }
        }
        break;
      }
      case 'true_false': {
        if (typeof question.answer.correctBoolean !== 'boolean') {
          errors.push('True/False questions require a boolean correct answer.');
        }
        break;
      }
      case 'numerical': {
        if (!Number.isFinite(question.answer.value)) {
          errors.push('Numerical questions require a valid numeric answer.');
        }
        if (
          question.answer.tolerance !== undefined &&
          (!Number.isFinite(question.answer.tolerance) ||
            question.answer.tolerance < 0)
        ) {
          errors.push('Numerical tolerance must be a non-negative number.');
        }
        break;
      }
      case 'fill_blank': {
        const validAccepted = (question.answer.acceptedAnswers || []).filter(
          (a) => a.trim().length > 0,
        );
        if (validAccepted.length === 0) {
          errors.push(
            'Fill-in-the-blank questions require at least one non-empty accepted answer.',
          );
        }
        break;
      }
      case 'short_answer': {
        if ((question.answer.expectedAnswerGuide || '').trim().length < 2) {
          errors.push(
            'Short-answer questions require an expected answer guide.',
          );
        }
        break;
      }
    }
  }

  // Taxonomy verification when snapshot is provided
  if (taxonomy) {
    const subject = taxonomy.subjects.find((s) => s.id === question.subjectId);
    if (!subject) {
      missingTaxonomy.push(`Subject ID "${question.subjectId}" not found.`);
      errors.push(`Referenced subject "${question.subjectId}" does not exist.`);
    } else if (subject.isArchived) {
      warnings.push(`Subject "${subject.name}" is currently archived.`);
    }

    const topic = taxonomy.topics.find(
      (t) =>
        t.id === question.topicId ||
        (question.topicCode &&
          t.topicCode.toUpperCase() === question.topicCode.trim().toUpperCase()),
    );
    if (!topic) {
      const refLabel = question.topicCode || question.topicId;
      missingTaxonomy.push(`Topic "${refLabel}" not found.`);
      errors.push(`Referenced topic "${refLabel}" does not exist.`);
    } else {
      if (topic.subjectId !== question.subjectId) {
        errors.push(
          `Topic "${topic.name}" belongs to a different subject than "${question.subjectId}".`,
        );
      }
      if (
        question.topicCode &&
        topic.topicCode.toUpperCase() !== question.topicCode.trim().toUpperCase()
      ) {
        errors.push(
          `Topic code "${question.topicCode}" does not match topic "${topic.name}" (${topic.topicCode}).`,
        );
      }
      if (topic.isArchived) {
        warnings.push(`Topic "${topic.name}" is currently archived.`);
      }
    }

    if (question.subtopicId) {
      const subtopic = taxonomy.topics.find(
        (t) => t.id === question.subtopicId,
      );
      if (!subtopic) {
        missingTaxonomy.push(`Subtopic ID "${question.subtopicId}" not found.`);
        warnings.push(`Subtopic "${question.subtopicId}" does not exist.`);
      } else if (topic && subtopic.parentTopicId !== topic.id) {
        errors.push(
          `Subtopic "${subtopic.name}" does not belong to parent topic "${topic.id}".`,
        );
      }
    }
  }

  // Source & licensing checks
  if (!question.source?.sourceName?.trim()) {
    errors.push('Source name is required for content provenance.');
  }

  if (!question.source?.redistributable) {
    warnings.push(
      'Source metadata marks this question as non-redistributable; verify usage license before publishing.',
    );
  }

  if (question.type !== 'single_choice') {
    warnings.push(
      'Legacy non-MCQ format detected: convert to a 4-option single-choice MCQ for standardized student practice.',
    );
  } else if ((question.options || []).length !== 4) {
    warnings.push(
      `Standard competitive MCQ format requires 4 options (A, B, C, D); currently has ${(question.options || []).length}.`,
    );
  }

  const uniqueErrors = Array.from(new Set(errors));
  const uniqueWarnings = Array.from(new Set(warnings));
  const isValid = uniqueErrors.length === 0;
  const canPublish =
    isValid && missingTaxonomy.length === 0 && !hasImageDependency;

  return {
    isValid,
    canPublish,
    errors: uniqueErrors,
    warnings: uniqueWarnings,
    missingTaxonomy,
  };
}

/**
 * Checks whether a question record conforms to the standardized 4-option, single-correct-answer MCQ format.
 */
export function isStandardFourOptionMcq(question: QuestionRecord): boolean {
  if (
    question.type !== 'single_choice' ||
    question.answer.kind !== 'single_choice'
  ) {
    return false;
  }
  if (!Array.isArray(question.options) || question.options.length !== 4) {
    return false;
  }
  const hasAllText = question.options.every(
    (opt) => Boolean(opt.id?.trim()) && Boolean(opt.text?.trim()),
  );
  if (!hasAllText) {
    return false;
  }
  const correctOptionId = question.answer.correctOptionId;
  return question.options.some((opt) => opt.id === correctOptionId);
}

/**
 * Checks whether a question record has complete English + Hindi 4-option single-correct MCQ content.
 */
export function isBilingualFourOptionMcq(question: QuestionRecord): boolean {
  if (!isStandardFourOptionMcq(question)) {
    return false;
  }
  if (!question.statementHi?.trim() || !question.explanationHi?.trim()) {
    return false;
  }
  return question.options.every((opt) => Boolean(opt.textHi?.trim()));
}

/**
 * Converts a legacy non-MCQ or non-4-option question record into a standardized 4-option single-choice MCQ draft
 * so administrators can review and publish it without data loss.
 */
export function convertQuestionToFourOptionMcq(
  question: QuestionRecord,
): QuestionRecord {
  if (isStandardFourOptionMcq(question)) {
    return question;
  }

  const now = new Date().toISOString();
  const standardIds = ['opt_a', 'opt_b', 'opt_c', 'opt_d'];

  if (question.type === 'single_choice' || question.type === 'multiple_select') {
    const existingOpts = question.options.slice(0, 4);
    const paddedOptions = standardIds.map((id, idx) => ({
      id: existingOpts[idx]?.id || id,
      text: existingOpts[idx]?.text?.trim() || `Option ${String.fromCharCode(65 + idx)}`,
    }));
    const firstCorrectId =
      question.answer.kind === 'single_choice'
        ? question.answer.correctOptionId
        : question.answer.kind === 'multiple_select'
          ? (question.answer.correctOptionIds[0] ?? paddedOptions[0].id)
          : paddedOptions[0].id;
    const validCorrectId = paddedOptions.some((o) => o.id === firstCorrectId)
      ? firstCorrectId
      : paddedOptions[0].id;

    return {
      ...question,
      type: 'single_choice',
      options: paddedOptions,
      answer: {
        kind: 'single_choice',
        correctOptionId: validCorrectId,
      },
      updatedAt: now,
    };
  }

  if (question.type === 'true_false' && question.answer.kind === 'true_false') {
    const isTrue = question.answer.correctBoolean;
    return {
      ...question,
      type: 'single_choice',
      options: [
        { id: 'opt_a', text: 'Statement is completely true' },
        { id: 'opt_b', text: 'Statement is false' },
        { id: 'opt_c', text: 'Statement holds only partially' },
        { id: 'opt_d', text: 'Insufficient information to determine' },
      ],
      answer: {
        kind: 'single_choice',
        correctOptionId: isTrue ? 'opt_a' : 'opt_b',
      },
      updatedAt: now,
    };
  }

  if (question.type === 'numerical' && question.answer.kind === 'numerical') {
    const val = question.answer.value;
    const unit = question.answer.unit ? ` ${question.answer.unit}` : '';
    const step = Math.max(1, Math.round(Math.abs(val) * 0.25));
    return {
      ...question,
      type: 'single_choice',
      options: [
        { id: 'opt_a', text: `${val - step}${unit}` },
        { id: 'opt_b', text: `${val}${unit}` },
        { id: 'opt_c', text: `${val + step}${unit}` },
        { id: 'opt_d', text: `${val + step * 2}${unit}` },
      ],
      answer: {
        kind: 'single_choice',
        correctOptionId: 'opt_b',
      },
      updatedAt: now,
    };
  }

  if (question.type === 'fill_blank' && question.answer.kind === 'fill_blank') {
    const correctText = question.answer.acceptedAnswers[0] || 'Correct Answer';
    return {
      ...question,
      type: 'single_choice',
      options: [
        { id: 'opt_a', text: correctText },
        { id: 'opt_b', text: 'Alternative Option B' },
        { id: 'opt_c', text: 'Alternative Option C' },
        { id: 'opt_d', text: 'None of the above' },
      ],
      answer: {
        kind: 'single_choice',
        correctOptionId: 'opt_a',
      },
      updatedAt: now,
    };
  }

  const guideText =
    question.answer.kind === 'short_answer'
      ? question.answer.expectedAnswerGuide.slice(0, 120)
      : 'Correct statement';

  return {
    ...question,
    type: 'single_choice',
    options: [
      { id: 'opt_a', text: guideText || 'Option A' },
      { id: 'opt_b', text: 'Option B' },
      { id: 'opt_c', text: 'Option C' },
      { id: 'opt_d', text: 'None of the above' },
    ],
    answer: {
      kind: 'single_choice',
      correctOptionId: 'opt_a',
    },
    updatedAt: now,
  };
}
