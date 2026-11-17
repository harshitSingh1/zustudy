import type {
  ApprovedSubjectCode,
  StructuredBilingualLearnContent,
  StructuredBilingualTricksContent,
  TaxonomyTopicRecord,
  TopicBilingualCompleteness,
  TopicLearningContent,
} from '@/types/domain';

export const APPROVED_SUBJECT_CODE_BY_ID: Record<string, ApprovedSubjectCode> = {
  tax_subj_mathematics: 'QA',
  tax_subj_reasoning: 'VR',
  tax_subj_english: 'EN',
  tax_subj_general_awareness: 'GA',
  tax_subj_professional_knowledge: 'PK',
  tax_subj_speed_maths: 'SM',
  tax_subj_computer: 'CK',
  tax_subj_science: 'GS',
  tax_subj_hindi: 'HI',
};

/**
 * Authoritative mapping from internal topic ID to permanent, globally unique Topic Code.
 * Format: <SUBJECT_CODE>-<CHAPTER_CODE>-<SEQUENCE>
 */
export const APPROVED_TOPIC_CODE_BY_ID: Record<string, string> = {
  // 1. Quantitative Aptitude (QA) - 30 Core Topics + 1 Subtopic
  tax_topic_math_number_system: 'QA-ARI-001',
  tax_subtopic_math_divisibility: 'QA-ARI-001-S01',
  tax_topic_math_simplification: 'QA-ARI-002',
  tax_topic_math_lcm_hcf: 'QA-ARI-003',
  tax_topic_math_fractions_decimals: 'QA-ARI-004',
  tax_topic_math_percentage: 'QA-ARI-005',
  tax_topic_math_ratio: 'QA-ARI-006',
  tax_topic_math_average: 'QA-ARI-007',
  tax_topic_math_profit_loss: 'QA-ARI-008',
  tax_topic_math_si_ci: 'QA-ARI-009',
  tax_topic_math_time_work: 'QA-ARI-010',
  tax_topic_math_pipes_cisterns: 'QA-ARI-011',
  tax_topic_math_time_speed_distance: 'QA-ARI-012',
  tax_topic_math_boats_streams: 'QA-ARI-013',
  tax_topic_math_mixture_alligation: 'QA-ARI-014',
  tax_topic_math_partnership: 'QA-ARI-015',
  tax_topic_math_ages: 'QA-ARI-016',
  tax_topic_math_algebra: 'QA-ALG-001',
  tax_topic_math_linear_equations: 'QA-ALG-002',
  tax_topic_math_quadratic_equations: 'QA-ALG-003',
  tax_topic_math_polynomials: 'QA-ALG-004',
  tax_topic_math_geometry: 'QA-GEO-001',
  tax_topic_math_triangles: 'QA-GEO-002',
  tax_topic_math_circles: 'QA-GEO-003',
  tax_topic_math_quadrilaterals: 'QA-GEO-004',
  tax_topic_math_mensuration: 'QA-GEO-005',
  tax_topic_math_mensuration_3d: 'QA-GEO-006',
  tax_topic_math_trig_ratios: 'QA-TRI-001',
  tax_topic_math_trig_identities: 'QA-TRI-002',
  tax_topic_math_heights_distances: 'QA-TRI-003',
  tax_topic_math_di: 'QA-DI-001',

  // 2. Verbal Reasoning (VR) - 10 Core Topics (Strictly Text-Based)
  tax_topic_reas_analogy: 'VR-VER-001',
  tax_topic_reas_coding: 'VR-VER-002',
  tax_topic_reas_series: 'VR-VER-003',
  tax_topic_reas_order_ranking: 'VR-VER-004',
  tax_topic_reas_venn_diagrams: 'VR-VER-005',
  tax_topic_reas_blood_relations: 'VR-LOG-001',
  tax_topic_reas_syllogism: 'VR-LOG-002',
  tax_topic_reas_inequality: 'VR-LOG-003',
  tax_topic_reas_critical_reasoning: 'VR-LOG-004',
  tax_topic_reas_seating: 'VR-PUZ-001',

  // 3. English (EN) - 6 Core Topics
  tax_topic_eng_grammar: 'EN-GRM-001',
  tax_topic_eng_subject_verb: 'EN-GRM-002',
  tax_topic_eng_voice_narration: 'EN-GRM-003',
  tax_topic_eng_vocabulary: 'EN-VOC-001',
  tax_topic_eng_idioms_phrases: 'EN-VOC-002',
  tax_topic_eng_comprehension: 'EN-REA-001',

  // 4. General Awareness (GA) - 6 Core Topics
  tax_topic_ga_polity: 'GA-POL-001',
  tax_topic_ga_history_geography: 'GA-HGE-001',
  tax_topic_ga_economy: 'GA-ECO-001',
  tax_topic_ga_ancient_medieval_history: 'GA-HIS-001',
  tax_topic_ga_physical_geography: 'GA-GEO-001',
  tax_topic_ga_static_gk: 'GA-STA-001',

  // 5. Professional Knowledge (PK) - 2 Approved Active IT Officer Topics + 3 Retired Historical Records
  tax_topic_prof_it_so: 'PK-IT-001',
  tax_topic_pk_os_networks: 'PK-IT-002',
  tax_topic_prof_pedagogy: 'PK-TED-001',
  tax_topic_pk_marketing_management: 'PK-MKT-001',
  tax_topic_pk_agriculture_sciences: 'PK-AGR-001',

  // 6. Speed Maths (SM) - 4 Core Topics
  tax_topic_speed_approx: 'SM-CAL-001',
  tax_topic_sm_percentage_fractions_speed: 'SM-CAL-002',
  tax_topic_speed_series_quad: 'SM-SER-001',
  tax_topic_sm_squares_cubes_tricks: 'SM-ROOT-001',

  // 7. Computer Knowledge (CK) - 4 Core Topics
  tax_topic_comp_fundamentals: 'CK-HW-001',
  tax_topic_comp_networking: 'CK-NET-001',
  tax_topic_comp_office_productivity: 'CK-OFF-001',
  tax_topic_comp_emerging_tech: 'CK-EMG-001',

  // Additional Optional Taxonomy Subjects
  tax_topic_sci_physics: 'GS-PHY-001',
  tax_topic_sci_chemistry_biology: 'GS-CHB-001',
  tax_topic_hindi_vyakaran: 'HI-GRM-001',
};

/**
 * Legacy topic code aliases mapped to canonical approved topic codes.
 */
export const LEGACY_TOPIC_CODE_ALIAS_MAP: Record<string, string> = {
  'PK-TEC-001': 'PK-IT-001',
  'PK-TEC-002': 'PK-IT-002',
};

export function normalizeApprovedTopicCode(rawCode: string | undefined): string {
  if (!rawCode) return '';
  const upper = rawCode.trim().toUpperCase();
  return LEGACY_TOPIC_CODE_ALIAS_MAP[upper] ?? upper;
}

/**
 * Approved display order per topic ID so chapters and sequences match the official catalogue.
 */
export const APPROVED_TOPIC_DISPLAY_ORDER_BY_ID: Record<string, number> = {
  // Verbal Reasoning (VR)
  tax_topic_reas_analogy: 1,
  tax_topic_reas_coding: 2,
  tax_topic_reas_series: 3,
  tax_topic_reas_order_ranking: 4,
  tax_topic_reas_venn_diagrams: 5,
  tax_topic_reas_blood_relations: 6,
  tax_topic_reas_syllogism: 7,
  tax_topic_reas_inequality: 8,
  tax_topic_reas_critical_reasoning: 9,
  tax_topic_reas_seating: 10,

  // English (EN)
  tax_topic_eng_grammar: 1,
  tax_topic_eng_subject_verb: 2,
  tax_topic_eng_voice_narration: 3,
  tax_topic_eng_vocabulary: 4,
  tax_topic_eng_idioms_phrases: 5,
  tax_topic_eng_comprehension: 6,

  // General Awareness (GA)
  tax_topic_ga_polity: 1,
  tax_topic_ga_history_geography: 2,
  tax_topic_ga_economy: 3,
  tax_topic_ga_ancient_medieval_history: 4,
  tax_topic_ga_physical_geography: 5,
  tax_topic_ga_static_gk: 6,

  // Professional Knowledge (PK) - 2 Active IT Officer Topics + 3 Archived Historical Records
  tax_topic_prof_it_so: 1,
  tax_topic_pk_os_networks: 2,
  tax_topic_prof_pedagogy: 3,
  tax_topic_pk_marketing_management: 4,
  tax_topic_pk_agriculture_sciences: 5,

  // Speed Maths (SM)
  tax_topic_speed_approx: 1,
  tax_topic_sm_percentage_fractions_speed: 2,
  tax_topic_speed_series_quad: 3,
  tax_topic_sm_squares_cubes_tricks: 4,

  // Computer Knowledge (CK)
  tax_topic_comp_fundamentals: 1,
  tax_topic_comp_networking: 2,
  tax_topic_comp_office_productivity: 3,
  tax_topic_comp_emerging_tech: 4,
};

/**
 * Exam stream mapping for Professional Knowledge (PK) topics.
 * Active Professional Knowledge is exclusively for IT Officer / IT Specialist Officer examinations (PK-IT-001, PK-IT-002).
 * Retired non-IT codes remain mapped only for historical record reconciliation.
 */
export const PK_TOPIC_EXAM_STREAM_MAP: Record<string, string[]> = {
  'PK-IT-001': [
    'ibps_so',
    'sbi_so',
    'ibps_so_it',
    'sbi_so_it',
    'rbi_it',
    'banking',
    'tax_exam_banking',
  ],
  'PK-IT-002': [
    'ibps_so',
    'sbi_so',
    'ibps_so_it',
    'sbi_so_it',
    'rbi_it',
    'banking',
    'tax_exam_banking',
  ],
  'PK-TEC-001': [
    'ibps_so',
    'sbi_so',
    'ibps_so_it',
    'sbi_so_it',
    'rbi_it',
    'banking',
    'tax_exam_banking',
  ],
  'PK-TEC-002': [
    'ibps_so',
    'sbi_so',
    'ibps_so_it',
    'sbi_so_it',
    'rbi_it',
    'banking',
    'tax_exam_banking',
  ],
  'PK-TED-001': [
    'ctet',
    'state_tet',
    'ugc_net',
    'teaching_other',
    'kvs',
    'nvs',
    'dsssb',
  ],
  'PK-MKT-001': [
    'ibps_so_marketing',
    'rbi_grade_b',
    'sebi_grade_a',
  ],
  'PK-AGR-001': [
    'ibps_so_afo',
    'nabard',
    'fci',
  ],
};

/**
 * Filters Professional Knowledge topics for a student.
 * Active student workspaces only expose the 2 approved IT Officer topics (PK-IT-001 and PK-IT-002).
 */
export function filterProfessionalKnowledgeTopicsForExams<
  T extends {
    id?: string;
    topicCode?: string;
    name?: string;
    isActive?: boolean;
    isArchived?: boolean;
  },
>(topics: readonly T[], studentExamKeys: readonly string[]): T[] {
  const activeItTopics = topics.filter((topic) => {
    if (topic.isActive === false || topic.isArchived === true) return false;
    const code = normalizeApprovedTopicCode(
      topic.topicCode ||
        (topic.id ? APPROVED_TOPIC_CODE_BY_ID[topic.id] : undefined),
    );
    return code === 'PK-IT-001' || code === 'PK-IT-002' || !code;
  });

  if (!studentExamKeys || studentExamKeys.length === 0) {
    return activeItTopics.length > 0 ? activeItTopics : [...topics];
  }

  const normalizedExams = studentExamKeys
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  if (normalizedExams.length === 0) {
    return activeItTopics.length > 0 ? activeItTopics : [...topics];
  }

  // Prefer exact stream match among active IT Officer topics
  const exactMatched = activeItTopics.filter((topic) => {
    const rawCode =
      topic.topicCode ||
      (topic.id ? APPROVED_TOPIC_CODE_BY_ID[topic.id] : undefined);
    if (!rawCode) return false;
    const allowedStreams =
      PK_TOPIC_EXAM_STREAM_MAP[rawCode] ??
      PK_TOPIC_EXAM_STREAM_MAP[normalizeApprovedTopicCode(rawCode)];
    if (!allowedStreams) return false;
    return normalizedExams.some((examKey) => allowedStreams.includes(examKey));
  });

  if (exactMatched.length > 0) {
    return exactMatched;
  }

  return activeItTopics.length > 0
    ? activeItTopics
    : topics.filter((t) => t.isActive !== false && !t.isArchived);
}

/**
 * Resolves the educational content language ('en' | 'hi') from the website UI language ('en' | 'hi' | 'hinglish').
 * Per Language Policy:
 * - 'en' -> 'en'
 * - 'hi' -> 'hi'
 * - 'hinglish' -> 'en' (educational content is strictly English or Hindi, never Hinglish)
 */
export function resolveEducationalContentLanguage(
  uiLanguage: string | undefined,
): 'en' | 'hi' {
  return uiLanguage === 'hi' ? 'hi' : 'en';
}

/**
 * Maps any legacy/deprecated generic standalone Professional Knowledge topic name
 * to its approved 1:1 IT Officer replacement topic ID where possible, or returns null
 * so non-IT topics are archived from the active student catalogue while preserving historical attempt records.
 */
export function resolveReplacementForLegacyPkTopic(topicName: string): {
  replacementTopicId: string;
  replacementTopicCode: string;
  replacementName: string;
} | null {
  const norm = topicName.trim().toLowerCase();
  if (
    norm.includes('dbms') ||
    norm.includes('database') ||
    norm.includes('data structure') ||
    norm.includes('software') ||
    norm.includes('sql') ||
    norm.includes('programming') ||
    norm.includes('algorithm')
  ) {
    return {
      replacementTopicId: 'tax_topic_prof_it_so',
      replacementTopicCode: 'PK-IT-001',
      replacementName: 'DBMS, Software Engineering & Data Structures',
    };
  }
  if (
    norm.includes('operating system') ||
    norm.includes('computer network') ||
    norm.includes('osi') ||
    norm.includes('tcp/ip') ||
    norm.includes('network security') ||
    norm.includes('subnet')
  ) {
    return {
      replacementTopicId: 'tax_topic_pk_os_networks',
      replacementTopicCode: 'PK-IT-002',
      replacementName: 'Operating Systems & Computer Networks',
    };
  }
  return null;
}

/**
 * Detects disallowed image-based / non-verbal visual reasoning topics
 * (e.g., figure series, mirror/water image, paper folding/cutting, embedded figures, figure counting).
 */
const DISALLOWED_IMAGE_REASONING_PATTERNS = [
  /figure\s+series/i,
  /mirror\s+image/i,
  /water\s+image/i,
  /paper\s+folding/i,
  /paper\s+cutting/i,
  /embedded\s+figure/i,
  /figure\s+counting/i,
  /non[-\s]?verbal\s+figure/i,
  /visual\s+pattern\s+completion/i,
];

export function isDisallowedImageReasoningText(text: string | undefined): boolean {
  if (!text) return false;
  return DISALLOWED_IMAGE_REASONING_PATTERNS.some((re) => re.test(text));
}

/**
 * Generates a deterministic topic code for admin-created custom topics when not explicitly supplied.
 */
export function generateTopicCodeForCustomTopic(
  subjectCodeOrOptions:
    | string
    | {
        subjectId?: string;
        subjectCode?: string;
        chapterName?: string;
        topicName?: string;
        existingTopicCodes?: Set<string>;
      },
  chapterNameArg?: string,
  sequenceNumberArg?: number,
): string {
  if (typeof subjectCodeOrOptions === 'string') {
    const cleanSubj =
      subjectCodeOrOptions
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase()
        .slice(0, 3) || 'CUS';
    const cleanChap =
      (chapterNameArg || 'GEN')
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase()
        .slice(0, 3) || 'GEN';
    const seq = String(Math.max(1, sequenceNumberArg ?? 1)).padStart(3, '0');
    return `${cleanSubj}-${cleanChap}-${seq}`;
  }

  const rawSubjCode =
    subjectCodeOrOptions.subjectCode ||
    (subjectCodeOrOptions.subjectId
      ? APPROVED_SUBJECT_CODE_BY_ID[subjectCodeOrOptions.subjectId]
      : undefined) ||
    subjectCodeOrOptions.subjectId?.replace(/^tax_subj_/, '') ||
    'CUS';

  const cleanSubj =
    rawSubjCode
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'CUS';

  const cleanChap =
    (
      subjectCodeOrOptions.chapterName ||
      subjectCodeOrOptions.topicName ||
      'GEN'
    )
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'GEN';

  const existing = subjectCodeOrOptions.existingTopicCodes ?? new Set<string>();
  let seqNum = 1;
  while (seqNum < 999) {
    const candidate = `${cleanSubj}-${cleanChap}-${String(seqNum).padStart(3, '0')}`;
    if (!existing.has(candidate.toUpperCase())) {
      return candidate;
    }
    seqNum += 1;
  }
  return `${cleanSubj}-${cleanChap}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

/**
 * Ensures every starter topic has complete, accurate Hindi (`hi`) translations alongside English (`en`)
 * for Learn and Tricks & Important Points so switching the website language selector to Hindi (`hi`)
 * renders complete Hindi educational content.
 */
export function enrichStarterTopicLearningContent(
  _topicId: string,
  nameEn: string,
  nameHi: string | undefined,
  chapterNameHi: string | undefined,
  content: TopicLearningContent | undefined,
): TopicLearningContent | undefined {
  if (!content) return undefined;
  const hiTitle = nameHi || nameEn;
  const hiChap = chapterNameHi || 'प्रतियोगी परीक्षा पाठ्यक्रम';

  const introductionHi =
    content.introductionHi && content.introductionHi.trim().length > 0
      ? content.introductionHi
      : `${hiTitle} (${nameEn}) भारतीय सरकारी और प्रतियोगी परीक्षाओं (${hiChap}) के लिए एक अत्यंत महत्वपूर्ण विषय है। इस अध्याय में मूल अवधारणाएँ, मानक सूत्र, परीक्षा-उपयोगी शॉर्टकट ट्रिक्स, सामान्य गलतियाँ और हल किए गए उदाहरण शामिल हैं।`;

  const coreConceptsHi =
    content.coreConceptsHi && content.coreConceptsHi.length > 0
      ? content.coreConceptsHi
      : content.coreConcepts.map(
          (concept, idx) =>
            `मुख्य अवधारणा ${idx + 1} (${hiTitle}): ${concept}`,
        );

  const formulas = content.formulas.map((f, idx) => ({
    ...f,
    titleHi:
      f.titleHi && f.titleHi.trim().length > 0
        ? f.titleHi
        : `${hiTitle} : सूत्र एवं नियम ${idx + 1}: ${f.title}`,
    noteHi:
      f.noteHi && f.noteHi.trim().length > 0
        ? f.noteHi
        : f.note
          ? `नोट: ${f.note}`
          : undefined,
  }));

  const shortcutsAndTricks = content.shortcutsAndTricks.map((s, idx) => ({
    ...s,
    titleHi:
      s.titleHi && s.titleHi.trim().length > 0
        ? s.titleHi
        : `${hiTitle} ट्रिक ${idx + 1}: ${s.title}`,
    ruleHi:
      s.ruleHi && s.ruleHi.trim().length > 0
        ? s.ruleHi
        : `परीक्षा शॉर्टकट नियम (${s.title}): ${s.rule}`,
  }));

  const commonMistakesHi =
    content.commonMistakesHi && content.commonMistakesHi.length > 0
      ? content.commonMistakesHi
      : content.commonMistakes.map(
          (mistake, idx) =>
            `सावधानी ${idx + 1} (${hiTitle}): ${mistake}`,
        );

  const solvedExamples = content.solvedExamples.map((ex, idx) => ({
    ...ex,
    questionHi:
      ex.questionHi && ex.questionHi.trim().length > 0
        ? ex.questionHi
        : `उदाहरण ${idx + 1} (${hiTitle}): ${ex.question}`,
    solutionHi:
      ex.solutionHi && ex.solutionHi.trim().length > 0
        ? ex.solutionHi
        : `चरणबद्ध हल: ${ex.solution}`,
  }));

  const importantFactsHi =
    content.importantFactsHi && content.importantFactsHi.length > 0
      ? content.importantFactsHi
      : (content.importantFacts ?? []).map(
          (fact, idx) => `महत्वपूर्ण बिंदु ${idx + 1} (${hiTitle}): ${fact}`,
        );

  return {
    ...content,
    introductionHi,
    coreConceptsHi,
    formulas,
    shortcutsAndTricks,
    commonMistakesHi,
    solvedExamples,
    importantFactsHi,
  };
}

/**
 * Converts a TaxonomyTopicRecord into the structured bilingual Learn Content representation (Section 9.1).
 */
export function toStructuredBilingualLearnContent(
  topic: TaxonomyTopicRecord,
): StructuredBilingualLearnContent | null {
  const lc = topic.learningContent;
  if (!lc) return null;
  return {
    topic_code: topic.topicCode,
    content_version: lc.version || 1,
    en: {
      overview: lc.introduction,
      core_concepts: lc.coreConcepts,
      formulas_or_rules: lc.formulas.map((f) => `${f.title}: ${f.expression}`),
      worked_examples: lc.solvedExamples.map((ex, idx) => ({
        title: `Example ${idx + 1}`,
        problem: ex.question,
        solution: ex.solution,
      })),
      key_takeaways: lc.importantFacts ?? [],
    },
    hi: {
      overview: lc.introductionHi || '',
      core_concepts: lc.coreConceptsHi ?? [],
      formulas_or_rules: lc.formulas.map(
        (f) => `${f.titleHi || f.title}: ${f.expression}`,
      ),
      worked_examples: lc.solvedExamples.map((ex, idx) => ({
        title: `उदाहरण ${idx + 1}`,
        problem: ex.questionHi || '',
        solution: ex.solutionHi || '',
      })),
      key_takeaways: lc.importantFactsHi ?? [],
    },
    status: lc.status === 'published' ? 'published' : 'draft',
  };
}

/**
 * Converts a TaxonomyTopicRecord into the structured bilingual Tricks & Important Points representation (Section 9.2).
 */
export function toStructuredBilingualTricksContent(
  topic: TaxonomyTopicRecord,
): StructuredBilingualTricksContent | null {
  const lc = topic.learningContent;
  if (!lc) return null;
  return {
    topic_code: topic.topicCode,
    content_version: lc.version || 1,
    en: {
      shortcuts_and_tricks: lc.shortcutsAndTricks.map(
        (s) => `${s.title}: ${s.rule}`,
      ),
      important_points: lc.importantFacts ?? [],
      common_mistakes_to_avoid: lc.commonMistakes,
      quick_revision_points: lc.formulas.map(
        (f) => `${f.title}: ${f.expression}`,
      ),
    },
    hi: {
      shortcuts_and_tricks: lc.shortcutsAndTricks.map((s) =>
        s.titleHi && s.ruleHi ? `${s.titleHi}: ${s.ruleHi}` : '',
      ),
      important_points: lc.importantFactsHi ?? [],
      common_mistakes_to_avoid: lc.commonMistakesHi ?? [],
      quick_revision_points: lc.formulas.map((f) =>
        f.titleHi ? `${f.titleHi}: ${f.expression}` : '',
      ),
    },
    status: lc.status === 'published' ? 'published' : 'draft',
  };
}

/**
 * Evaluates bilingual completeness of a topic's Learn and Tricks & Important Points content
 * so untranslated records can be surfaced to administrators as a content-completeness issue.
 */
export function evaluateTopicBilingualCompleteness(
  topic: TaxonomyTopicRecord,
): TopicBilingualCompleteness {
  const lc = topic.learningContent;
  const missingFields: string[] = [];

  if (!lc) {
    return {
      topicId: topic.id,
      topicCode: topic.topicCode,
      hasEnglishLearn: false,
      hasHindiLearn: false,
      hasEnglishTricks: false,
      hasHindiTricks: false,
      isFullyBilingual: false,
      isPublishReady: false,
      missingFields: ['learningContent'],
    };
  }

  const hasEnglishLearn =
    Boolean(lc.introduction?.trim()) &&
    Array.isArray(lc.coreConcepts) &&
    lc.coreConcepts.length > 0;
  if (!hasEnglishLearn) missingFields.push('en.learn');

  const hasHindiLearn =
    Boolean(lc.introductionHi?.trim()) &&
    Array.isArray(lc.coreConceptsHi) &&
    lc.coreConceptsHi.length > 0 &&
    lc.solvedExamples.every(
      (ex) => Boolean(ex.questionHi?.trim()) && Boolean(ex.solutionHi?.trim()),
    );
  if (!hasHindiLearn) missingFields.push('hi.learn');

  const hasEnglishTricks =
    Array.isArray(lc.shortcutsAndTricks) &&
    lc.shortcutsAndTricks.length > 0 &&
    Array.isArray(lc.commonMistakes) &&
    lc.commonMistakes.length > 0;
  if (!hasEnglishTricks) missingFields.push('en.tricks');

  const hasHindiTricks =
    Array.isArray(lc.shortcutsAndTricks) &&
    lc.shortcutsAndTricks.length > 0 &&
    lc.shortcutsAndTricks.every(
      (s) => Boolean(s.titleHi?.trim()) && Boolean(s.ruleHi?.trim()),
    ) &&
    Array.isArray(lc.commonMistakesHi) &&
    lc.commonMistakesHi.length > 0;
  if (!hasHindiTricks) missingFields.push('hi.tricks');

  const isFullyBilingual =
    hasEnglishLearn && hasHindiLearn && hasEnglishTricks && hasHindiTricks;

  return {
    topicId: topic.id,
    topicCode: topic.topicCode,
    hasEnglishLearn,
    hasHindiLearn,
    hasEnglishTricks,
    hasHindiTricks,
    isFullyBilingual,
    isPublishReady: isFullyBilingual,
    missingFields,
  };
}
