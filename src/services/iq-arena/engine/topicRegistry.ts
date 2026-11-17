/**
 * Module 1: Topic Registry
 * Preserves all 27 internal procedural generators across 6 groups,
 * while exposing the 10 clean student-facing main topics (all selected by default).
 */

import type {
  SpeedMathAnswerFormat,
  SpeedMathMainTopicDefinition,
  SpeedMathMainTopicId,
  SpeedMathTopicDefinition,
  SpeedMathTopicGroupKey,
  SpeedMathTopicId,
} from '@/types/iqArena';
import type { Language } from '@/types/common';

export interface SpeedMathTopicGroupMeta {
  key: SpeedMathTopicGroupKey;
  labelEn: string;
  labelHi: string;
  labelHinglish: string;
}

/**
 * The 10 student-facing main topics and their internal procedural subtopic mappings.
 */
export const SPEED_MATH_MAIN_TOPICS: readonly SpeedMathMainTopicDefinition[] = [
  {
    id: 'addition',
    labelEn: 'Addition',
    labelHi: 'जोड़',
    labelHinglish: 'Addition',
    symbol: '+',
    internalTopics: ['addition', 'rapid_simplification'],
  },
  {
    id: 'subtraction',
    labelEn: 'Subtraction',
    labelHi: 'घटाव',
    labelHinglish: 'Subtraction',
    symbol: '−',
    internalTopics: ['subtraction'],
  },
  {
    id: 'multiplication',
    labelEn: 'Multiplication',
    labelHi: 'गुणा',
    labelHinglish: 'Multiplication',
    symbol: '×',
    internalTopics: [
      'multiplication',
      'multiply_by_5',
      'multiply_by_9',
      'multiply_by_11',
      'multiply_by_25',
      'multiply_by_50',
      'near_base_multiplication',
    ],
  },
  {
    id: 'division',
    labelEn: 'Division',
    labelHi: 'भाग',
    labelHinglish: 'Division',
    symbol: '÷',
    internalTopics: ['division'],
  },
  {
    id: 'bodmas',
    labelEn: 'BODMAS',
    labelHi: 'BODMAS',
    labelHinglish: 'BODMAS',
    symbol: '( )',
    internalTopics: ['bodmas', 'mixed_calculations', 'multi_step_calculations'],
  },
  {
    id: 'squares_cubes',
    labelEn: 'Squares & Cubes',
    labelHi: 'वर्ग और घन',
    labelHinglish: 'Squares & Cubes',
    symbol: 'x²',
    internalTopics: ['squares', 'cubes', 'number_patterns'],
  },
  {
    id: 'multiplication_tables',
    labelEn: 'Multiplication Tables',
    labelHi: 'पहाड़े',
    labelHinglish: 'Multiplication Tables',
    symbol: 'T×',
    internalTopics: ['multiplication_tables'],
  },
  {
    id: 'roots_exponents',
    labelEn: 'Roots & Exponents',
    labelHi: 'मूल और घातांक',
    labelHinglish: 'Roots & Exponents',
    symbol: '√x',
    internalTopics: [
      'square_roots',
      'cube_roots',
      'exponents',
      'exact_integer_roots',
    ],
  },
  {
    id: 'fractions',
    labelEn: 'Fractions',
    labelHi: 'भिन्न',
    labelHinglish: 'Fractions',
    symbol: 'a/b',
    internalTopics: ['simple_fractions', 'percentage_to_fraction'],
  },
  {
    id: 'percentages',
    labelEn: 'Percentages',
    labelHi: 'प्रतिशत',
    labelHinglish: 'Percentages',
    symbol: '%',
    internalTopics: [
      'percentage_of_number',
      'percentage_splits',
      'fraction_to_percentage',
    ],
  },
] as const;

export const ALL_MAIN_SPEED_MATH_TOPIC_IDS: SpeedMathMainTopicId[] =
  SPEED_MATH_MAIN_TOPICS.map((t) => t.id);

export function getLocalizedMainTopicLabel(
  topic: SpeedMathMainTopicDefinition,
  language: Language,
): string {
  if (language === 'hi') return topic.labelHi;
  if (language === 'hinglish') return topic.labelHinglish;
  return topic.labelEn;
}

export function resolveInternalTopicsFromMainTopics(
  mainTopicIds: readonly SpeedMathMainTopicId[],
): SpeedMathTopicId[] {
  const activeSet = new Set(mainTopicIds);
  const internal: SpeedMathTopicId[] = [];
  for (const mainTopic of SPEED_MATH_MAIN_TOPICS) {
    if (activeSet.has(mainTopic.id)) {
      internal.push(...mainTopic.internalTopics);
    }
  }
  return internal;
}

export function getMainTopicForInternalTopic(
  internalId: SpeedMathTopicId,
): SpeedMathMainTopicDefinition {
  for (const mainTopic of SPEED_MATH_MAIN_TOPICS) {
    if (mainTopic.internalTopics.includes(internalId)) {
      return mainTopic;
    }
  }
  return SPEED_MATH_MAIN_TOPICS[0];
}

export const SPEED_MATH_TOPIC_GROUPS: readonly SpeedMathTopicGroupMeta[] = [
  {
    key: 'basic_operations',
    labelEn: 'Basic Operations',
    labelHi: 'मूल संक्रियाएँ',
    labelHinglish: 'Basic Operations',
  },
  {
    key: 'order_of_operations',
    labelEn: 'Order of Operations',
    labelHi: 'संक्रियाओं का क्रम (BODMAS)',
    labelHinglish: 'Order of Operations (BODMAS)',
  },
  {
    key: 'fractions_percentages',
    labelEn: 'Fractions & Percentages',
    labelHi: 'भिन्न और प्रतिशत',
    labelHinglish: 'Fractions aur Percentages',
  },
  {
    key: 'powers_roots',
    labelEn: 'Powers & Roots',
    labelHi: 'घात और मूल',
    labelHinglish: 'Powers aur Roots',
  },
  {
    key: 'multiplication_shortcuts',
    labelEn: 'Multiplication Shortcuts',
    labelHi: 'गुणा के शॉर्टकट',
    labelHinglish: 'Multiplication Shortcuts',
  },
  {
    key: 'advanced_mental',
    labelEn: 'Advanced Mental Arithmetic',
    labelHi: 'उन्नत मानसिक गणित',
    labelHinglish: 'Advanced Mental Maths',
  },
] as const;

export const SPEED_MATH_TOPICS: readonly SpeedMathTopicDefinition[] = [
  // Group 1: Basic Operations
  {
    id: 'addition',
    groupKey: 'basic_operations',
    labelEn: 'Addition',
    labelHi: 'जोड़ (Addition)',
    labelHinglish: 'Addition (Jod)',
    shortTag: '+',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'subtraction',
    groupKey: 'basic_operations',
    labelEn: 'Subtraction',
    labelHi: 'घटाव (Subtraction)',
    labelHinglish: 'Subtraction (Ghatav)',
    shortTag: '−',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'multiplication',
    groupKey: 'basic_operations',
    labelEn: 'Multiplication',
    labelHi: 'गुणा (Multiplication)',
    labelHinglish: 'Multiplication (Guna)',
    shortTag: '×',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'division',
    groupKey: 'basic_operations',
    labelEn: 'Division',
    labelHi: 'भाग (Division)',
    labelHinglish: 'Division (Bhaag)',
    shortTag: '÷',
    minStage: 1,
    maxStage: 6,
  },

  // Group 2: Order of Operations
  {
    id: 'bodmas',
    groupKey: 'order_of_operations',
    labelEn: 'BODMAS',
    labelHi: 'बोडमास (BODMAS)',
    labelHinglish: 'BODMAS Rules',
    shortTag: '( )',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'mixed_calculations',
    groupKey: 'order_of_operations',
    labelEn: 'Mixed Calculations',
    labelHi: 'मिश्रित गणनाएँ',
    labelHinglish: 'Mixed Calculations',
    shortTag: '±×',
    minStage: 1,
    maxStage: 6,
  },

  // Group 3: Fractions and Percentages
  {
    id: 'simple_fractions',
    groupKey: 'fractions_percentages',
    labelEn: 'Simple Fractions',
    labelHi: 'सरल भिन्न',
    labelHinglish: 'Simple Fractions',
    shortTag: 'a/b',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'fraction_to_percentage',
    groupKey: 'fractions_percentages',
    labelEn: 'Fraction-to-Percentage',
    labelHi: 'भिन्न से प्रतिशत',
    labelHinglish: 'Fraction to Percentage',
    shortTag: 'a/b→%',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'percentage_of_number',
    groupKey: 'fractions_percentages',
    labelEn: 'Percentage of a Number',
    labelHi: 'संख्या का प्रतिशत',
    labelHinglish: 'Percentage of a Number',
    shortTag: '% of N',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'percentage_to_fraction',
    groupKey: 'fractions_percentages',
    labelEn: 'Percentage-to-Fraction',
    labelHi: 'प्रतिशत से भिन्न',
    labelHinglish: 'Percentage to Fraction',
    shortTag: '%→a/b',
    minStage: 2,
    maxStage: 6,
  },

  // Group 4: Powers and Roots
  {
    id: 'squares',
    groupKey: 'powers_roots',
    labelEn: 'Squares',
    labelHi: 'वर्ग (Squares)',
    labelHinglish: 'Squares (x²)',
    shortTag: 'x²',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'cubes',
    groupKey: 'powers_roots',
    labelEn: 'Cubes',
    labelHi: 'घन (Cubes)',
    labelHinglish: 'Cubes (x³)',
    shortTag: 'x³',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'square_roots',
    groupKey: 'powers_roots',
    labelEn: 'Square Roots',
    labelHi: 'वर्गमूल (Square Roots)',
    labelHinglish: 'Square Roots (√x)',
    shortTag: '√x',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'cube_roots',
    groupKey: 'powers_roots',
    labelEn: 'Cube Roots',
    labelHi: 'घनमूल (Cube Roots)',
    labelHinglish: 'Cube Roots (∛x)',
    shortTag: '∛x',
    minStage: 3,
    maxStage: 6,
  },
  {
    id: 'exponents',
    groupKey: 'powers_roots',
    labelEn: 'Exponents',
    labelHi: 'घातांक (Exponents)',
    labelHinglish: 'Exponents (aⁿ)',
    shortTag: 'aⁿ',
    minStage: 3,
    maxStage: 6,
  },
  {
    id: 'exact_integer_roots',
    groupKey: 'powers_roots',
    labelEn: 'Exact Integer Roots',
    labelHi: 'पूर्णांक मूल (Integer Roots)',
    labelHinglish: 'Exact Integer Roots',
    shortTag: 'ⁿ√x',
    minStage: 3,
    maxStage: 6,
  },

  // Group 5: Multiplication Shortcuts
  {
    id: 'multiplication_tables',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Multiplication Tables',
    labelHi: 'पहाड़े (Tables)',
    labelHinglish: 'Multiplication Tables',
    shortTag: 'T×',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'multiply_by_5',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Multiplication by 5',
    labelHi: '5 से गुणा',
    labelHinglish: 'Multiply by 5',
    shortTag: '×5',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'multiply_by_9',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Multiplication by 9',
    labelHi: '9 से गुणा',
    labelHinglish: 'Multiply by 9',
    shortTag: '×9',
    minStage: 1,
    maxStage: 6,
  },
  {
    id: 'multiply_by_11',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Multiplication by 11',
    labelHi: '11 से गुणा',
    labelHinglish: 'Multiply by 11',
    shortTag: '×11',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'multiply_by_25',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Multiplication by 25',
    labelHi: '25 से गुणा',
    labelHinglish: 'Multiply by 25',
    shortTag: '×25',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'multiply_by_50',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Multiplication by 50',
    labelHi: '50 से गुणा',
    labelHinglish: 'Multiply by 50',
    shortTag: '×50',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'near_base_multiplication',
    groupKey: 'multiplication_shortcuts',
    labelEn: 'Near-Base Multiplication',
    labelHi: 'आधार के निकट गुणा',
    labelHinglish: 'Near-Base Multiplication',
    shortTag: '≈100×',
    minStage: 3,
    maxStage: 6,
  },

  // Group 6: Advanced Mental Arithmetic
  {
    id: 'number_patterns',
    groupKey: 'advanced_mental',
    labelEn: 'Number Patterns',
    labelHi: 'संख्या पैटर्न',
    labelHinglish: 'Number Patterns',
    shortTag: '∑',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'rapid_simplification',
    groupKey: 'advanced_mental',
    labelEn: 'Rapid Simplification',
    labelHi: 'त्वरित सरलीकरण',
    labelHinglish: 'Rapid Simplification',
    shortTag: '⚡',
    minStage: 2,
    maxStage: 6,
  },
  {
    id: 'percentage_splits',
    groupKey: 'advanced_mental',
    labelEn: 'Percentage Splits',
    labelHi: 'प्रतिशत विभाजन',
    labelHinglish: 'Percentage Splits',
    shortTag: '%±%',
    minStage: 3,
    maxStage: 6,
  },
  {
    id: 'multi_step_calculations',
    groupKey: 'advanced_mental',
    labelEn: 'Multi-Step Calculations',
    labelHi: 'बहु-चरणीय गणनाएँ',
    labelHinglish: 'Multi-Step Calculations',
    shortTag: '1→2→3',
    minStage: 3,
    maxStage: 6,
  },
] as const;

export const DEFAULT_SELECTED_SPEED_MATH_TOPICS: SpeedMathTopicId[] =
  resolveInternalTopicsFromMainTopics(ALL_MAIN_SPEED_MATH_TOPIC_IDS);

const topicMap = new Map<SpeedMathTopicId, SpeedMathTopicDefinition>(
  SPEED_MATH_TOPICS.map((t) => [t.id, t]),
);

export function getSpeedMathTopicDefinition(
  topicId: SpeedMathTopicId,
): SpeedMathTopicDefinition {
  const found = topicMap.get(topicId);
  if (!found) {
    return SPEED_MATH_TOPICS[0];
  }
  return found;
}

export function getLocalizedTopicLabel(
  topic: SpeedMathTopicDefinition,
  language: Language,
): string {
  if (language === 'hi') return topic.labelHi;
  if (language === 'hinglish') return topic.labelHinglish;
  return topic.labelEn;
}

export function getLocalizedGroupLabel(
  group: SpeedMathTopicGroupMeta,
  language: Language,
): string {
  if (language === 'hi') return group.labelHi;
  if (language === 'hinglish') return group.labelHinglish;
  return group.labelEn;
}

export function buildSpeedMathConfigKey(
  selectedTopics: readonly SpeedMathTopicId[],
  answerFormat: SpeedMathAnswerFormat,
): string {
  const uniqueSorted = Array.from(new Set(selectedTopics)).sort();
  if (uniqueSorted.length === SPEED_MATH_TOPICS.length) {
    return `fmt:${answerFormat}|topics:all`;
  }
  if (uniqueSorted.length <= 4) {
    return `fmt:${answerFormat}|topics:${uniqueSorted.join(',')}`;
  }
  return `fmt:${answerFormat}|topics:${uniqueSorted.length}_selected`;
}
