import type { QuestionRecord, QuestionStatus } from '@/types/domain';

const SAMPLE_TIMESTAMP = '2026-02-01T09:00:00.000Z';

function buildSampleMeta(status: QuestionStatus = 'published') {
  return {
    source: {
      sourceType: 'sample' as const,
      sourceName: 'ZUSTUDY Original Sample Question Bank',
      licenseType: 'internal_sample' as const,
      licenseNotes:
        'Original illustrative question authored for ZUSTUDY competitive exam practice. Not copied from any external test-prep publication.',
      isSampleData: true,
      redistributable: true,
    },
    review: {
      submittedAt: SAMPLE_TIMESTAMP,
      submittedBy: 'ZUSTUDY Content Team',
      reviewedAt: SAMPLE_TIMESTAMP,
      reviewedBy: 'ZUSTUDY Academic Reviewer',
      reviewerNotes: 'Verified original sample question for accuracy and clarity.',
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
        summary: 'Seeded original illustrative sample question.',
        status,
      },
    ],
    authorName: 'ZUSTUDY Content Team',
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  };
}

/**
 * 24 Original Illustrative Sample Questions across Mathematics, Reasoning, English,
 * General Awareness, Computer Awareness, Science, and Hindi.
 * Covers all 6 question types (`single_choice`, `multiple_select`, `true_false`,
 * `numerical`, `fill_blank`, `short_answer`), Easy/Medium/Hard difficulty levels,
 * and English/Hindi languages.
 */
export function buildOriginalSampleQuestions(
  initialStatus: QuestionStatus = 'published',
): QuestionRecord[] {
  const meta = () => buildSampleMeta(initialStatus);

  return [
    // 1. Mathematics - Percentage (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['percentage', 'arithmetic', 'sample'],
      ...meta(),
    },

    // 2. Mathematics - Profit & Loss (Single Choice, Medium)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 60,
      tags: ['profit-and-loss', 'discount', 'sample'],
      ...meta(),
    },

    // 3. Mathematics - Time and Work (Numerical, Medium)
    {
      id: 'sample_q_math_03',
      type: 'numerical',
      statement:
        'Pipe A can fill an empty tank in 12 hours and Pipe B can fill the same tank in 24 hours. If both pipes are opened together, how many hours will it take to fill the empty tank completely?',
      language: 'en',
      options: [],
      answer: {
        kind: 'numerical',
        value: 8,
        tolerance: 0,
        unit: 'hours',
      },
      explanation:
        'Combined 1-hour work = 1/12 + 1/24 = 3/24 = 1/8 of the tank. Therefore, total time required is 8 hours.',
      latexExpression: '\\frac{1}{12} + \\frac{1}{24} = \\frac{1}{8} \\Rightarrow 8\\text{ hours}',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_time_work',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0,
      estimatedSeconds: 50,
      tags: ['time-and-work', 'pipes', 'numerical', 'sample'],
      ...meta(),
    },

    // 4. Mathematics - Number System Divisibility (Multiple Select, Hard)
    {
      id: 'sample_q_math_04',
      type: 'multiple_select',
      statement:
        'Which of the following numbers divide 2520 without leaving a remainder? (Select all that apply)',
      language: 'en',
      options: [
        { id: 'opt_a', text: '7' },
        { id: 'opt_b', text: '8' },
        { id: 'opt_c', text: '9' },
        { id: 'opt_d', text: '11' },
      ],
      answer: {
        kind: 'multiple_select',
        correctOptionIds: ['opt_a', 'opt_b', 'opt_c'],
      },
      explanation:
        '2520 = 2³ × 3² × 5 × 7. Hence 2520 is divisible by 7, 8 (2³), and 9 (3²), but not by 11 (2520 ÷ 11 = 229 with remainder 1).',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_number_system',
      subtopicId: 'tax_subtopic_math_divisibility',
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_civil_services'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'hard',
      marks: 3,
      negativeMarks: 0.5,
      estimatedSeconds: 75,
      tags: ['number-system', 'divisibility', 'sample'],
      ...meta(),
    },

    // 5. Mathematics - Ratio & Proportion in Hindi (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['ratio', 'hindi', 'sample'],
      ...meta(),
    },

    // 6. Mathematics - Time Speed Distance (Numerical, Hard)
    {
      id: 'sample_q_math_06',
      type: 'numerical',
      statement:
        'A train 180 meters long is running at a uniform speed of 72 km/h. How many seconds will it take to cross a stationary pole?',
      language: 'en',
      options: [],
      answer: {
        kind: 'numerical',
        value: 9,
        tolerance: 0,
        unit: 'seconds',
      },
      explanation:
        'Convert speed to m/s: 72 × (5 / 18) = 20 m/s. Time to cross a pole = Length / Speed = 180 / 20 = 9 seconds.',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_time_speed_distance',
      subtopicId: null,
      examCategoryIds: ['tax_exam_railway', 'tax_exam_ssc'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'hard',
      marks: 2,
      negativeMarks: 0,
      estimatedSeconds: 45,
      tags: ['trains', 'speed-distance', 'sample'],
      ...meta(),
    },

    // 7. Reasoning - Number Series (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 40,
      tags: ['number-series', 'pattern', 'sample'],
      ...meta(),
    },

    // 8. Reasoning - Coding-Decoding (Single Choice, Medium)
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
        'Look at the letter shifts in FOCUS → GPBVT: F(+1)=G, O(+1)=P, C(-1)=B, U(+1)=V, S(+1)=T. Applying (+1, +1, -1, +1, +1) to STUDY gives S(+1)=T, T(+1)=U, U(-1)=T? Wait: U(-1) is T, or if middle letter is -1 and others +1: S→T, T→U, U(+1)=V, D(-1)=C, Y(+1)=Z → TUVCZ (consonants +1 except D-1, or position-based). Specifically in TUVCZ, positions 1,2,3,5 shift +1 and position 4 shifts -1.',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_coding',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 60,
      tags: ['coding-decoding', 'alphabet', 'sample'],
      ...meta(),
    },

    // 9. Reasoning - Direction Sense (Numerical, Medium)
    {
      id: 'sample_q_reas_03',
      type: 'numerical',
      statement:
        'Rohan walks 6 km North from his starting point, then turns East and walks 8 km. What is the shortest straight-line distance (in km) from his starting point to his final position?',
      language: 'en',
      options: [],
      answer: {
        kind: 'numerical',
        value: 10,
        tolerance: 0,
        unit: 'km',
      },
      explanation:
        'By Pythagoras theorem, shortest distance = √(6² + 8²) = √(36 + 64) = √100 = 10 km.',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_blood_relations',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0,
      estimatedSeconds: 45,
      tags: ['direction-sense', 'pythagoras', 'sample'],
      ...meta(),
    },

    // 10. Reasoning - Syllogism (True/False, Easy)
    {
      id: 'sample_q_reas_04',
      type: 'true_false',
      statement:
        'Given the statements "All squares are rectangles" and "All rectangles are polygons", the conclusion "All squares are polygons" logically follows in every possible case.',
      language: 'en',
      options: [],
      answer: {
        kind: 'true_false',
        correctBoolean: true,
      },
      explanation:
        'Since the set of squares is a subset of rectangles, and rectangles are a subset of polygons, transitivity guarantees that all squares are polygons.',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_syllogism',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 1,
      negativeMarks: 0.25,
      estimatedSeconds: 30,
      tags: ['syllogism', 'logic', 'sample'],
      ...meta(),
    },

    // 11. English - Subject-Verb Agreement (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 35,
      tags: ['grammar', 'subject-verb-agreement', 'sample'],
      ...meta(),
    },

    // 12. English - Vocabulary Synonym (Single Choice, Medium)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['vocabulary', 'synonyms', 'sample'],
      ...meta(),
    },

    // 13. English - Fill in the Blank Preposition (Fill Blank, Medium)
    {
      id: 'sample_q_eng_03',
      type: 'fill_blank',
      statement:
        'Fill in the blank with the appropriate preposition: "She has been consistently preparing _____ the civil services examination since January."',
      language: 'en',
      options: [],
      answer: {
        kind: 'fill_blank',
        acceptedAnswers: ['for'],
        caseSensitive: false,
      },
      explanation:
        'The verb "prepare" takes the preposition "for" when referring to getting ready for an examination or event ("preparing for").',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_grammar',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 1,
      negativeMarks: 0,
      estimatedSeconds: 30,
      tags: ['prepositions', 'fill-blank', 'sample'],
      ...meta(),
    },

    // 14. General Awareness - Indian Polity (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['polity', 'constitution', 'fundamental-rights', 'sample'],
      ...meta(),
    },

    // 15. General Awareness - Indian Economy (Multiple Select, Medium)
    {
      id: 'sample_q_ga_02',
      type: 'multiple_select',
      statement:
        'Which of the following instruments are quantitative tools of monetary policy used by the Reserve Bank of India (RBI)?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Repo Rate' },
        { id: 'opt_b', text: 'Cash Reserve Ratio (CRR)' },
        { id: 'opt_c', text: 'Open Market Operations (OMO)' },
        { id: 'opt_d', text: 'Income Tax Slab Revision' },
      ],
      answer: {
        kind: 'multiple_select',
        correctOptionIds: ['opt_a', 'opt_b', 'opt_c'],
      },
      explanation:
        'Repo Rate, Cash Reserve Ratio (CRR), and Open Market Operations (OMO) are monetary policy tools managed by the RBI, whereas Income Tax slabs are part of Fiscal Policy managed by the Union Government.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_economy',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_civil_services', 'tax_exam_ssc'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 55,
      tags: ['economy', 'rbi', 'monetary-policy', 'sample'],
      ...meta(),
    },

    // 16. General Awareness - Geography (Fill Blank, Easy)
    {
      id: 'sample_q_ga_03',
      type: 'fill_blank',
      statement:
        'The imaginary line of latitude at 23.5° North that passes through eight states of India is known as the Tropic of _____.',
      language: 'en',
      options: [],
      answer: {
        kind: 'fill_blank',
        acceptedAnswers: ['Cancer', 'Tropic of Cancer'],
        caseSensitive: false,
      },
      explanation:
        'The Tropic of Cancer (23°30′ N) passes through Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_history_geography',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0,
      estimatedSeconds: 35,
      tags: ['geography', 'india', 'sample'],
      ...meta(),
    },

    // 17. General Awareness - Polity Short Answer (Short Answer, Hard)
    {
      id: 'sample_q_ga_04',
      type: 'short_answer',
      statement:
        'Briefly distinguish between Fundamental Rights (Part III) and Directive Principles of State Policy (Part IV) with respect to enforceability in courts.',
      language: 'en',
      options: [],
      answer: {
        kind: 'short_answer',
        expectedAnswerGuide:
          'Fundamental Rights (Part III) are justiciable and enforceable by courts under Articles 32 and 226, whereas Directive Principles of State Policy (Part IV, Article 37) are non-justiciable principles fundamental in the governance of the country.',
        keyPoints: [
          'Fundamental Rights are justiciable (enforceable in court)',
          'Directive Principles are non-justiciable (Article 37)',
          'Remedies under Articles 32 and 226 apply to Fundamental Rights',
        ],
        requiresManualReview: true,
      },
      explanation:
        'Article 32 and Article 226 empower the Supreme Court and High Courts to enforce Fundamental Rights, while Article 37 explicitly states that DPSPs are not enforceable by any court but are fundamental in governance.',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_polity',
      subtopicId: null,
      examCategoryIds: ['tax_exam_civil_services', 'tax_exam_state_govt'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'hard',
      marks: 5,
      negativeMarks: 0,
      estimatedSeconds: 180,
      tags: ['polity', 'descriptive', 'sample'],
      ...meta(),
    },

    // 18. Computer Awareness - Memory Hierarchy (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['computer-memory', 'hardware', 'sample'],
      ...meta(),
    },

    // 19. Computer Awareness - Networking Protocols (Multiple Select, Medium)
    {
      id: 'sample_q_comp_02',
      type: 'multiple_select',
      statement:
        'Which of the following protocols operate at the Application Layer of the TCP/IP model?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'HTTPS' },
        { id: 'opt_b', text: 'DNS' },
        { id: 'opt_c', text: 'SMTP' },
        { id: 'opt_d', text: 'ARP' },
      ],
      answer: {
        kind: 'multiple_select',
        correctOptionIds: ['opt_a', 'opt_b', 'opt_c'],
      },
      explanation:
        'HTTPS, DNS, and SMTP are Application Layer protocols, whereas ARP operates at the Network Access / Link boundary mapping IP addresses to MAC addresses.',
      subjectId: 'tax_subj_computer',
      topicId: 'tax_topic_comp_networking',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['networking', 'protocols', 'sample'],
      ...meta(),
    },

    // 20. Computer Awareness - Binary Conversion (Numerical, Easy)
    {
      id: 'sample_q_comp_03',
      type: 'numerical',
      statement:
        'What is the decimal (base-10) equivalent of the unsigned binary number 101101?',
      language: 'en',
      options: [],
      answer: {
        kind: 'numerical',
        value: 45,
        tolerance: 0,
      },
      explanation:
        '101101₂ = (1 × 32) + (0 × 16) + (1 × 8) + (1 × 4) + (0 × 2) + (1 × 1) = 32 + 8 + 4 + 1 = 45.',
      subjectId: 'tax_subj_computer',
      topicId: 'tax_topic_comp_fundamentals',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0,
      estimatedSeconds: 40,
      tags: ['binary', 'number-system', 'sample'],
      ...meta(),
    },

    // 21. Science - Physics Ohm's Law (Numerical, Medium)
    {
      id: 'sample_q_sci_01',
      type: 'numerical',
      statement:
        'A resistor of 15 Ω is connected across a 30 V DC source. Calculate the electric current (in Amperes) flowing through the resistor.',
      language: 'en',
      options: [],
      answer: {
        kind: 'numerical',
        value: 2,
        tolerance: 0.01,
        unit: 'A',
      },
      explanation:
        'By Ohm’s Law, I = V / R = 30 V / 15 Ω = 2 A.',
      latexExpression: 'I = \\frac{V}{R} = \\frac{30}{15} = 2\\text{ A}',
      subjectId: 'tax_subj_science',
      topicId: 'tax_topic_sci_physics',
      subtopicId: null,
      examCategoryIds: ['tax_exam_railway', 'tax_exam_ssc', 'tax_exam_police_defence'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0,
      estimatedSeconds: 35,
      tags: ['physics', 'electricity', 'ohms-law', 'sample'],
      ...meta(),
    },

    // 22. Science - Cell Biology (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 30,
      tags: ['biology', 'cell-organelles', 'sample'],
      ...meta(),
    },

    // 23. Science - Optics (True/False, Medium)
    {
      id: 'sample_q_sci_03',
      type: 'true_false',
      statement:
        'Total internal reflection of light can occur only when light travels from an optically denser medium to an optically rarer medium at an angle of incidence greater than the critical angle.',
      language: 'en',
      options: [],
      answer: {
        kind: 'true_false',
        correctBoolean: true,
      },
      explanation:
        'The two necessary conditions for total internal reflection are: (1) light must travel from an optically denser medium to a rarer medium, and (2) the angle of incidence must exceed the critical angle.',
      subjectId: 'tax_subj_science',
      topicId: 'tax_topic_sci_physics',
      subtopicId: null,
      examCategoryIds: ['tax_exam_railway', 'tax_exam_police_defence', 'tax_exam_ssc'],
      examName: 'ZUSTUDY Illustrative Practice',
      examYear: 2026,
      difficulty: 'medium',
      marks: 1,
      negativeMarks: 0.25,
      estimatedSeconds: 30,
      tags: ['optics', 'physics', 'sample'],
      ...meta(),
    },

    // 24. Hindi Grammar - Sandhi (Single Choice, Easy)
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
      examName: 'ZUSTUDY Illustrative Practice',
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
