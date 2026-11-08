import { questionRecordSchema } from '@/lib/validation/question';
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

    const topic = taxonomy.topics.find((t) => t.id === question.topicId);
    if (!topic) {
      missingTaxonomy.push(`Topic ID "${question.topicId}" not found.`);
      errors.push(`Referenced topic "${question.topicId}" does not exist.`);
    } else {
      if (topic.subjectId !== question.subjectId) {
        errors.push(
          `Topic "${topic.name}" belongs to a different subject than "${question.subjectId}".`,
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
      } else if (subtopic.parentTopicId !== question.topicId) {
        errors.push(
          `Subtopic "${subtopic.name}" does not belong to parent topic "${question.topicId}".`,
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

  const uniqueErrors = Array.from(new Set(errors));
  const uniqueWarnings = Array.from(new Set(warnings));
  const isValid = uniqueErrors.length === 0;
  const canPublish = isValid && missingTaxonomy.length === 0;

  return {
    isValid,
    canPublish,
    errors: uniqueErrors,
    warnings: uniqueWarnings,
    missingTaxonomy,
  };
}
