/**
 * Module 13: Localization Renderer
 * Ensures English and Hindi renderings represent identical mathematical questions.
 */

import type { Language } from '@/types/common';
import type { GeneratedMathQuestion } from '@/types/iqArena';

export function renderQuestionForLanguage(
  question: Pick<GeneratedMathQuestion, 'renderingEn' | 'renderingHi'>,
  language: Language,
): string {
  if (language === 'hi') {
    return question.renderingHi;
  }
  return question.renderingEn;
}

export function renderExplanationForLanguage(
  question: Pick<GeneratedMathQuestion, 'explanationEn' | 'explanationHi'>,
  language: Language,
): string {
  if (language === 'hi') {
    return question.explanationHi;
  }
  return question.explanationEn;
}
