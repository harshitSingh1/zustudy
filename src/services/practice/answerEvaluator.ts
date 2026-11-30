import type {
  QuestionEvaluationResult,
  QuestionPaletteState,
  QuizAttemptItemState,
  QuizQuestionSnapshot,
  StudentQuestionResponseValue,
} from '@/types/domain';

function roundToTwoDecimals(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Checks whether a student response represents a non-empty attempted answer.
 */
export function isQuestionResponseAttempted(
  response: StudentQuestionResponseValue | null | undefined,
): boolean {
  if (!response) return false;
  switch (response.kind) {
    case 'single_choice':
      return Boolean(
        response.selectedOptionId && response.selectedOptionId.trim().length > 0,
      );
    case 'multiple_select':
      return Array.isArray(response.selectedOptionIds) && response.selectedOptionIds.length > 0;
    case 'true_false':
      return typeof response.selectedBoolean === 'boolean';
    case 'numerical':
      return (
        typeof response.numericValue === 'number' &&
        Number.isFinite(response.numericValue) &&
        response.rawInput.trim().length > 0
      );
    case 'fill_blank':
      return response.textValue.trim().length > 0;
    case 'short_answer':
      return response.textValue.trim().length > 0;
    default:
      return false;
  }
}

/**
 * Computes the accessible palette state for a question item in the Quiz Navigator.
 */
export function getQuestionPaletteState(
  itemState: QuizAttemptItemState | undefined,
): QuestionPaletteState {
  if (!itemState || !itemState.visited) {
    return 'not_visited';
  }
  const answered = isQuestionResponseAttempted(itemState.response);
  if (answered && itemState.markedForReview) {
    return 'answered_marked_for_review';
  }
  if (itemState.markedForReview) {
    return 'marked_for_review';
  }
  if (answered) {
    return 'answered';
  }
  return 'visited_unanswered';
}

/**
 * Formats the student's response into a human-readable string for review.
 */
export function formatStudentResponseText(
  snapshot: QuizQuestionSnapshot,
  response: StudentQuestionResponseValue | null | undefined,
  language?: string,
): string {
  const isHi = language === 'hi';
  if (!response || !isQuestionResponseAttempted(response)) {
    return isHi ? 'अनुत्तरित' : 'Unanswered';
  }

  switch (response.kind) {
    case 'single_choice': {
      const opt = snapshot.options.find((o) => o.id === response.selectedOptionId);
      if (opt) {
        return isHi && opt.textHi ? opt.textHi : opt.text;
      }
      return response.selectedOptionId ?? (isHi ? 'अनुत्तरित' : 'Unanswered');
    }
    case 'multiple_select': {
      const selected = snapshot.options
        .filter((o) => response.selectedOptionIds.includes(o.id))
        .map((o) => (isHi && o.textHi ? o.textHi : o.text));
      return selected.length > 0
        ? selected.join(', ')
        : response.selectedOptionIds.join(', ');
    }
    case 'true_false':
      return response.selectedBoolean === true
        ? isHi
          ? 'सही (True)'
          : 'True'
        : isHi
          ? 'गलत (False)'
          : 'False';
    case 'numerical': {
      const unitSuffix =
        snapshot.answerSnapshot.kind === 'numerical' && snapshot.answerSnapshot.unit
          ? ` ${snapshot.answerSnapshot.unit}`
          : '';
      return `${response.numericValue}${unitSuffix}`;
    }
    case 'fill_blank':
    case 'short_answer':
      return response.textValue.trim();
    default:
      return isHi ? 'अनुत्तरित' : 'Unanswered';
  }
}

/**
 * Formats the authoritative correct answer from a question snapshot for review.
 */
export function formatCorrectAnswerText(
  snapshot: QuizQuestionSnapshot,
  language?: string,
): string {
  const isHi = language === 'hi';
  const ans = snapshot.answerSnapshot;
  switch (ans.kind) {
    case 'single_choice': {
      const opt = snapshot.options.find((o) => o.id === ans.correctOptionId);
      if (opt) {
        return isHi && opt.textHi ? opt.textHi : opt.text;
      }
      if (ans.correctOptionId === '__server_only__') return isHi ? 'उत्तर अभी उपलब्ध नहीं है' : 'Answer temporarily unavailable';
      return ans.correctOptionId;
    }
    case 'multiple_select': {
      const opts = snapshot.options
        .filter((o) => ans.correctOptionIds.includes(o.id))
        .map((o) => (isHi && o.textHi ? o.textHi : o.text));
      return opts.length > 0 ? opts.join(', ') : ans.correctOptionIds.join(', ');
    }
    case 'true_false':
      return ans.correctBoolean
        ? isHi
          ? 'सही (True)'
          : 'True'
        : isHi
          ? 'गलत (False)'
          : 'False';
    case 'numerical': {
      const toleranceText =
        ans.tolerance && ans.tolerance > 0 ? ` (±${ans.tolerance})` : '';
      const unitText = ans.unit ? ` ${ans.unit}` : '';
      return `${ans.value}${toleranceText}${unitText}`;
    }
    case 'fill_blank':
      return ans.acceptedAnswers.join(' / ');
    case 'short_answer':
      return ans.expectedAnswerGuide;
    default:
      return '';
  }
}

/**
 * Deterministic answer evaluation across all 6 ZUSTUDY question types.
 */
export function evaluateQuestionResponse(
  snapshot: QuizQuestionSnapshot,
  response: StudentQuestionResponseValue | null | undefined,
): QuestionEvaluationResult {
  const maxMarks = Math.max(0, snapshot.marks);
  const negativeMarks = Math.max(0, snapshot.negativeMarks);

  if (!response || !isQuestionResponseAttempted(response)) {
    return {
      questionId: snapshot.questionId,
      status: 'unanswered',
      isAttempted: false,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: 0,
      netMarks: 0,
    };
  }

  const expected = snapshot.answerSnapshot;

  // 1. Single Choice
  if (expected.kind === 'single_choice' && response.kind === 'single_choice') {
    const isCorrect = response.selectedOptionId === expected.correctOptionId;
    if (isCorrect) {
      return {
        questionId: snapshot.questionId,
        status: 'correct',
        isAttempted: true,
        isCorrect: true,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: maxMarks,
        negativeMarksDeducted: 0,
        netMarks: roundToTwoDecimals(maxMarks),
      };
    }
    return {
      questionId: snapshot.questionId,
      status: 'incorrect',
      isAttempted: true,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: negativeMarks,
      netMarks: roundToTwoDecimals(-negativeMarks),
    };
  }

  // 2. Multiple Select (Exact-match scoring by default; partial selections never get full marks)
  if (expected.kind === 'multiple_select' && response.kind === 'multiple_select') {
    const expectedSet = new Set(expected.correctOptionIds);
    const selectedUnique = Array.from(new Set(response.selectedOptionIds));
    const isExactMatch =
      selectedUnique.length === expectedSet.size &&
      selectedUnique.every((id) => expectedSet.has(id));

    if (isExactMatch) {
      return {
        questionId: snapshot.questionId,
        status: 'correct',
        isAttempted: true,
        isCorrect: true,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: maxMarks,
        negativeMarksDeducted: 0,
        netMarks: roundToTwoDecimals(maxMarks),
      };
    }

    return {
      questionId: snapshot.questionId,
      status: 'incorrect',
      isAttempted: true,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: negativeMarks,
      netMarks: roundToTwoDecimals(-negativeMarks),
      feedbackMessage:
        selectedUnique.every((id) => expectedSet.has(id)) &&
        selectedUnique.length < expectedSet.size
          ? 'Partial selection: all correct options must be selected for full marks.'
          : undefined,
    };
  }

  // 3. True / False
  if (expected.kind === 'true_false' && response.kind === 'true_false') {
    const isCorrect = response.selectedBoolean === expected.correctBoolean;
    if (isCorrect) {
      return {
        questionId: snapshot.questionId,
        status: 'correct',
        isAttempted: true,
        isCorrect: true,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: maxMarks,
        negativeMarksDeducted: 0,
        netMarks: roundToTwoDecimals(maxMarks),
      };
    }
    return {
      questionId: snapshot.questionId,
      status: 'incorrect',
      isAttempted: true,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: negativeMarks,
      netMarks: roundToTwoDecimals(-negativeMarks),
    };
  }

  // 4. Numerical (with configured tolerance)
  if (expected.kind === 'numerical' && response.kind === 'numerical') {
    const submitted = response.numericValue;
    if (typeof submitted !== 'number' || !Number.isFinite(submitted)) {
      return {
        questionId: snapshot.questionId,
        status: 'unanswered',
        isAttempted: false,
        isCorrect: false,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: 0,
        negativeMarksDeducted: 0,
        netMarks: 0,
      };
    }

    const tolerance = Math.max(0, expected.tolerance ?? 0);
    const diff = Math.abs(submitted - expected.value);
    const isCorrect = diff <= tolerance + 1e-9;

    if (isCorrect) {
      return {
        questionId: snapshot.questionId,
        status: 'correct',
        isAttempted: true,
        isCorrect: true,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: maxMarks,
        negativeMarksDeducted: 0,
        netMarks: roundToTwoDecimals(maxMarks),
      };
    }

    return {
      questionId: snapshot.questionId,
      status: 'incorrect',
      isAttempted: true,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: negativeMarks,
      netMarks: roundToTwoDecimals(-negativeMarks),
    };
  }

  // 5. Fill in the Blank (respecting caseSensitivity & safe whitespace trimming)
  if (expected.kind === 'fill_blank' && response.kind === 'fill_blank') {
    const caseSensitive = Boolean(expected.caseSensitive);
    const normalizeFill = (str: string) => {
      const collapsed = str.trim().replace(/\s+/g, ' ');
      return caseSensitive ? collapsed : collapsed.toLowerCase();
    };

    const normalizedStudent = normalizeFill(response.textValue);
    const isCorrect = expected.acceptedAnswers.some(
      (accepted) => normalizeFill(accepted) === normalizedStudent,
    );

    if (isCorrect) {
      return {
        questionId: snapshot.questionId,
        status: 'correct',
        isAttempted: true,
        isCorrect: true,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: maxMarks,
        negativeMarksDeducted: 0,
        netMarks: roundToTwoDecimals(maxMarks),
      };
    }

    return {
      questionId: snapshot.questionId,
      status: 'incorrect',
      isAttempted: true,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: negativeMarks,
      netMarks: roundToTwoDecimals(-negativeMarks),
    };
  }

  // 6. Short Answer (Manual review required by default; never fabricates automatic score)
  if (expected.kind === 'short_answer' && response.kind === 'short_answer') {
    if (expected.requiresManualReview !== false) {
      return {
        questionId: snapshot.questionId,
        status: 'pending_manual_review',
        isAttempted: true,
        isCorrect: false,
        requiresManualReview: true,
        maxMarks,
        negativeMarks: 0,
        marksAwarded: 0,
        negativeMarksDeducted: 0,
        netMarks: 0,
        feedbackMessage:
          'Response saved for manual review against the answer rubric.',
      };
    }

    // Only when a short_answer explicitly sets requiresManualReview: false AND defines keyPoints
    const keyPoints = expected.keyPoints ?? [];
    if (keyPoints.length === 0) {
      return {
        questionId: snapshot.questionId,
        status: 'pending_manual_review',
        isAttempted: true,
        isCorrect: false,
        requiresManualReview: true,
        maxMarks,
        negativeMarks: 0,
        marksAwarded: 0,
        negativeMarksDeducted: 0,
        netMarks: 0,
      };
    }

    const lowerText = response.textValue.trim().toLowerCase();
    const matchesAllKeyPoints = keyPoints.every((kp) =>
      lowerText.includes(kp.trim().toLowerCase()),
    );
    if (matchesAllKeyPoints) {
      return {
        questionId: snapshot.questionId,
        status: 'correct',
        isAttempted: true,
        isCorrect: true,
        requiresManualReview: false,
        maxMarks,
        negativeMarks,
        marksAwarded: maxMarks,
        negativeMarksDeducted: 0,
        netMarks: roundToTwoDecimals(maxMarks),
      };
    }
    return {
      questionId: snapshot.questionId,
      status: 'incorrect',
      isAttempted: true,
      isCorrect: false,
      requiresManualReview: false,
      maxMarks,
      negativeMarks,
      marksAwarded: 0,
      negativeMarksDeducted: negativeMarks,
      netMarks: roundToTwoDecimals(-negativeMarks),
    };
  }

  // Mismatched response kind fallback
  return {
    questionId: snapshot.questionId,
    status: 'unanswered',
    isAttempted: false,
    isCorrect: false,
    requiresManualReview: false,
    maxMarks,
    negativeMarks,
    marksAwarded: 0,
    negativeMarksDeducted: 0,
    netMarks: 0,
  };
}
