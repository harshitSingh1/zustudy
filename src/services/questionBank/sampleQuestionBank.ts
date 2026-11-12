import type { QuestionRecord, QuestionStatus } from '@/types/domain';

const SAMPLE_TIMESTAMP = '2026-02-01T09:00:00.000Z';

function buildSampleMeta(status: QuestionStatus = 'published') {
  return {
    source: {
      sourceType: 'sample' as const,
      sourceName: 'ZUSTUDY Original Sample Question Bank',
      licenseType: 'internal_sample' as const,
      licenseNotes:
        'Original illustrative 4-option single-choice MCQ authored for ZUSTUDY competitive exam practice.',
      isSampleData: true,
      redistributable: true,
    },
    review: {
      submittedAt: SAMPLE_TIMESTAMP,
      submittedBy: 'ZUSTUDY Content Team',
      reviewedAt: SAMPLE_TIMESTAMP,
      reviewedBy: 'ZUSTUDY Academic Reviewer',
      reviewerNotes:
        'Verified standardized 4-option single-correct-answer MCQ for accuracy and clarity.',
      approvedAt: SAMPLE_TIMESTAMP,
      publishedAt: status === 'published' ? SAMPLE_TIMESTAMP : undefined,
    },
    status,
    version: 1,
    versionHistory: [
      {
        version: 1,
        timestamp: SAMPLE_TIMESTAMP,
        actor: 'ZUSTUDY Content Team',
        summary: 'Seeded standardized 4-option single-correct-answer MCQ.',
        status,
      },
    ],
    authorName: 'ZUSTUDY Content Team',
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  };
}

/**
 * 24 Standardized 4-Option, Single-Correct-Answer MCQs across all 7 canonical subjects
 * (Quantitative Aptitude, Reasoning, English, General Awareness, Professional Knowledge,
 * Speed Maths, Computer Knowledge) plus General Science and Hindi.
 * Includes Direct, Calculation, Statement-based, Assertion-Reason, and Match-the-Following MCQ styles.
 */
export function buildOriginalSampleQuestions(
  initialStatus: QuestionStatus = 'published',
): QuestionRecord[] {
  const meta = () => buildSampleMeta(initialStatus);

  return [
    // 1. Quantitative Aptitude - Percentage (Direct Calculation MCQ, Easy)
    {
      id: 'sample_q_math_01',
      type: 'single_choice',
      statement:
        'A student scores 360 marks out of a maximum of 450 marks in an internal assessment. What is the student’s percentage score?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '75%' },
        { id: 'opt_b', text: '80%' },
        { id: 'opt_c', text: '82.5%' },
        { id: 'opt_d', text: '85%' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Percentage = (360 / 450) × 100 = (4 / 5) × 100 = 80%.',
      latexExpression: '\\frac{360}{450} \\times 100 = 80\\%',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_percentage',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
      examName: 'SSC CGL / IBPS Prelims',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['percentage', 'arithmetic', 'sample'],
      ...meta(),
    },

    // 2. Quantitative Aptitude - Profit & Loss (Calculation MCQ, Medium)
    {
      id: 'sample_q_math_02',
      type: 'single_choice',
      statement:
        'A bookshop marks a notebook 40% above its cost price and offers a discount of 15% on the marked price. What is the net profit percentage?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '19%' },
        { id: 'opt_b', text: '21%' },
        { id: 'opt_c', text: '24%' },
        { id: 'opt_d', text: '25%' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Let Cost Price = 100. Marked Price = 140. Selling Price after 15% discount = 140 × 0.85 = 119. Net profit = 19%.',
      latexExpression: '100 \\times 1.40 \\times 0.85 = 119 \\Rightarrow 19\\%',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_profit_loss',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examName: 'SSC CGL Tier-1',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 60,
      tags: ['profit-and-loss', 'discount', 'sample'],
      ...meta(),
    },

    // 3. Quantitative Aptitude - Time and Work (4-Option MCQ, Medium)
    {
      id: 'sample_q_math_03',
      type: 'single_choice',
      statement:
        'Pipe A can fill an empty tank in 12 hours and Pipe B can fill the same tank in 24 hours. If both pipes are opened together, how many hours will it take to fill the empty tank completely?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '6 hours' },
        { id: 'opt_b', text: '8 hours' },
        { id: 'opt_c', text: '9 hours' },
        { id: 'opt_d', text: '10 hours' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Let total tank capacity = LCM(12, 24) = 24 units. Efficiency of Pipe A = 2 units/hr and Pipe B = 1 unit/hr. Combined time = 24 / (2 + 1) = 8 hours.',
      latexExpression: '\\frac{1}{12} + \\frac{1}{24} = \\frac{1}{8} \\Rightarrow 8\\text{ hours}',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_time_work',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway'],
      examName: 'RRB NTPC / SSC CHSL',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 50,
      tags: ['time-and-work', 'pipes', 'sample'],
      ...meta(),
    },

    // 4. Quantitative Aptitude - Number System Divisibility (Statement-Based 4-Option MCQ, Hard)
    {
      id: 'sample_q_math_04',
      type: 'single_choice',
      statement:
        'Consider the following divisors with respect to the number 2520:\n1. It is completely divisible by 7.\n2. It is completely divisible by 8.\n3. It is completely divisible by 9.\n4. It is completely divisible by 11.\nWhich of the statements given above are correct?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '1, 2 and 3 only' },
        { id: 'opt_b', text: '1, 3 and 4 only' },
        { id: 'opt_c', text: '2, 3 and 4 only' },
        { id: 'opt_d', text: '1, 2, 3 and 4' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Prime factorization of 2520 = 2³ × 3² × 5 × 7. Hence 2520 is divisible by 7, 8 (2³), and 9 (3²), but not by 11 (2520 ÷ 11 leaves remainder 1). Thus statements 1, 2 and 3 only are correct.',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_number_system',
      subtopicId: 'tax_subtopic_math_divisibility',
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_civil_services'],
      examName: 'UPSC CSAT / SSC CGL',
      examYear: 2026,
      difficulty: 'hard',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 75,
      tags: ['number-system', 'divisibility', 'statement-mcq', 'sample'],
      ...meta(),
    },

    // 5. Quantitative Aptitude - Ratio & Proportion in Hindi (4-Option MCQ, Easy)
    {
      id: 'sample_q_math_05_hi',
      type: 'single_choice',
      statement:
        'यदि दो संख्याओं का अनुपात 5 : 7 है और उनका योग 144 है, तो बड़ी संख्या क्या होगी?',
      language: 'hi',
      options: [
        { id: 'opt_a', text: '60' },
        { id: 'opt_b', text: '72' },
        { id: 'opt_c', text: '84' },
        { id: 'opt_d', text: '96' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'माना संख्याएँ 5x और 7x हैं। 5x + 7x = 12x = 144 ⇒ x = 12। अतः बड़ी संख्या = 7 × 12 = 84।',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_ratio',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_state_govt', 'tax_exam_railway'],
      examName: 'SSC GD / RRB NTPC',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['ratio', 'hindi', 'sample'],
      ...meta(),
    },

    // 6. Quantitative Aptitude - Time Speed Distance (4-Option MCQ, Hard)
    {
      id: 'sample_q_math_06',
      type: 'single_choice',
      statement:
        'A train 180 meters long is running at a uniform speed of 72 km/h. How many seconds will it take to cross a stationary pole?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '7.5 seconds' },
        { id: 'opt_b', text: '9 seconds' },
        { id: 'opt_c', text: '10.5 seconds' },
        { id: 'opt_d', text: '12 seconds' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Convert speed to m/s: 72 × (5 / 18) = 20 m/s. Time to cross a pole = Length / Speed = 180 / 20 = 9 seconds.',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_time_speed_distance',
      subtopicId: null,
      examCategoryIds: ['tax_exam_railway', 'tax_exam_ssc'],
      examName: 'RRB ALP / SSC CPO',
      examYear: 2026,
      difficulty: 'hard',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['trains', 'speed-distance', 'sample'],
      ...meta(),
    },

    // 7. Reasoning - Number Series (4-Option MCQ, Easy)
    {
      id: 'sample_q_reas_01',
      type: 'single_choice',
      statement:
        'Find the next number in the sequence: 4, 9, 19, 39, 79, ?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '149' },
        { id: 'opt_b', text: '158' },
        { id: 'opt_c', text: '159' },
        { id: 'opt_d', text: '161' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'Each term follows the pattern (× 2 + 1): 4×2+1=9, 9×2+1=19, 19×2+1=39, 39×2+1=79, and 79×2+1 = 159.',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_series',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
      examName: 'SSC CGL / IBPS Clerk',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 40,
      tags: ['number-series', 'pattern', 'sample'],
      ...meta(),
    },

    // 8. Reasoning - Coding-Decoding (4-Option MCQ, Medium)
    {
      id: 'sample_q_reas_02',
      type: 'single_choice',
      statement:
        'In a certain code language, if "FOCUS" is written as "GPBVT", how is "STUDY" written in that code?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'TUVEZ' },
        { id: 'opt_b', text: 'TUVCZ' },
        { id: 'opt_c', text: 'TSVEZ' },
        { id: 'opt_d', text: 'TUVEX' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Look at the letter shifts in FOCUS → GPBVT: positions 1, 2, 4, 5 shift +1 and the middle/consonant position shifts -1. Applying (+1, +1, +1, -1, +1) to STUDY gives TUVCZ.',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_coding',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examName: 'SSC CHSL / SBI Clerk',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 60,
      tags: ['coding-decoding', 'alphabet', 'sample'],
      ...meta(),
    },

    // 9. Reasoning - Direction Sense (4-Option MCQ, Medium)
    {
      id: 'sample_q_reas_03',
      type: 'single_choice',
      statement:
        'Rohan walks 6 km North from his starting point, then turns East and walks 8 km. What is the shortest straight-line distance from his starting point to his final position?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '9 km' },
        { id: 'opt_b', text: '10 km' },
        { id: 'opt_c', text: '12 km' },
        { id: 'opt_d', text: '14 km' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'By Pythagoras theorem, shortest distance = √(6² + 8²) = √(36 + 64) = √100 = 10 km.',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_blood_relations',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
      examName: 'SSC CPO / State Police SI',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['direction-sense', 'pythagoras', 'sample'],
      ...meta(),
    },

    // 10. Reasoning - Syllogism (Statement-Conclusion 4-Option MCQ, Easy)
    {
      id: 'sample_q_reas_04',
      type: 'single_choice',
      statement:
        'Statements:\nI. All squares are rectangles.\nII. All rectangles are polygons.\nConclusions:\n1. All squares are polygons.\n2. Some polygons are squares.\nWhich of the conclusions logically follow(s)?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Only Conclusion 1 follows' },
        { id: 'opt_b', text: 'Only Conclusion 2 follows' },
        { id: 'opt_c', text: 'Both Conclusions 1 and 2 follow' },
        { id: 'opt_d', text: 'Neither Conclusion 1 nor 2 follows' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'Since Squares ⊂ Rectangles ⊂ Polygons, every square is a polygon (Conclusion 1 follows) and consequently some polygons are squares (Conclusion 2 also follows).',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_syllogism',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'IBPS PO / SSC CGL',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 35,
      tags: ['syllogism', 'logic', 'sample'],
      ...meta(),
    },

    // 11. English - Subject-Verb Agreement (4-Option MCQ, Easy)
    {
      id: 'sample_q_eng_01',
      type: 'single_choice',
      statement:
        'Choose the grammatically correct verb form to complete the sentence: "Neither the teacher nor the students _____ present at the rehearsal yesterday."',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'was' },
        { id: 'opt_b', text: 'were' },
        { id: 'opt_c', text: 'is' },
        { id: 'opt_d', text: 'has been' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'With correlative conjunctions "Neither...nor", the verb agrees with the closer subject ("the students", plural) and the past time marker "yesterday" requires the plural past verb "were".',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_grammar',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_police_defence'],
      examName: 'SSC CGL / CDS',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 35,
      tags: ['grammar', 'subject-verb-agreement', 'sample'],
      ...meta(),
    },

    // 12. English - Vocabulary Synonym (4-Option MCQ, Medium)
    {
      id: 'sample_q_eng_02',
      type: 'single_choice',
      statement:
        'Select the word that is closest in meaning (synonym) to the word "METICULOUS":',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Careless' },
        { id: 'opt_b', text: 'Thorough and precise' },
        { id: 'opt_c', text: 'Impulsive' },
        { id: 'opt_d', text: 'Obscure' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        '"Meticulous" means showing great attention to detail; very careful, thorough, and precise.',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_vocabulary',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_civil_services'],
      examName: 'SSC CGL / NDA',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['vocabulary', 'synonyms', 'sample'],
      ...meta(),
    },

    // 13. English - Preposition Usage (4-Option MCQ, Medium)
    {
      id: 'sample_q_eng_03',
      type: 'single_choice',
      statement:
        'Select the most appropriate preposition to fill in the blank: "She has been consistently preparing _____ the civil services examination since January."',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'for' },
        { id: 'opt_b', text: 'with' },
        { id: 'opt_c', text: 'by' },
        { id: 'opt_d', text: 'into' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'The verb "prepare" takes the preposition "for" when referring to getting ready for an examination or goal ("preparing for").',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_grammar',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examName: 'SBI PO / SSC CHSL',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['prepositions', 'grammar', 'sample'],
      ...meta(),
    },

    // 14. General Awareness - Indian Polity (4-Option MCQ, Easy)
    {
      id: 'sample_q_ga_01',
      type: 'single_choice',
      statement:
        'Which Part of the Constitution of India deals with Fundamental Rights?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Part II' },
        { id: 'opt_b', text: 'Part III' },
        { id: 'opt_c', text: 'Part IV' },
        { id: 'opt_d', text: 'Part IVA' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Part III (Articles 12 to 35) of the Constitution of India guarantees Fundamental Rights to citizens and persons.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_polity',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services', 'tax_exam_state_govt'],
      examName: 'SSC CGL / UPSC Prelims',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['polity', 'constitution', 'fundamental-rights', 'sample'],
      ...meta(),
    },

    // 15. General Awareness - Indian Economy (Statement-Based 4-Option MCQ, Medium)
    {
      id: 'sample_q_ga_02',
      type: 'single_choice',
      statement:
        'Which of the following instruments are quantitative tools of monetary policy managed by the Reserve Bank of India (RBI)?\n1. Repo Rate\n2. Cash Reserve Ratio (CRR)\n3. Open Market Operations (OMO)\n4. Income Tax Slab Revision\nSelect the correct answer using the code below:',
      language: 'en',
      options: [
        { id: 'opt_a', text: '1, 2 and 3 only' },
        { id: 'opt_b', text: '1 and 4 only' },
        { id: 'opt_c', text: '2, 3 and 4 only' },
        { id: 'opt_d', text: '1, 2, 3 and 4' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Repo Rate, Cash Reserve Ratio (CRR), and Open Market Operations (OMO) are monetary policy tools managed by the RBI, whereas Income Tax slabs are part of Fiscal Policy managed by the Union Government.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_economy',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_civil_services', 'tax_exam_ssc'],
      examName: 'RBI Grade B / IBPS PO Mains',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 55,
      tags: ['economy', 'rbi', 'monetary-policy', 'sample'],
      ...meta(),
    },

    // 16. General Awareness - Geography (4-Option MCQ, Easy)
    {
      id: 'sample_q_ga_03',
      type: 'single_choice',
      statement:
        'The imaginary line of latitude at 23°30′ North that passes through eight states of India is known as the:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Tropic of Capricorn' },
        { id: 'opt_b', text: 'Tropic of Cancer' },
        { id: 'opt_c', text: 'Equator' },
        { id: 'opt_d', text: 'Arctic Circle' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'The Tropic of Cancer (23°30′ N) passes through 8 Indian states: Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_history_geography',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
      examName: 'RRB NTPC / State PSC',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 35,
      tags: ['geography', 'india', 'sample'],
      ...meta(),
    },

    // 17. General Awareness - Polity Assertion-Reason (4-Option MCQ, Hard)
    {
      id: 'sample_q_ga_04',
      type: 'single_choice',
      statement:
        'Assertion (A): Fundamental Rights in Part III of the Constitution of India are justiciable in courts of law.\nReason (R): Article 32 empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights.\nChoose the correct option:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Both A and R are true and R is the correct explanation of A' },
        { id: 'opt_b', text: 'Both A and R are true but R is NOT the correct explanation of A' },
        { id: 'opt_c', text: 'A is true but R is false' },
        { id: 'opt_d', text: 'A is false but R is true' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Fundamental Rights are enforceable (justiciable) directly in the Supreme Court under Article 32 and High Courts under Article 226, whereas DPSPs (Article 37) are non-justiciable.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_polity',
      subtopicId: null,
      examCategoryIds: ['tax_exam_civil_services', 'tax_exam_state_govt', 'tax_exam_ssc'],
      examName: 'UPSC CSE / State PCS',
      examYear: 2026,
      difficulty: 'hard',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 60,
      tags: ['polity', 'assertion-reason', 'sample'],
      ...meta(),
    },

    // 18. Computer Knowledge - Memory Hierarchy (4-Option MCQ, Easy)
    {
      id: 'sample_q_comp_01',
      type: 'single_choice',
      statement:
        'Which of the following types of computer memory is fastest and sits closest to the CPU execution cores?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Magnetic Hard Disk' },
        { id: 'opt_b', text: 'Main RAM (DRAM)' },
        { id: 'opt_c', text: 'CPU Registers and L1 Cache' },
        { id: 'opt_d', text: 'Solid State Drive (NVMe SSD)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'In the computer memory hierarchy, CPU registers followed by Level 1 (L1) SRAM cache have the lowest access latency and highest speed.',
      subjectId: 'tax_subj_computer',
      topicId: 'tax_topic_comp_fundamentals',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
      examName: 'SSC CGL Tier-2 / IBPS RRB',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['computer-memory', 'hardware', 'sample'],
      ...meta(),
    },

    // 19. Computer Knowledge - Networking Protocols (4-Option MCQ, Medium)
    {
      id: 'sample_q_comp_02',
      type: 'single_choice',
      statement:
        'Which of the following protocols operates at the Network / Link boundary to resolve an IPv4 address into a physical 48-bit MAC address?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'HTTPS' },
        { id: 'opt_b', text: 'DNS' },
        { id: 'opt_c', text: 'SMTP' },
        { id: 'opt_d', text: 'ARP (Address Resolution Protocol)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_d' },
      explanation:
        'HTTPS, DNS, and SMTP are Application Layer protocols, whereas ARP (Address Resolution Protocol) maps a 32-bit IPv4 address to a 48-bit physical MAC address.',
      subjectId: 'tax_subj_computer',
      topicId: 'tax_topic_comp_networking',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'SSC CHSL Tier-2 / RBI Assistant',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 40,
      tags: ['networking', 'protocols', 'sample'],
      ...meta(),
    },

    // 20. Speed Maths - Approximation & Squares (4-Option MCQ, Easy)
    {
      id: 'sample_q_speed_01',
      type: 'single_choice',
      statement:
        'What approximate value should come in place of the question mark (?) in the following equation?\n24.98% of 639.95 + √(1224.8) = ?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '185' },
        { id: 'opt_b', text: '195' },
        { id: 'opt_c', text: '205' },
        { id: 'opt_d', text: '215' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Approximate to nearest clean numbers: 25% of 640 + √1225 = (1/4) × 640 + 35 = 160 + 35 = 195.',
      subjectId: 'tax_subj_speed_maths',
      topicId: 'tax_topic_speed_approx',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'IBPS PO / SBI Clerk Prelims',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['approximation', 'speed-maths', 'sample'],
      ...meta(),
    },

    // 21. Speed Maths - Wrong Number Series (4-Option MCQ, Medium)
    {
      id: 'sample_q_speed_02',
      type: 'single_choice',
      statement:
        'Find the WRONG number in the following number series:\n10, 14, 23, 39, 65, 100',
      language: 'en',
      options: [
        { id: 'opt_a', text: '23' },
        { id: 'opt_b', text: '39' },
        { id: 'opt_c', text: '65' },
        { id: 'opt_d', text: '100' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'The consecutive differences should be squares of consecutive integers: +2² (4), +3² (9), +4² (16), +5² (25), +6² (36). Thus after 39 the term should be 39 + 25 = 64 (not 65), and 64 + 36 = 100.',
      subjectId: 'tax_subj_speed_maths',
      topicId: 'tax_topic_speed_series_quad',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'SBI PO Prelims',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['wrong-number-series', 'speed-maths', 'sample'],
      ...meta(),
    },

    // 22. Professional Knowledge - DBMS & Technical Core (4-Option MCQ, Medium)
    {
      id: 'sample_q_prof_01',
      type: 'single_choice',
      statement:
        'In Relational Database Management Systems (RDBMS), a relation that is in Second Normal Form (2NF) and contains no transitive functional dependencies of non-prime attributes on any candidate key satisfies:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'First Normal Form (1NF)' },
        { id: 'opt_b', text: 'Third Normal Form (3NF)' },
        { id: 'opt_c', text: 'Fourth Normal Form (4NF)' },
        { id: 'opt_d', text: 'Unnormalized Form (UNF)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'A table is in 3NF if it is in 2NF and has no transitive dependency (no non-prime attribute depends on another non-prime attribute).',
      subjectId: 'tax_subj_professional_knowledge',
      topicId: 'tax_topic_prof_it_so',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_railway'],
      examName: 'IBPS SO (IT Officer) / RRB JE',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 40,
      tags: ['dbms', 'normalization', 'professional-knowledge', 'sample'],
      ...meta(),
    },

    // 23. General Science - Cell Biology (4-Option MCQ, Easy)
    {
      id: 'sample_q_sci_02',
      type: 'single_choice',
      statement:
        'Which cellular organelle is primarily responsible for aerobic respiration and ATP synthesis in eukaryotic cells?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Golgi apparatus' },
        { id: 'opt_b', text: 'Mitochondria' },
        { id: 'opt_c', text: 'Lysosome' },
        { id: 'opt_d', text: 'Ribosome' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Mitochondria generate most of the cell’s supply of adenosine triphosphate (ATP) through oxidative phosphorylation and are known as the powerhouse of the cell.',
      subjectId: 'tax_subj_science',
      topicId: 'tax_topic_sci_chemistry_biology',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
      examName: 'RRB Group D / SSC MTS',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['biology', 'cell-organelles', 'sample'],
      ...meta(),
    },

    // 24. Hindi Grammar - Sandhi (4-Option MCQ, Easy)
    {
      id: 'sample_q_hindi_01',
      type: 'single_choice',
      statement:
        '"विद्यार्थी" शब्द का सही संधि-विच्छेद निम्नलिखित में से कौन-सा है?',
      language: 'hi',
      options: [
        { id: 'opt_a', text: 'विद्या + अर्थी' },
        { id: 'opt_b', text: 'विद्य + आर्थी' },
        { id: 'opt_c', text: 'विद्या + रथी' },
        { id: 'opt_d', text: 'विदि + अर्थी' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'विद्या + अर्थी = विद्यार्थी (आ + अ = आ), यह दीर्घ स्वर संधि का उदाहरण है।',
      subjectId: 'tax_subj_hindi',
      topicId: 'tax_topic_hindi_vyakaran',
      subtopicId: null,
      examCategoryIds: ['tax_exam_state_govt'],
      examName: 'State PSC / TET',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['sandhi', 'hindi-grammar', 'sample'],
      ...meta(),
    },
  ];
}
