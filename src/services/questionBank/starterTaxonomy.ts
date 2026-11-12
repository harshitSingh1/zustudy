import {
  APPROVED_SUBJECT_CODE_BY_ID,
  APPROVED_TOPIC_CODE_BY_ID,
  APPROVED_TOPIC_DISPLAY_ORDER_BY_ID,
  PK_TOPIC_EXAM_STREAM_MAP,
  enrichStarterTopicLearningContent,
} from '@/services/questionBank/approvedCurriculum';
import type {
  TaxonomyExamRecord,
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
  TopicLearningContent,
} from '@/types/domain';

const SEED_TIMESTAMP = '2026-01-15T08:00:00.000Z';

export const STARTER_TAXONOMY_SUBJECTS: TaxonomySubjectRecord[] = [
  {
    id: 'tax_subj_mathematics',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_mathematics,
    slug: 'mathematics',
    name: 'Mathematics & Quantitative Aptitude',
    nameHi: 'गणित एवं मात्रात्मक अभियोग्यता',
    category: 'competitive',
    colorKey: 'sky',
    iconKey: 'Calculator',
    description:
      'Arithmetic, algebra, geometry, mensuration, trigonometry, and data interpretation for competitive exams.',
    mappedStudentSubjectKeys: [
      'mathematics',
      'quantitative_aptitude',
      'math',
      'quant',
      'sub_quant',
    ],
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_reasoning',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_reasoning,
    slug: 'reasoning',
    name: 'Logical & Analytical Reasoning',
    nameHi: 'तार्किक एवं विश्लेषणात्मक क्षमता',
    category: 'competitive',
    colorKey: 'violet',
    iconKey: 'Brain',
    description:
      'Text-based verbal, analytical, and logical deduction reasoning, puzzles, seating arrangement, and syllogism.',
    mappedStudentSubjectKeys: [
      'verbal_reasoning',
      'reasoning',
      'logical_reasoning',
      'general_intelligence',
      'sub_verbal_reasoning',
    ],
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_english',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_english,
    slug: 'english',
    name: 'English Language & Comprehension',
    nameHi: 'अंग्रेज़ी भाषा एवं बोधगम्यता',
    category: 'competitive',
    colorKey: 'rose',
    iconKey: 'BookOpen',
    description:
      'Grammar, vocabulary, error detection, sentence improvement, idioms, and reading comprehension.',
    mappedStudentSubjectKeys: [
      'english',
      'english_language',
      'verbal_ability',
      'sub_english',
    ],
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_general_awareness',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_general_awareness,
    slug: 'general-awareness',
    name: 'General Awareness & GK',
    nameHi: 'सामान्य जागरूकता एवं सामान्य ज्ञान',
    category: 'competitive',
    colorKey: 'amber',
    iconKey: 'Globe',
    description:
      'Indian polity, history, geography, economy, static GK, and financial awareness.',
    mappedStudentSubjectKeys: [
      'general_awareness',
      'general_knowledge',
      'gk',
      'gs',
      'sub_general_awareness',
    ],
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_professional_knowledge',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_professional_knowledge,
    slug: 'professional-knowledge',
    name: 'Professional Knowledge',
    nameHi: 'व्यावसायिक ज्ञान (IT Officer)',
    category: 'competitive',
    colorKey: 'mint',
    iconKey: 'Briefcase',
    description:
      'IT Officer & Specialist Officer technical syllabus: DBMS, Software Engineering, Data Structures, Operating Systems, and Computer Networks.',
    mappedStudentSubjectKeys: [
      'professional_knowledge',
      'sub_professional_knowledge',
    ],
    displayOrder: 5,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_speed_maths',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_speed_maths,
    slug: 'speed-maths',
    name: 'Speed Maths',
    nameHi: 'स्पीड मैथ्स एवं त्वरित गणना',
    category: 'competitive',
    colorKey: 'amber',
    iconKey: 'Zap',
    description:
      'Rapid simplification, approximation, missing/wrong number series, quadratic comparisons, and mental calculation.',
    mappedStudentSubjectKeys: ['speed_maths', 'sub_speed_maths'],
    displayOrder: 6,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_computer',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_computer,
    slug: 'computer-awareness',
    name: 'Computer Knowledge',
    nameHi: 'कंप्यूटर ज्ञान एवं जागरूकता',
    category: 'competitive',
    colorKey: 'sky',
    iconKey: 'Laptop',
    description:
      'Computer architecture, memory hierarchy, operating systems, networking, MS Office shortcuts, and emerging digital tech.',
    mappedStudentSubjectKeys: [
      'computer_knowledge',
      'computer_awareness',
      'computer_science',
      'computers',
      'sub_computer_knowledge',
    ],
    displayOrder: 7,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_science',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_science,
    slug: 'science',
    name: 'General Science (Physics, Chemistry, Biology)',
    nameHi: 'सामान्य विज्ञान (भौतिकी, रसायन, जीव विज्ञान)',
    category: 'competitive',
    colorKey: 'rose',
    iconKey: 'Atom',
    description:
      'Fundamental principles of physics, chemistry, and life sciences.',
    mappedStudentSubjectKeys: [
      'science',
      'general_science',
      'physics',
      'chemistry',
      'biology',
    ],
    displayOrder: 8,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subj_hindi',
    subjectCode: APPROVED_SUBJECT_CODE_BY_ID.tax_subj_hindi,
    slug: 'hindi',
    name: 'General Hindi (सामान्य हिंदी)',
    nameHi: 'सामान्य हिंदी व्याकरण एवं साहित्य',
    category: 'competitive',
    colorKey: 'amber',
    iconKey: 'Languages',
    description:
      'Hindi grammar, sandhi, samas, idioms, synonyms, and comprehension.',
    mappedStudentSubjectKeys: ['hindi', 'general_hindi'],
    displayOrder: 9,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

function buildLearningContent(
  input: Omit<TopicLearningContent, 'status' | 'version' | 'updatedAt' | 'authorName'>,
): TopicLearningContent {
  return {
    ...input,
    status: 'published',
    version: 1,
    authorName: 'ZUSTUDY Academic Board',
    updatedAt: SEED_TIMESTAMP,
  };
}

const RAW_STARTER_TOPICS: Array<Omit<TaxonomyTopicRecord, 'topicCode'>> = [
  // ============================================================================
  // 1. QUANTITATIVE APTITUDE (tax_subj_mathematics)
  // Chapters: Arithmetic, Algebra, Geometry and Mensuration, Trigonometry, Data Interpretation
  // ============================================================================
  {
    id: 'tax_topic_math_number_system',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'number-system',
    name: 'Number System',
    nameHi: 'संख्या पद्धति',
    description:
      'Classification of numbers, divisibility rules, unit digit cyclicity, remainders, and factor theorems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services', 'tax_exam_state_govt'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Number System forms the bedrock of Quantitative Aptitude across SSC, Railway, CDS, and CSAT examinations. Questions test number classification, divisibility rules, cyclicity of unit digits, remainder theorems, and factor counting.',
      introductionHi:
        'संख्या पद्धति (Number System) SSC, रेलवे, CDS और CSAT परीक्षाओं में मात्रात्मक अभियोग्यता का आधार है। इसमें विभाज्यता नियम, इकाई अंक की चक्रीयता, शेषफल प्रमेय और गुणनखंडों की संख्या से प्रश्न पूछे जाते हैं।',
      coreConcepts: [
        'Natural, Whole, Integers, Rational, Irrational, Prime, Co-prime, and Twin Prime numbers.',
        'Divisibility rules for 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 72, 88, and 99.',
        'Unit digit cyclicity: Digits 0, 1, 5, 6 have cyclicity 1; digits 4, 9 have cyclicity 2; digits 2, 3, 7, 8 have cyclicity 4.',
        'Prime factorization: If N = p₁ᵃ × p₂ᵇ × p₃ᶜ, total factors = (a + 1)(b + 1)(c + 1).',
      ],
      coreConceptsHi: [
        'प्राकृत, पूर्ण, पूर्णांक, परिमेय, अपरिमेय, अभाज्य और सह-अभाज्य संख्याएँ।',
        '2, 3, 4, 5, 6, 8, 9, 11, 72, 88 और 99 के विभाज्यता नियम।',
        'इकाई अंक की चक्रीयता: 0, 1, 5, 6 के लिए 1; 4, 9 के लिए 2; और 2, 3, 7, 8 के लिए 4।',
      ],
      formulas: [
        {
          id: 'ns_f1',
          title: 'Division Algorithm',
          titleHi: 'विभाजन एल्गोरिथ्म',
          expression: 'Dividend = (Divisor × Quotient) + Remainder',
          note: '0 ≤ Remainder < Divisor',
        },
        {
          id: 'ns_f2',
          title: 'Total Number of Factors',
          titleHi: 'कुल गुणनखंडों की संख्या',
          expression: 'N = p^a × q^b × r^c  ⇒  Factors = (a + 1)(b + 1)(c + 1)',
          note: 'Where p, q, r are distinct prime factors.',
        },
        {
          id: 'ns_f3',
          title: 'Euler / Fermat Remainder Theorem',
          titleHi: 'फ़र्मा का शेषफल प्रमेय',
          expression: 'a^(p - 1) ≡ 1 (mod p)',
          note: 'Valid when p is prime and gcd(a, p) = 1.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'ns_t1',
          title: 'Composite Divisibility Split (72 & 88)',
          titleHi: '72 और 88 की विभाज्यता ट्रिक',
          rule: 'To check divisibility by 72, test co-prime factors 8 (last 3 digits) and 9 (digital sum). For 88, test 8 and 11.',
          category: 'shortcut',
        },
        {
          id: 'ns_t2',
          title: 'Trailing Zeros in n!',
          titleHi: 'n! के अंत में शून्यों की संख्या',
          rule: 'Divide n successively by powers of 5: ⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ + ...',
          category: 'shortcut',
        },
        {
          id: 'ns_t3',
          title: 'Exponent Remainder 0 Trap',
          titleHi: 'घात को 4 से भाग देने पर शेषफल 0 का नियम',
          rule: 'When finding unit digit of a^n and n mod 4 = 0, always use power 4 (a⁴), never power 0!',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Treating 1 as a prime number (1 is neither prime nor composite; 2 is the smallest and only even prime).',
        'Splitting a composite divisor into non-coprime factors (e.g., splitting 12 into 2 and 6 instead of 3 and 4).',
      ],
      solvedExamples: [
        {
          id: 'ns_ex1',
          question: 'Find the total number of factors of 360.',
          solution:
            'Prime factorization of 360 = 2³ × 3² × 5¹. Total factors = (3 + 1)(2 + 1)(1 + 1) = 4 × 3 × 2 = 24.',
        },
        {
          id: 'ns_ex2',
          question: 'If the 7-digit number 54x29y6 is divisible by 72, find (2x + 3y) for maximum y.',
          solution:
            'For divisibility by 8, 9y6 must be divisible by 8. Maximum single-digit y = 7 (976 ÷ 8 = 122). For divisibility by 9, sum of digits 5+4+x+2+9+7+6 = 33 + x must be a multiple of 9 ⇒ x = 3. Thus 2(3) + 3(7) = 27.',
        },
      ],
      importantFacts: [
        'There are 25 prime numbers between 1 and 100 (15 between 1–50 and 10 between 51–100).',
        '(aⁿ + bⁿ) is always divisible by (a + b) when n is odd.',
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_subtopic_math_divisibility',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: 'tax_topic_math_number_system',
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'divisibility-and-remainders',
    name: 'Divisibility Rules & Remainders',
    nameHi: 'विभाज्यता नियम एवं शेषफल',
    description: 'Divisibility tests, modular arithmetic, and cyclic remainder theorems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_civil_services'],
    difficulty: 'medium',
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_simplification',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'simplification',
    name: 'Simplification',
    nameHi: 'सरलीकरण',
    description: 'VBODMAS rule, surds and indices, continued fractions, and algebraic simplification.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Simplification tests speed and accuracy in evaluating arithmetic expressions using VBODMAS, laws of indices, surds, and algebraic identities.',
      coreConcepts: [
        'Order of operations: Vinculum (Bar) → Brackets (), {}, [] → Of → Division → Multiplication → Addition → Subtraction.',
        'Direct application of algebraic identities such as a² - b² = (a - b)(a + b) and a³ ± b³ to eliminate long multiplication.',
        'Rationalization of surds by multiplying numerator and denominator with the conjugate.',
      ],
      formulas: [
        {
          id: 'simp_f1',
          title: 'Difference of Squares',
          expression: 'a² - b² = (a - b)(a + b)',
          note: 'Eliminates squaring large numbers.',
        },
        {
          id: 'simp_f2',
          title: 'Sum & Difference of Cubes',
          expression: '(a³ + b³) / (a² - ab + b²) = a + b',
          note: 'Frequently asked pattern in SSC decimal simplification.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'simp_t1',
          title: 'Digital Sum (Casting Out Nines)',
          rule: 'The digital root (sum of digits modulo 9) of LHS must equal the digital root of the correct option when options have distinct digital sums.',
          category: 'shortcut',
        },
        {
          id: 'simp_t2',
          title: '"Of" Before Division Rule',
          rule: 'In expressions like 24 ÷ 4 of 2, always evaluate "4 of 2 = 8" BEFORE dividing: 24 ÷ 8 = 3 (not 12).',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Evaluating division before "of" in BODMAS expressions.',
        'Ignoring the vinculum (bar bracket) over negative terms.',
      ],
      solvedExamples: [
        {
          id: 'simp_ex1',
          question: 'Evaluate: (0.73³ + 0.27³) / (0.73² - 0.73 × 0.27 + 0.27²)',
          solution:
            'Using (a³ + b³)/(a² - ab + b²) = a + b, the expression simplifies directly to 0.73 + 0.27 = 1.',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_lcm_hcf',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'lcm-and-hcf',
    name: 'LCM and HCF',
    nameHi: 'लघुत्तम समापवर्त्य एवं महत्तम समापवर्तक',
    description: 'Prime factorization, division method, fractions LCM/HCF, and remainder-based divisor problems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'LCM (Least Common Multiple) and HCF (Highest Common Factor) are essential for solving synchronization, bell-tolling, tiling, and remainder problems in competitive exams.',
      coreConcepts: [
        'Product of two numbers = HCF × LCM.',
        'If two numbers have HCF = h, they can be represented as hx and hy where x and y are co-prime (gcd(x, y) = 1).',
        'LCM of fractions = LCM(Numerators) / HCF(Denominators).',
      ],
      formulas: [
        {
          id: 'lcm_f1',
          title: 'Product-HCF-LCM Relation',
          expression: 'A × B = HCF(A, B) × LCM(A, B)',
          note: 'Strictly valid for two positive numbers A and B.',
        },
        {
          id: 'lcm_f2',
          title: 'HCF & LCM of Fractions',
          expression: 'LCM = LCM(Num) / HCF(Den)  |  HCF = HCF(Num) / LCM(Den)',
          note: 'Always reduce fractions to simplest form first.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'lcm_t1',
          title: 'Difference Method for HCF',
          rule: 'The HCF of two or more numbers always divides the minimum difference between any pair of those numbers.',
          category: 'shortcut',
        },
        {
          id: 'lcm_t2',
          title: 'Constant Remainder Case',
          rule: 'Smallest number divisible by x, y, z leaving same remainder r in each case = k × LCM(x, y, z) + r.',
          category: 'rule',
        },
      ],
      commonMistakes: [
        'Applying Product = HCF × LCM directly to three numbers (it only holds for two numbers).',
        'Counting non-coprime pairs (x, y) when solving hx + hy = Sum.',
      ],
      solvedExamples: [
        {
          id: 'lcm_ex1',
          question: 'The HCF and LCM of two numbers are 12 and 144. If one number is 36, find the other.',
          solution: 'Other number = (HCF × LCM) / First Number = (12 × 144) / 36 = 48.',
        },
      ],
    }),
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_fractions_decimals',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'fractions-and-decimals',
    name: 'Fractions and Decimals',
    nameHi: 'भिन्न एवं दशमलव',
    description: 'Proper/improper fractions, recurring decimals (vulgar fractions), and fraction comparison.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_banking'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Fractions and Decimals covers conversion of recurring decimals into p/q form, comparison of fractions, and ladder/continued fractions.',
      coreConcepts: [
        'Pure recurring decimal: 0.ababab... = ab / 99.',
        'Mixed recurring decimal: 0.abcbc... = (abc - a) / 990.',
        'Cross-multiplication and constant difference rules for comparing multiple fractions rapidly.',
      ],
      formulas: [
        {
          id: 'frac_f1',
          title: 'Recurring Decimal to Fraction',
          expression: '0.a(bc)̅ = (abc - a) / 990',
          note: 'Put as many 9s as repeating digits, followed by as many 0s as non-repeating decimal digits.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'frac_t1',
          title: 'Constant Gap Fraction Comparison',
          rule: 'For proper fractions (Numerator < Denominator) having the same difference (Den - Num), the fraction with the largest numerator is the largest!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to subtract the non-repeating part in mixed recurring decimals.',
      ],
      solvedExamples: [
        {
          id: 'frac_ex1',
          question: 'Express 0.4777... (0.47̅) as a vulgar fraction.',
          solution: '0.47̅ = (47 - 4) / 90 = 43 / 90.',
        },
      ],
    }),
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_percentage',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'percentage',
    name: 'Percentage',
    nameHi: 'प्रतिशतता',
    description: 'Fractional equivalents, successive percentage change, price-consumption, and election problems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway', 'tax_exam_civil_services'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Percentage is the core arithmetic engine connecting Profit & Loss, SI/CI, and Data Interpretation. Mastering fraction-to-percentage tables cuts calculation time by 60%.',
      coreConcepts: [
        'Standard fraction conversions: 1/6 = 16.66%, 1/7 = 14.28%, 1/8 = 12.5%, 1/9 = 11.11%, 1/11 = 9.09%, 1/12 = 8.33%.',
        'Product constancy: Expenditure = Price × Consumption. When Expenditure is constant, Price and Consumption are inversely proportional.',
        'Successive percentage change and population depreciation/growth.',
      ],
      formulas: [
        {
          id: 'pct_f1',
          title: 'Net Successive Change',
          expression: 'Net % = x + y + (x × y) / 100',
          note: 'Use negative sign for percentage decrease.',
        },
        {
          id: 'pct_f2',
          title: 'Consumption Reduction for Constant Expenditure',
          expression: 'Reduction % = [R / (100 + R)] × 100%',
          note: 'When price rises by R%.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'pct_t1',
          title: 'A% of B = B% of A Symmetry',
          rule: 'To compute 36% of 250, swap to 250% of 36 = 2.5 × 36 = 90 instantly.',
          category: 'shortcut',
        },
        {
          id: 'pct_t2',
          title: 'Equal Increase & Decrease Trap',
          rule: 'Increasing a value by x% and then decreasing by x% ALWAYS results in a net decrease of (x² / 100)%, never 0%.',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Using the final value instead of the initial value in the denominator when computing percentage change.',
      ],
      solvedExamples: [
        {
          id: 'pct_ex1',
          question: 'If the price of sugar increases by 25%, by what percent must a household reduce consumption to keep expenditure unchanged?',
          solution: 'Price rises by 1/4 (from 4 to 5). Consumption must change from 5 to 4 ⇒ Reduction = (1/5) × 100 = 20%.',
        },
      ],
    }),
    displayOrder: 5,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_ratio',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'ratio-and-proportion',
    name: 'Ratio and Proportion',
    nameHi: 'अनुपात एवं समानुपात',
    description: 'Merged ratios, fourth/mean/third proportion, componendo-dividendo, and income-expenditure ratios.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway', 'tax_exam_state_govt'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Ratio and Proportion provides equation-free scaling methods used across Ages, Partnership, Mixture, and Time-Speed-Distance problems.',
      coreConcepts: [
        'Combining chained ratios A:B and B:C by equalizing the common bridge variable B.',
        'Mean Proportional between a and b is √(ab); Third Proportional to a and b is b²/a; Fourth Proportional to a, b, c is (b×c)/a.',
        'Componendo and Dividendo: If a/b = c/d, then (a+b)/(a-b) = (c+d)/(c-d).',
      ],
      formulas: [
        {
          id: 'rat_f1',
          title: 'Mean, Third & Fourth Proportional',
          expression: 'Mean = √(ab)  |  Third = b² / a  |  Fourth = (b × c) / a',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rat_t1',
          title: 'Cross-Product Method for Income & Savings',
          rule: 'When two quantities in ratio a:b each change by k1 and k2 to become c:d, 1 unit = |ad - bc| gap mapped to |c·k2 - d·k1|.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Comparing ratios with different units without converting to a common unit first.',
      ],
      solvedExamples: [
        {
          id: 'rat_ex1',
          question: 'Find the mean proportional between 16 and 36.',
          solution: 'Mean proportional = √(16 × 36) = 4 × 6 = 24.',
        },
      ],
    }),
    displayOrder: 6,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_average',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'average',
    name: 'Average',
    nameHi: 'औसत',
    description: 'Deviation method, weighted averages, replacement of members, and batting/bowling averages.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Average represents the central value of a dataset. Using the Assumed Mean (Deviation) method eliminates bulky multiplication in exam halls.',
      coreConcepts: [
        'Average = Sum of observations / Number of observations.',
        'For any arithmetic progression (AP) or consecutive numbers, Average = (First term + Last term) / 2 = Middle term.',
        'Replacement rule: New Member Value = Outgoing Member Value ± (Total Members × Change in Average).',
      ],
      formulas: [
        {
          id: 'avg_f1',
          title: 'Member Replacement Formula',
          expression: 'New Value = Old Value + N × (Δ Average)',
          note: 'Use + if average increases, - if average decreases.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'avg_t1',
          title: 'Zero Net Deviation Shortcut',
          rule: 'Assume a convenient base average A. Compute signed deviations (xᵢ - A). Actual Average = A + (Σ Deviations / N).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Averaging two speeds directly as (S1 + S2)/2 when distance is constant (use harmonic mean 2·S1·S2/(S1+S2) instead).',
      ],
      solvedExamples: [
        {
          id: 'avg_ex1',
          question: 'The average weight of 15 students increases by 1.5 kg when a student weighing 48 kg is replaced by a new student. Find the weight of the new student.',
          solution: 'New Weight = 48 + (15 × 1.5) = 48 + 22.5 = 70.5 kg.',
        },
      ],
    }),
    displayOrder: 7,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_profit_loss',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'profit-and-loss',
    name: 'Profit and Loss',
    nameHi: 'लाभ और हानि',
    description: 'Cost price, selling price, marked price, successive discounts, and dishonest dealer problems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Profit, Loss, and Discount is one of the highest-weightage arithmetic topics in SSC CGL and Banking exams, linking CP, SP, and MP.',
      coreConcepts: [
        'Profit % and Loss % are always calculated on Cost Price (CP) unless explicitly stated otherwise.',
        'Discount % is always calculated on Marked Price (MP).',
        'Ratio of CP to MP: CP / MP = (100 - Discount%) / (100 + Profit%).',
      ],
      formulas: [
        {
          id: 'pl_f1',
          title: 'Direct CP to MP Ratio',
          expression: 'CP : MP = (100 - Discount%) : (100 + Profit%)',
          note: 'Most powerful 5-second identity in SSC & Banking exams.',
        },
        {
          id: 'pl_f2',
          title: 'Equivalent Single Discount',
          expression: 'D_eq = d₁ + d₂ - (d₁ × d₂) / 100',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'pl_t1',
          title: 'Same SP with +x% Profit and -x% Loss',
          rule: 'When two items are sold at the SAME Selling Price, one at x% profit and the other at x% loss, there is ALWAYS an overall loss of (x² / 100)%.',
          category: 'shortcut',
        },
        {
          id: 'pl_t2',
          title: 'Dishonest Dealer Multiplier',
          rule: 'Write CP : SP for each step (e.g., 10% markup → 10:11; 800g instead of 1000g → 8:10) and multiply the ratios vertically.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Applying the (x²/100)% loss formula when Cost Prices (CP) are equal instead of Selling Prices (when CPs are equal, net profit/loss is 0%).',
      ],
      solvedExamples: [
        {
          id: 'pl_ex1',
          question: 'A shopkeeper allows a 20% discount on the marked price and still gains 12%. Find the ratio of Cost Price to Marked Price.',
          solution: 'CP : MP = (100 - 20) : (100 + 12) = 80 : 112 = 5 : 7.',
        },
      ],
    }),
    displayOrder: 8,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_si_ci',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'simple-and-compound-interest',
    name: 'Simple and Compound Interest',
    nameHi: 'साधारण एवं चक्रवृद्धि ब्याज',
    description: 'Simple interest, compound interest, half-yearly/quarterly compounding, SI-CI difference, and installments.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Simple and Compound Interest tests linear vs exponential growth of money, 2-year and 3-year SI-CI difference formulas, and equal installment problems.',
      coreConcepts: [
        'Simple Interest remains constant every year; Compound Interest earns interest on previous interest.',
        'For 2 years at R% p.a., Effective CI% = 2R + (R² / 100).',
        'Tree / Ratio method for 2-year (2 : 1) and 3-year (3 : 3 : 1) compound interest.',
      ],
      formulas: [
        {
          id: 'sici_f1',
          title: '2-Year CI - SI Difference',
          expression: 'CI₂ - SI₂ = P × (R / 100)²',
        },
        {
          id: 'sici_f2',
          title: '3-Year CI - SI Difference',
          expression: 'CI₃ - SI₃ = P × (R / 100)² × [(300 + R) / 100]',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'sici_t1',
          title: '3:3:1 Golden Ratio for 3-Year CI',
          rule: 'Calculate 1st year interest I₁ = P×R%, then I₂ = I₁×R%, and I₃ = I₂×R%. Total 3-yr CI = 3·I₁ + 3·I₂ + 1·I₃.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to halve the rate (R/2) and double the time periods (2T) in half-yearly compounding.',
      ],
      solvedExamples: [
        {
          id: 'sici_ex1',
          question: 'Find the difference between CI and SI on ₹15,000 for 2 years at 8% per annum.',
          solution: 'Difference = 15000 × (8/100)² = 15000 × (64/10000) = ₹96.',
        },
      ],
    }),
    displayOrder: 9,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_time_work',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'time-and-work',
    name: 'Time and Work',
    nameHi: 'समय और कार्य',
    description: 'LCM total-work method, efficiency ratios, alternate day work, MDH chain rule, and wages.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Time and Work problems become effortless when fractions are replaced by the Total Work = LCM(Days) method.',
      coreConcepts: [
        'Total Work = Efficiency (units/day) × Time (days).',
        'Efficiency is inversely proportional to the time taken when work is constant.',
        'Wages are distributed strictly in the ratio of total work done by each individual.',
      ],
      formulas: [
        {
          id: 'tw_f1',
          title: 'MDH Chain Rule',
          expression: '(M₁ × D₁ × H₁) / W₁ = (M₂ × D₂ × H₂) / W₂',
        },
        {
          id: 'tw_f2',
          title: 'Extra Time Over Combined Time (A+B)',
          expression: 'Time(A + B) = √(a × b)',
          note: 'When A takes "a" days more than (A+B) and B takes "b" days more than (A+B).',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'tw_t1',
          title: 'Leaving Before Completion Trick',
          rule: 'If a worker leaves "k" days before work completion, ADD their k days of work to Total Work and divide by the combined efficiency of all workers!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Dividing total work directly by 2-day cycle work in alternate-day problems when negative/odd remainder units exist at the end.',
      ],
      solvedExamples: [
        {
          id: 'tw_ex1',
          question: 'A can finish a job in 15 days and B in 20 days. In how many days will they finish it working together?',
          solution: 'Total Work = LCM(15, 20) = 60 units. Efficiency of A = 4 u/day, B = 3 u/day. Combined time = 60 / (4 + 3) = 60/7 = 8(4/7) days.',
        },
      ],
    }),
    displayOrder: 10,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_pipes_cisterns',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'pipes-and-cisterns',
    name: 'Pipes and Cisterns',
    nameHi: 'पाइप एवं टंकी',
    description: 'Inlet and outlet pipes, negative efficiency leaks, and alternate pipe opening.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_banking'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Pipes and Cisterns applies the exact LCM efficiency principles of Time and Work, with outlet/leak pipes carrying negative efficiency.',
      coreConcepts: [
        'Inlet pipe has positive efficiency (+u/hr); Outlet or leak pipe has negative efficiency (-v/hr).',
        'Net filling rate = Σ(Inlet efficiencies) - Σ(Outlet efficiencies).',
      ],
      formulas: [
        {
          id: 'pc_f1',
          title: 'One Inlet (x hrs) and One Outlet (y hrs)',
          expression: 'Net Time = (x × y) / (y - x)',
          note: 'Tank fills when y > x; empties when x > y.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'pc_t1',
          title: 'Monkey Climb / Alternating Inlet-Outlet Trap',
          rule: 'In alternating inlet (+a) and outlet (-b) problems, first subtract the final positive fill (+a) from total tank capacity before dividing by 2-hour cycle work!',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Not reserving the last positive inlet turn in alternating inlet/outlet pipe problems.',
      ],
      solvedExamples: [
        {
          id: 'pc_ex1',
          question: 'Pipe A fills a tank in 10 hours, but due to a leak at the bottom it takes 15 hours. How long will the leak take to empty the full tank?',
          solution: 'Total capacity = LCM(10, 15) = 30 units. Efficiency of A = +3, Eff(A - Leak) = +2 ⇒ Leak efficiency = 1 unit/hr. Time to empty = 30 / 1 = 30 hours.',
        },
      ],
    }),
    displayOrder: 11,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_time_speed_distance',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'time-speed-and-distance',
    name: 'Time, Speed and Distance',
    nameHi: 'समय, चाल और दूरी',
    description: 'Relative speed, average speed, late/early office arrival, trains, and circular races.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Time, Speed and Distance covers unit conversion, proportionality when D, S, or T is constant, relative motion, and train crossing problems.',
      coreConcepts: [
        'Distance = Speed × Time. 1 km/h = 5/18 m/s and 1 m/s = 18/5 km/h.',
        'Relative speed in opposite directions = S₁ + S₂; in same direction = |S₁ - S₂|.',
        'Train crossing a platform/bridge of length L_p covers total distance (L_train + L_p).',
      ],
      formulas: [
        {
          id: 'tsd_f1',
          title: 'Early / Late Arrival Distance Formula',
          expression: 'D = [S₁ × S₂ / |S₁ - S₂|] × (Δt in hours)',
        },
        {
          id: 'tsd_f2',
          title: 'After-Meeting Time Ratio (Radha-Shyam Rule)',
          expression: 'S₁ / S₂ = √(t₂ / t₁)',
          note: 'Where t₁ and t₂ are times taken to reach destinations AFTER meeting.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'tsd_t1',
          title: '5/18 vs 18/5 Memory Hook',
          rule: 'Going from Big unit (km/h) to Small unit (m/s) → multiply by Small numerator (5/18). Small to Big → multiply by Big numerator (18/5).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to convert time difference Δt from minutes to hours (divide by 60) in the early/late formula.',
      ],
      solvedExamples: [
        {
          id: 'tsd_ex1',
          question: 'Walking at 4 km/h a student is 10 min late; walking at 5 km/h they arrive 5 min early. Find the distance to school.',
          solution: 'Δt = 10 + 5 = 15 min = 15/60 hr = 1/4 hr. Distance = [(4 × 5) / (5 - 4)] × (1/4) = 20 × 1/4 = 5 km.',
        },
      ],
    }),
    displayOrder: 12,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_boats_streams',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'boats-and-streams',
    name: 'Boats and Streams',
    nameHi: 'नाव एवं धारा',
    description: 'Downstream and upstream speed, still water speed, stream current, and round-trip river problems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Boats and Streams is a specialized application of relative speed where water current aids motion downstream and opposes motion upstream.',
      coreConcepts: [
        'Downstream Speed (D) = Boat speed in still water (B) + Stream speed (S).',
        'Upstream Speed (U) = Boat speed in still water (B) - Stream speed (S).',
      ],
      formulas: [
        {
          id: 'bs_f1',
          title: 'Boat & Stream Speed Recovery',
          expression: 'B = (D + U) / 2  |  S = (D - U) / 2',
        },
        {
          id: 'bs_f2',
          title: 'Round Trip Distance with Total Time T',
          expression: 'Distance = T × (B² - S²) / (2B)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'bs_t1',
          title: 'Time Ratio to Speed Ratio Conversion',
          rule: 'If upstream time is k times downstream time for the same distance, then B : S = (k + 1) : (k - 1) immediately via Componendo-Dividendo!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Adding stream speed instead of subtracting when moving upstream.',
      ],
      solvedExamples: [
        {
          id: 'bs_ex1',
          question: 'A boat takes thrice as long to row upstream as to row downstream the same distance. If still water speed is 12 km/h, find stream speed.',
          solution: 'Here k = 3, so B : S = (3 + 1) : (3 - 1) = 4 : 2 = 2 : 1. Since B = 12 km/h, Stream speed S = 6 km/h.',
        },
      ],
    }),
    displayOrder: 13,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_mixture_alligation',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'mixture-and-alligation',
    name: 'Mixture and Alligation',
    nameHi: 'मिश्रण एवं पृथक्करण',
    description: 'Alligation cross rule, weighted mean mixtures, and repeated dilution/replacement.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Alligation is a visual cross-difference technique to find the ratio in which two ingredients at given rates must be mixed to produce a mixture at a desired mean rate.',
      coreConcepts: [
        'Alligation rule: Quantity₁ / Quantity₂ = (C₂ - M) / (M - C₁).',
        'Repeated replacement of liquid from a vessel of volume V.',
      ],
      formulas: [
        {
          id: 'mix_f1',
          title: 'Repeated Replacement Formula',
          expression: 'Final Pure / Initial Pure = (1 - x / V)^n',
          note: 'Where x is replaced volume per operation and n is number of operations.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'mix_t1',
          title: 'Keep Unchanged Component Constant',
          rule: 'When water is added to a milk-water mixture, the absolute quantity of MILK remains unchanged—equate milk ratios before and after!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using Selling Price of the mixture instead of Cost Price in the central mean node of an alligation cross when C₁ and C₂ are Cost Prices.',
      ],
      solvedExamples: [
        {
          id: 'mix_ex1',
          question: 'From 40 litres of pure milk, 4 litres is drawn and replaced with water, and the process is repeated once more. How much milk remains?',
          solution: 'Remaining milk = 40 × (1 - 4/40)² = 40 × (9/10)² = 40 × 81/100 = 32.4 litres.',
        },
      ],
    }),
    displayOrder: 14,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_partnership',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'partnership',
    name: 'Partnership',
    nameHi: 'साझेदारी',
    description: 'Simple and compound partnerships, capital-time product ratios, and working partner commission.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Partnership problems divide business profit in the ratio of Effective Capital (Investment × Duration).',
      coreConcepts: [
        'Profit Share Ratio = (C₁ × T₁) : (C₂ × T₂) : (C₃ × T₃).',
        'Working/Active partner receives a fixed salary or percentage of total profit before the remaining profit is split by capital ratio.',
      ],
      formulas: [
        {
          id: 'part_f1',
          title: 'Profit Distribution Rule',
          expression: 'P₁ : P₂ = (C₁ × T₁) : (C₂ × T₂)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'part_t1',
          title: 'Cancel Common Zeroes First',
          rule: 'Before multiplying Capital × Time, cancel all common factors across C₁, C₂, C₃ and across T₁, T₂, T₃ to keep numbers single-digit.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using "joined after 4 months" as T = 4 instead of T = (12 - 4) = 8 months in a 1-year business.',
      ],
      solvedExamples: [
        {
          id: 'part_ex1',
          question: 'A invests ₹40,000 for 12 months and B joins after 4 months with ₹60,000. Find their profit ratio at the end of the year.',
          solution: 'B stays for 12 - 4 = 8 months. Ratio = (40000 × 12) : (60000 × 8) = (2 × 12) : (3 × 8) = 24 : 24 = 1 : 1.',
        },
      ],
    }),
    displayOrder: 15,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_ages',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Arithmetic',
    chapterNameHi: 'अंकगणित',
    slug: 'problems-on-ages',
    name: 'Problems on Ages',
    nameHi: 'आयु संबंधी प्रश्न',
    description: 'Past, present, and future age ratios, constant age difference, and family average age.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Problems on Ages rely on one fundamental invariant: the difference between the ages of any two people remains constant across all points in time.',
      coreConcepts: [
        'Age gap |A - B| is identical 10 years ago, today, and 15 years hence.',
        'Equalizing horizontal ratio differences eliminates linear equations.',
      ],
      formulas: [
        {
          id: 'age_f1',
          title: 'Ratio Shift Formula',
          expression: 'Equalize (a - b) and (c - d) in ratios a:b and c:d',
          note: 'Once horizontal gaps match, vertical shift directly equals elapsed years.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'age_t1',
          title: 'Multiple of Present Ratio Check',
          rule: 'If present ages of A and B are in ratio 5 : 7, A’s present age MUST be a multiple of 5—check options before solving!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to add k × N (where N is number of family members) when shifting total family age forward by k years.',
      ],
      solvedExamples: [
        {
          id: 'age_ex1',
          question: 'The ratio of ages of A and B today is 3:4, and 8 years hence it will be 5:6. Find A’s present age.',
          solution: 'Vertical shift in both parts is (5-3) = 2 units and (6-4) = 2 units. 2 units = 8 years ⇒ 1 unit = 4 years. A’s present age = 3 × 4 = 12 years.',
        },
      ],
    }),
    displayOrder: 16,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // --- ALGEBRA CHAPTER ---
  {
    id: 'tax_topic_math_algebra',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Algebra',
    chapterNameHi: 'बीजगणित',
    slug: 'algebra',
    name: 'Algebraic Identities',
    nameHi: 'बीजीय सर्वसमिकाएँ',
    description: 'Square and cube identities, x + 1/x ladder powers, and cyclic symmetry.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Algebraic Identities and reciprocal power ladders (x + 1/x = k) constitute 3–4 questions in every SSC CGL, CHSL, and CPO examination.',
      coreConcepts: [
        'Reciprocal power ladder: x + 1/x = k ⇒ x² + 1/x² = k² - 2 and x³ + 1/x³ = k³ - 3k.',
        'Three-variable cubic identity: a³ + b³ + c³ - 3abc = (a + b + c)(a² + b² + c² - ab - bc - ca).',
      ],
      formulas: [
        {
          id: 'alg_f1',
          title: 'Reciprocal Square & Cube Ladder',
          expression: 'If x + 1/x = k  ⇒  x² + 1/x² = k² - 2  |  x³ + 1/x³ = k³ - 3k',
        },
        {
          id: 'alg_f2',
          title: 'Zero-Sum Cubic Condition',
          expression: 'If a + b + c = 0 (or a = b = c)  ⇒  a³ + b³ + c³ = 3abc',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'alg_t1',
          title: 'Special Values of x + 1/x',
          rule: 'If x + 1/x = 2 ⇒ x = 1; If x + 1/x = -2 ⇒ x = -1; If x + 1/x = √3 ⇒ x⁶ = -1; If x + 1/x = 1 ⇒ x³ = -1.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using k³ - 3k when given x - 1/x = k (for x - 1/x = k, x³ - 1/x³ = k³ + 3k).',
      ],
      solvedExamples: [
        {
          id: 'alg_ex1',
          question: 'If x + 1/x = 4, find the value of x³ + 1/x³.',
          solution: 'x³ + 1/x³ = k³ - 3k = 4³ - 3(4) = 64 - 12 = 52.',
        },
      ],
    }),
    displayOrder: 17,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_linear_equations',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Algebra',
    chapterNameHi: 'बीजगणित',
    slug: 'linear-equations',
    name: 'Linear Equations',
    nameHi: 'रैखिक समीकरण',
    description: 'Pair of linear equations in two variables, consistency conditions, and word problems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Linear Equations covers unique, infinite, and no-solution conditions for a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0.',
      coreConcepts: [
        'Unique solution (intersecting lines): a₁/a₂ ≠ b₁/b₂.',
        'No solution (parallel lines): a₁/a₂ = b₁/b₂ ≠ c₁/c₂.',
        'Infinitely many solutions (coincident lines): a₁/a₂ = b₁/b₂ = c₁/c₂.',
      ],
      formulas: [
        {
          id: 'lin_f1',
          title: 'No Solution Condition',
          expression: 'a₁ / a₂ = b₁ / b₂ ≠ c₁ / c₂',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'lin_t1',
          title: 'Swapped Coefficients Addition-Subtraction',
          rule: 'For ax + by = m and bx + ay = n, add once to get (x + y) and subtract once to get (x - y) instead of cross-multiplying!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Not checking whether c₁/c₂ is unequal when solving for k in no-solution problems.',
      ],
      solvedExamples: [
        {
          id: 'lin_ex1',
          question: 'For what value of k do 3x + 2y = 7 and 6x + ky = 11 have no solution?',
          solution: 'a₁/a₂ = b₁/b₂ ⇒ 3/6 = 2/k ⇒ k = 4 (and 3/6 ≠ 7/11 holds).',
        },
      ],
    }),
    displayOrder: 18,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_quadratic_equations',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Algebra',
    chapterNameHi: 'बीजगणित',
    slug: 'quadratic-equations',
    name: 'Quadratic Equations',
    nameHi: 'द्विघात समीकरण',
    description: 'Roots of ax² + bx + c = 0, discriminant, sum/product of roots, and x-y sign comparison.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Quadratic Equations are tested both as algebraic root theory in SSC/Railway and as 5-question x–y inequality sets in Banking exams.',
      coreConcepts: [
        'For ax² + bx + c = 0, Sum of roots (α + β) = -b/a and Product of roots (αβ) = c/a.',
        'Discriminant D = b² - 4ac: D > 0 gives real & distinct roots; D = 0 gives real & equal roots; D < 0 gives complex roots.',
      ],
      formulas: [
        {
          id: 'quad_f1',
          title: 'Sum & Product of Roots',
          expression: 'α + β = -b / a  |  α · β = c / a',
        },
        {
          id: 'quad_f2',
          title: 'Equation from Given Roots',
          expression: 'x² - (α + β)x + αβ = 0',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'quad_t1',
          title: 'Sign Table for Banking Inequality',
          rule: 'Equation (b, c) signs → Root signs: (+, +) → (-, -); (-, +) → (+, +); (+, -) → (-, + larger is -); (-, -) → (+, - larger is +). If both c₁ < 0 and c₂ < 0, answer is ALWAYS C&D (Cannot be Determined)!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to divide the split factors by the leading coefficient "a" when comparing roots of two quadratics with different leading coefficients.',
      ],
      solvedExamples: [
        {
          id: 'quad_ex1',
          question: 'If the roots of 2x² - kx + 8 = 0 are equal, find the positive value of k.',
          solution: 'For equal roots, D = b² - 4ac = 0 ⇒ (-k)² - 4(2)(8) = 0 ⇒ k² = 64 ⇒ k = 8.',
        },
      ],
    }),
    displayOrder: 19,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_polynomials',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Algebra',
    chapterNameHi: 'बीजगणित',
    slug: 'polynomials',
    name: 'Polynomials',
    nameHi: 'बहुपद एवं शेषफल प्रमेय',
    description: 'Remainder theorem, factor theorem, degree of polynomials, and cubic zeroes.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Polynomials focuses on the Remainder Theorem, Factor Theorem, and relationships between coefficients and zeroes of quadratic/cubic polynomials.',
      coreConcepts: [
        'Remainder Theorem: When polynomial P(x) is divided by (x - a), the remainder is P(a).',
        'Factor Theorem: (x - a) is a factor of P(x) if and only if P(a) = 0.',
      ],
      formulas: [
        {
          id: 'poly_f1',
          title: 'Polynomial Remainder Theorem',
          expression: 'Remainder of P(x) ÷ (x - a) = P(a)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'poly_t1',
          title: 'Direct Root Substitution',
          rule: 'Set the divisor linear expression to 0 (e.g., 2x - 1 = 0 ⇒ x = 1/2) and substitute directly into P(x).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Substituting x = +a instead of x = -a when dividing by (x + a).',
      ],
      solvedExamples: [
        {
          id: 'poly_ex1',
          question: 'Find the remainder when P(x) = x³ - 3x² + 4x - 5 is divided by (x - 2).',
          solution: 'Remainder = P(2) = 2³ - 3(2²) + 4(2) - 5 = 8 - 12 + 8 - 5 = -1.',
        },
      ],
    }),
    displayOrder: 20,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // --- GEOMETRY AND MENSURATION CHAPTER ---
  {
    id: 'tax_topic_math_geometry',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Geometry and Mensuration',
    chapterNameHi: 'ज्यामिति एवं क्षेत्रमिति',
    slug: 'geometry',
    name: 'Lines and Angles',
    nameHi: 'रेखाएँ और कोण',
    description: 'Complementary/supplementary angles, parallel lines, transversals, and polygon interior/exterior angles.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Lines, Angles, and Polygons establish the geometric angle-chasing rules required for Triangles and Circles.',
      coreConcepts: [
        'Complementary angles sum to 90°; Supplementary angles sum to 180°.',
        'For parallel lines cut by a transversal: Alternate interior angles are equal; Co-interior angles sum to 180°.',
        'Sum of exterior angles of ANY convex polygon is always 360°.',
      ],
      formulas: [
        {
          id: 'geo_f1',
          title: 'Regular Polygon Angles & Diagonals',
          expression: 'Each Exterior Angle = 360° / n  |  Diagonals = n(n - 3) / 2',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'geo_t1',
          title: 'Always Use Exterior Angle First',
          rule: 'In regular polygon problems, find Exterior Angle e = 360°/n first (since Interior + Exterior = 180°), avoiding the (n-2)×180° formula!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing complementary (sum = 90°) with supplementary (sum = 180°).',
      ],
      solvedExamples: [
        {
          id: 'geo_ex1',
          question: 'Each interior angle of a regular polygon is 144°. Find the number of sides.',
          solution: 'Exterior angle = 180° - 144° = 36°. Number of sides n = 360° / 36° = 10.',
        },
      ],
    }),
    displayOrder: 21,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_triangles',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Geometry and Mensuration',
    chapterNameHi: 'ज्यामिति एवं क्षेत्रमिति',
    slug: 'triangles',
    name: 'Triangles',
    nameHi: 'त्रिभुज एवं उसके केंद्र',
    description: 'Congruence, similarity, Thales theorem, angle bisector theorem, and triangle centers (Incenter, Circumcenter, Centroid, Orthocenter).',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Triangles is the highest-yield geometry topic in SSC CGL Tier-1 & Tier-2, covering similarity ratios, Stewart/Apollonius medians, and the four triangle centers.',
      coreConcepts: [
        'Centroid (G) divides each median in a 2 : 1 ratio and partitions the triangle into 6 sub-triangles of equal area.',
        'Incenter (I): ∠BIC = 90° + ∠A/2 (internal bisectors) and ∠B_ext = 90° - ∠A/2 (external bisectors).',
        'Similar triangles: Ratio of areas = (Ratio of corresponding sides)².',
      ],
      formulas: [
        {
          id: 'tri_f1',
          title: 'Incenter & Circumcenter Angles',
          expression: '∠BIC = 90° + (∠A / 2)  |  ∠BOC = 2 × ∠A',
        },
        {
          id: 'tri_f2',
          title: 'Right Triangle Inradius & Circumradius',
          expression: 'r = (P + B - H) / 2  |  R = H / 2',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'tri_t1',
          title: 'Pythagorean Triplets Instant Recall',
          rule: 'Memorize: (3,4,5), (5,12,13), (7,24,25), (8,15,17), (9,40,41), (11,60,61), (12,35,37), (20,21,29).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using side ratio directly instead of squaring the side ratio when finding the area ratio of similar triangles.',
      ],
      solvedExamples: [
        {
          id: 'tri_ex1',
          question: 'In ΔABC, I is the incenter and ∠A = 68°. Find ∠BIC.',
          solution: '∠BIC = 90° + (68° / 2) = 90° + 34° = 124°.',
        },
      ],
    }),
    displayOrder: 22,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_circles',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Geometry and Mensuration',
    chapterNameHi: 'ज्यामिति एवं क्षेत्रमिति',
    slug: 'circles',
    name: 'Circles',
    nameHi: 'वृत्त, जीवा एवं स्पर्श रेखा',
    description: 'Chord properties, cyclic quadrilaterals, alternate segment theorem, and secant-tangent power theorems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Circle geometry revolves around perpendicular bisectors of chords, inscribed angles, cyclic quadrilaterals, and tangent-secant theorems.',
      coreConcepts: [
        'Angle subtended by an arc at the center is double the angle subtended at the circumference.',
        'Opposite angles of a cyclic quadrilateral sum to 180°.',
        'Alternate Segment Theorem: Angle between a tangent and a chord equals the angle subtended by the chord in the alternate segment.',
      ],
      formulas: [
        {
          id: 'cir_f1',
          title: 'Tangent-Secant Theorem',
          expression: 'PT² = PA × PB',
          note: 'Where PT is tangent and PAB is a secant from external point P.',
        },
        {
          id: 'cir_f2',
          title: 'Direct & Transverse Common Tangent',
          expression: 'DCT = √[d² - (r₁ - r₂)²]  |  TCT = √[d² - (r₁ + r₂)²]',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'cir_t1',
          title: 'Touching Circles DCT Shortcut',
          rule: 'When two circles of radii r₁ and r₂ touch externally (d = r₁ + r₂), length of Direct Common Tangent = 2√(r₁ · r₂).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Writing PT² = PA × AB instead of PT² = PA × PB (always multiply external segment PA by total secant length PB).',
      ],
      solvedExamples: [
        {
          id: 'cir_ex1',
          question: 'From an external point P, a tangent PT of length 12 cm and a secant PAB with PA = 8 cm are drawn. Find chord length AB.',
          solution: 'PT² = PA × PB ⇒ 144 = 8 × (8 + AB) ⇒ 18 = 8 + AB ⇒ AB = 10 cm.',
        },
      ],
    }),
    displayOrder: 23,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_quadrilaterals',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Geometry and Mensuration',
    chapterNameHi: 'ज्यामिति एवं क्षेत्रमिति',
    slug: 'quadrilaterals',
    name: 'Quadrilaterals',
    nameHi: 'चतुर्भुज (समांतर, समचतुर्भुज, समलंब)',
    description: 'Parallelogram, rhombus, rectangle, square, and trapezium properties and diagonal relations.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Quadrilaterals covers diagonal relationships and area properties of parallelograms, rhombuses, rectangles, squares, and trapeziums.',
      coreConcepts: [
        'In a Rhombus, diagonals bisect each other at 90°: Side² = (d₁/2)² + (d₂/2)².',
        'In a Trapezium with parallel sides a and b, the segment joining the midpoints of the diagonals has length |a - b| / 2.',
      ],
      formulas: [
        {
          id: 'quadr_f1',
          title: 'Rhombus Area & Side Relation',
          expression: 'Area = ½ × d₁ × d₂  |  4a² = d₁² + d₂²',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'quadr_t1',
          title: 'British Flag Theorem for Rectangles',
          rule: 'For any point P inside or outside a rectangle ABCD: PA² + PC² = PB² + PD².',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Assuming diagonals of a general parallelogram bisect at 90° (only true for rhombus/square).',
      ],
      solvedExamples: [
        {
          id: 'quadr_ex1',
          question: 'The diagonals of a rhombus are 16 cm and 12 cm. Find its perimeter.',
          solution: 'Half-diagonals are 8 cm and 6 cm. Side a = √(8² + 6²) = 10 cm. Perimeter = 4 × 10 = 40 cm.',
        },
      ],
    }),
    displayOrder: 24,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_mensuration',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Geometry and Mensuration',
    chapterNameHi: 'ज्यामिति एवं क्षेत्रमिति',
    slug: 'mensuration',
    name: '2D Mensuration',
    nameHi: 'द्विविमीय क्षेत्रमिति (2D)',
    description: 'Perimeter and area of triangles, equilateral triangles, circles, sectors, and pathways.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        '2D Mensuration focuses on areas and perimeters of plane figures, circular sectors, and percentage change in area.',
      coreConcepts: [
        'Equilateral triangle of side a: Height h = (√3/2)a and Area = (√3/4)a².',
        'Circle of radius r: Circumference = 2πr, Area = πr².',
      ],
      formulas: [
        {
          id: 'm2d_f1',
          title: 'Equilateral Triangle Area & Radii',
          expression: 'Area = (√3 / 4)a²  |  r = a / (2√3)  |  R = a / √3',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'm2d_t1',
          title: 'Standard Circle Table (r = 7k)',
          rule: 'When r = 7: Circumference = 44, Area = 154. When r = 7k: Circumference = 44k, Area = 154k².',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to add the diameter 2r when calculating the perimeter of a semicircle (Perimeter = πr + 2r = 36r/7).',
      ],
      solvedExamples: [
        {
          id: 'm2d_ex1',
          question: 'Find the area of a circle whose circumference is 88 cm.',
          solution: 'Since 44k = 88 ⇒ k = 2 (radius = 14 cm). Area = 154 × k² = 154 × 4 = 616 cm².',
        },
      ],
    }),
    displayOrder: 25,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_mensuration_3d',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Geometry and Mensuration',
    chapterNameHi: 'ज्यामिति एवं क्षेत्रमिति',
    slug: 'mensuration-3d',
    name: '3D Mensuration',
    nameHi: 'त्रिविमीय क्षेत्रमिति (3D)',
    description: 'Surface area and volume of cube, cuboid, cylinder, cone, sphere, hemisphere, frustum, and prism/pyramid.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        '3D Mensuration tests Curved Surface Area (CSA), Total Surface Area (TSA), Volume, and melting/recasting of solids.',
      coreConcepts: [
        'When one 3D solid is melted and recast into another, Total Volume remains strictly conserved.',
        'Cylinder: V = πr²h, CSA = 2πrh; Cone: V = (1/3)πr²h, CSA = πrl where l = √(r² + h²); Sphere: V = (4/3)πr³, TSA = 4πr².',
      ],
      formulas: [
        {
          id: 'm3d_f1',
          title: 'Cone, Cylinder & Sphere Volume',
          expression: 'V_cyl = πr²h  |  V_cone = ⅓πr²h  |  V_sphere = (4/3)πr³',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'm3d_t1',
          title: 'Divisibility by 11 Check for π Solids',
          rule: 'Since π = 22/7 contains the prime factor 11, most exact CSA, TSA, and Volume answers for cylinders, cones, and spheres are divisible by 11!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using 2πr² instead of 3πr² for the Total Surface Area of a solid hemisphere.',
      ],
      solvedExamples: [
        {
          id: 'm3d_ex1',
          question: 'A metallic sphere of radius 6 cm is melted into small spheres of radius 2 cm. How many small spheres are formed?',
          solution: 'Number of spheres = (R / r)³ = (6 / 2)³ = 3³ = 27.',
        },
      ],
    }),
    displayOrder: 26,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // --- TRIGONOMETRY CHAPTER ---
  {
    id: 'tax_topic_math_trig_ratios',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Trigonometry',
    chapterNameHi: 'त्रिकोणमिति',
    slug: 'trigonometric-ratios',
    name: 'Trigonometric Ratios',
    nameHi: 'त्रिकोणमितीय अनुपात एवं मान',
    description: 'Six trigonometric ratios, standard angle values (0° to 90°), quadrant signs (ASTC), and complementary angles.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Trigonometric Ratios map right-triangle side ratios to angle measures and form the foundation for SSC and CDS trigonometry.',
      coreConcepts: [
        'sin θ = P/H, cos θ = B/H, tan θ = P/B.',
        'Complementary angle rule: If A + B = 90°, then sin A = cos B, tan A = cot B, sec A = cosec B, and tan A · tan B = 1.',
      ],
      formulas: [
        {
          id: 'trig_f1',
          title: 'Complementary Product Identity',
          expression: 'If A + B = 90°  ⇒  tan A · tan B = 1  &  sin²A + sin²B = 1',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'trig_t1',
          title: 'Right-Triangle Triplet Substitution',
          rule: 'When given sin θ = 5/13, immediately write the triplet (P=5, B=12, H=13) instead of using algebraic identities.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Swapping values of tan 30° (1/√3) and tan 60° (√3).',
      ],
      solvedExamples: [
        {
          id: 'trig_ex1',
          question: 'Evaluate: tan 10° · tan 25° · tan 45° · tan 65° · tan 80°.',
          solution: '(tan 10° · tan 80°) × (tan 25° · tan 65°) × tan 45° = 1 × 1 × 1 = 1.',
        },
      ],
    }),
    displayOrder: 27,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_trig_identities',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Trigonometry',
    chapterNameHi: 'त्रिकोणमिति',
    slug: 'trigonometric-identities',
    name: 'Trigonometric Identities',
    nameHi: 'त्रिकोणमितीय सर्वसमिकाएँ एवं उच्चतम/न्यूनतम मान',
    description: 'Pythagorean identities, sec θ + tan θ reciprocals, maxima/minima, and value-putting shortcuts.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Trigonometric Identities allow complex expressions to be collapsed using Pythagorean identities or strategic angle substitution.',
      coreConcepts: [
        'sin²θ + cos²θ = 1; sec²θ - tan²θ = 1; cosec²θ - cot²θ = 1.',
        'Reciprocal conjugate: If sec θ + tan θ = k, then sec θ - tan θ = 1/k and sec θ = (k + 1/k)/2.',
      ],
      formulas: [
        {
          id: 'trigi_f1',
          title: 'Sec-Tan Conjugate Identity',
          expression: 'sec θ + tan θ = k  ⇒  sec θ - tan θ = 1 / k',
        },
        {
          id: 'trigi_f2',
          title: 'Maxima & Minima of a·sin θ + b·cos θ',
          expression: 'Max = +√(a² + b²)  |  Min = -√(a² + b²)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'trigi_t1',
          title: 'Safe Angle Substitution (θ = 45° or 30°)',
          rule: 'For identity expressions containing only sin and cos, put θ = 0° or 90°. When tan/cot/sec/cosec are present, put θ = 45° (or 30° if 45° makes denominator zero).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Putting θ = 45° when two options evaluate to the same number at 45° (switch to θ = 30° in that case).',
      ],
      solvedExamples: [
        {
          id: 'trigi_ex1',
          question: 'If sec θ + tan θ = 3, find the value of sec θ.',
          solution: 'sec θ - tan θ = 1/3. Adding both: 2 sec θ = 3 + 1/3 = 10/3 ⇒ sec θ = 5/3.',
        },
      ],
    }),
    displayOrder: 28,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_math_heights_distances',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Trigonometry',
    chapterNameHi: 'त्रिकोणमिति',
    slug: 'heights-and-distances',
    name: 'Heights and Distances',
    nameHi: 'ऊँचाई एवं दूरी',
    description: 'Angle of elevation and depression, shadow shift (30°-60°), and two-observer problems.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Heights and Distances applies 30°-60°-90° and 45°-45°-90° triangle side ratios to real-world elevation and depression scenarios.',
      coreConcepts: [
        'In a 30°-60°-90° triangle, sides opposite 30°, 60°, 90° are in the ratio 1 : √3 : 2.',
        'In a 45°-45°-90° triangle, sides opposite 45°, 45°, 90° are in the ratio 1 : 1 : √2.',
      ],
      formulas: [
        {
          id: 'hd_f1',
          title: 'Two-Angle Elevation Shift (θ₁ to θ₂)',
          expression: 'd = h × (cot θ₁ - cot θ₂)',
          note: 'For 30° to 60° shift: d = (2/√3)h, or base segments are in ratio 2 : 1.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'hd_t1',
          title: '30° to 60° Shadow Ratio (2 : 1)',
          rule: 'When the angle of elevation of a tower changes from 30° to 60° on walking distance d towards it, the remaining distance to the base is simply d/2, and height is (√3/2)d!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing angle of depression with the angle made with the vertical wall instead of the horizontal line of sight.',
      ],
      solvedExamples: [
        {
          id: 'hd_ex1',
          question: 'The angle of elevation of the top of a tower from a point 30 m away from its foot is 30°. Find the height of the tower.',
          solution: 'tan 30° = h / 30 ⇒ 1/√3 = h / 30 ⇒ h = 10√3 m.',
        },
      ],
    }),
    displayOrder: 29,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // --- DATA INTERPRETATION CHAPTER ---
  {
    id: 'tax_topic_math_di',
    subjectId: 'tax_subj_mathematics',
    parentTopicId: null,
    chapterName: 'Data Interpretation',
    chapterNameHi: 'आँकड़ा निर्वचन (DI)',
    slug: 'data-interpretation',
    name: 'Tables, Bar Graphs, Line Charts & Pie Charts',
    nameHi: 'सारणी, दंड आलेख, रेखा चित्र एवं पाई चार्ट',
    description: 'Tabular DI, bar charts, pie charts (degree-to-percentage), line graphs, and caselet DI.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway', 'tax_exam_civil_services'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Data Interpretation tests rapid extraction, ratio comparison, and percentage approximation across tables, bar graphs, line charts, and pie charts.',
      coreConcepts: [
        'Pie Chart conversion: 100% = 360° ⇒ 1% = 3.6° and 18° = 5%.',
        'Never convert pie-chart percentages or degrees into absolute values when the question asks for a ratio or percentage comparison on the same total.',
      ],
      formulas: [
        {
          id: 'di_f1',
          title: 'Pie Chart Degree-Percentage Bridge',
          expression: 'Central Angle = (% Value × 18 / 5)°',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'di_t1',
          title: 'Visual Deviation Average on Bar Charts',
          rule: 'Pick the middle bar height as assumed mean and sum visual excesses/deficits directly from the graph without writing down all numbers.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Calculating full absolute values for intermediate steps when only a ratio of two sectors is required.',
      ],
      solvedExamples: [
        {
          id: 'di_ex1',
          question: 'In a pie chart representing total expenditure of ₹72,000, the sector for Education is 25%. Find its central angle.',
          solution: 'Central angle depends only on percentage: 25 × 3.6° = 90° (no need to use ₹72,000).',
        },
      ],
    }),
    displayOrder: 30,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 2. REASONING (tax_subj_reasoning)
  // Chapters: Verbal Reasoning, Analytical & Logical Deduction, Puzzles & Seating
  // ============================================================================
  {
    id: 'tax_topic_reas_analogy',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Verbal Reasoning',
    chapterNameHi: 'भाषिक तर्कशक्ति',
    slug: 'analogy',
    name: 'Analogy & Classification',
    nameHi: 'सादृश्यता एवं वर्गीकरण',
    description: 'Word, letter, and number analogies and odd-one-out classification.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Analogy and Classification test pattern recognition across numbers (squares, cubes, primes), letter positions, and semantic word relationships.',
      coreConcepts: [
        'Priority order for Number Analogy: Prime numbers → Cubes (n³ ± k) → Squares (n² ± k) → Multiplication/Division → Addition/Subtraction → Digit sum.',
        'EJOTY (5, 10, 15, 20, 25) and Opposite Letter Pairs (Sum of positions = 27) for instant letter analogy.',
      ],
      formulas: [
        {
          id: 'ra_f1',
          title: 'Opposite Alphabet Position Rule',
          expression: 'Forward Rank + Backward Rank = 27',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'ra_t1',
          title: 'Check n² ± n and n³ ± n First',
          rule: 'Numbers like 30, 42, 56, 72 are n(n+1); numbers like 60, 120, 210, 336 are n³ - n.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using digit sum before checking prime/cube/square relationships in SSC number analogy.',
      ],
      solvedExamples: [
        {
          id: 'ra_ex1',
          question: 'Select the related number: 6 : 222 :: 7 : ?',
          solution: 'Pattern is n : (n³ + n). Since 6³ + 6 = 216 + 6 = 222, for 7 we get 7³ + 7 = 343 + 7 = 350.',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_coding',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Verbal Reasoning',
    chapterNameHi: 'भाषिक तर्कशक्ति',
    slug: 'coding-decoding',
    name: 'Coding-Decoding',
    nameHi: 'कोडिंग-डिकोडिंग',
    description: 'Letter shifting, diagonal cross-coding, number coding, and Chinese substitution coding.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Coding-Decoding evaluates cipher rules including forward/backward shifts, opposite letters, vowel/consonant rules, and multi-sentence word elimination.',
      coreConcepts: [
        'Write numerical alphabet ranks (A=1..Z=26) directly above letters to turn letter coding into number differences.',
        'If direct vertical shifts look irregular, immediately check reverse/diagonal shifts (first letter mapped to last letter).',
      ],
      formulas: [
        {
          id: 'rc_f1',
          title: 'Circular Alphabet Wrap',
          expression: 'Position(Z + k) = k  |  Position(A - k) = 26 - k + 1',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rc_t1',
          title: 'Opposite Pair Mnemonics',
          rule: 'AZ (Azad), BY (Boy), CX (Crux), DW (Dew), EV (Evening), FU (Fun), GT (GT Road), HS (High School), IR (Indian Railway), JQ (Jungle Queen), KP (Kanpur), LO (Love), MN (Man).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Checking all letters when the first and last letters already uniquely eliminate 3 options.',
      ],
      solvedExamples: [
        {
          id: 'rc_ex1',
          question: 'If SMART is coded as 19-13-1-18-20, how is LOGIC coded?',
          solution: 'Each letter is replaced by its direct alphabetical position: L(12)-O(15)-G(7)-I(9)-C(3).',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_series',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Verbal Reasoning',
    chapterNameHi: 'भाषिक तर्कशक्ति',
    slug: 'series',
    name: 'Number & Alphanumeric Series',
    nameHi: 'श्रृंखला (संख्या एवं अक्षर)',
    description: 'Missing terms, wrong number series, double-difference series, and continuous letter patterns.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Series questions test identification of step differences, multiplicative growth, alternating sub-series, and repeating letter blocks.',
      coreConcepts: [
        'Slow growth → check 1st or 2nd order differences; Rapid growth → check multiplication (×k ± m) or powers.',
        'Series dipping and rising (e.g., 12, 6, 6, 9, 18) indicates decimal/half-step multiplication (×0.5, ×1, ×1.5, ×2).',
      ],
      formulas: [
        {
          id: 'rs_f1',
          title: 'Repeating Letter Series Factoring',
          expression: 'Total Letters = 12 → Group into 3×4 or 4×3 blocks',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rs_t1',
          title: 'Slope Test for Number Series',
          rule: 'Compare the last two terms first: if the jump is > 3×, it is multiplicative; if the jump is modest, write the difference row immediately.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Missing alternating series when odd and even positions follow two independent simple rules.',
      ],
      solvedExamples: [
        {
          id: 'rs_ex1',
          question: 'Find the missing term: 7, 15, 31, 63, ?',
          solution: 'Pattern is ×2 + 1: 63 × 2 + 1 = 127.',
        },
      ],
    }),
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_blood_relations',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Analytical & Logical Deduction',
    chapterNameHi: 'विश्लेषणात्मक तर्कशक्ति',
    slug: 'blood-relations',
    name: 'Blood Relations & Direction Sense',
    nameHi: 'रक्त संबंध एवं दिशा ज्ञान',
    description: 'Family tree diagrams, coded relations, shadow directions, and Pythagorean displacement.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Blood Relations and Direction Sense translate verbal statements into structured family trees and 2D coordinate vectors.',
      coreConcepts: [
        'Use + for Male, - for Female, = for married couple, and vertical lines for generation shifts.',
        'Right turn = +90° clockwise; Left turn = -90° anticlockwise. 4 right turns or 2 right + 2 left turns restore the original facing direction.',
      ],
      formulas: [
        {
          id: 'rbr_f1',
          title: 'Shortest Displacement Vector',
          expression: 'Distance = √[(ΔEast - ΔWest)² + (ΔNorth - ΔSouth)²]',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rbr_t1',
          title: 'Gender Elimination in Coded Blood Relations',
          rule: 'Never infer gender from a name alone; in coded relations (A # B), check the gender of the target person before drawing the full tree!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Assuming the last person in a coded expression A + B × C has a known gender when only the left operand’s gender is defined.',
      ],
      solvedExamples: [
        {
          id: 'rbr_ex1',
          question: 'A person walks 12 m North, turns right and walks 5 m. How far are they from the starting point?',
          solution: 'Shortest distance = √(12² + 5²) = √169 = 13 m.',
        },
      ],
    }),
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_syllogism',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Analytical & Logical Deduction',
    chapterNameHi: 'विश्लेषणात्मक तर्कशक्ति',
    slug: 'syllogism',
    name: 'Syllogism & Statement Conclusion',
    nameHi: 'न्याय निगमन एवं कथन-निष्कर्ष',
    description: 'Venn diagrams, "Only a few", possibility cases, and complementary Either-Or pairs.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Syllogism tests strict logical deduction from given premises using minimum-overlap Venn diagrams.',
      coreConcepts: [
        '"Only a few A are B" means BOTH "Some A are B" AND "Some A are not B" are definitely true.',
        '"Only A are B" means "All B are A" and B cannot overlap with any other set.',
        'Complementary Either-Or pair requires: (1) Both conclusions individually false (uncertain), (2) Same subject-predicate terms, (3) Some + No OR All + Some Not.',
      ],
      formulas: [
        {
          id: 'rsyl_f1',
          title: 'Only a Few Decomposition',
          expression: 'Only a few A are B  ⇔  (Some A are B) + (Some A are not B)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rsyl_t1',
          title: 'All Positive Premises Rule',
          rule: 'If all given statements are purely positive ("All" or "Some"), any definite negative conclusion ("No" or "Some not") is immediately FALSE!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Marking "All B being A is a possibility" as false when the statement is "Only a few A are B" (Some A are not B, but all B CAN be inside A!).',
      ],
      solvedExamples: [
        {
          id: 'rsyl_ex1',
          question: 'Statements: All pens are books. Some books are tables. Conclusion: Some pens are tables.',
          solution: 'In the basic Venn diagram, the circle for Pens need not intersect Tables. Hence "Some pens are tables" does not definitely follow.',
        },
      ],
    }),
    displayOrder: 5,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_seating',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Puzzles & Seating Arrangement',
    chapterNameHi: 'बैठक व्यवस्था एवं पहेलियाँ',
    slug: 'seating-arrangement-puzzles',
    name: 'Seating Arrangement & Puzzles',
    nameHi: 'बैठक व्यवस्था एवं पहेलियाँ',
    description: 'Linear, circular (inward/outward), floor-flat, and box-stacking puzzles.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'hard',
    learningContent: buildLearningContent({
      introduction:
        'Seating Arrangement and Puzzles form 50–60% of the Reasoning section in Banking exams and an increasing share in SSC Tier-2.',
      coreConcepts: [
        'Start with definite anchor clues having the maximum connected references.',
        'Draw two parallel cases side-by-side immediately when a clue has 2 possibilities instead of erasing and restarting.',
        '"Who / Which / Whose" refers to the SECOND (nearest) person; "And / But / While" refers to the FIRST person.',
      ],
      formulas: [
        {
          id: 'rseat_f1',
          title: 'Linear Ranking Total Formula',
          expression: 'Total = Left Rank + Right Rank - 1',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rseat_t1',
          title: '"2nd to the Left" vs "2 Places Away"',
          rule: '"A is 2nd to the left of B" AND "A is 2 places away from B" BOTH mean there is 1 person (2 - 1 = 1) sitting between A and B!',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Putting 2 people between A and B when the clue says "two places away".',
      ],
      solvedExamples: [
        {
          id: 'rseat_ex1',
          question: 'In a row of 40 students, Riya is 14th from the left end. What is her position from the right end?',
          solution: 'Right Rank = Total - Left Rank + 1 = 40 - 14 + 1 = 27th.',
        },
      ],
    }),
    displayOrder: 6,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_order_ranking',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Verbal Reasoning',
    chapterNameHi: 'भाषिक तर्कशक्ति',
    slug: 'order-ranking',
    name: 'Order, Ranking & Position Test',
    nameHi: 'क्रम एवं स्थान परीक्षण',
    description: 'Left/right ranking formulas, position interchange, vertical comparisons, and minimum people in a row.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Order & Ranking questions test positional algebra in single or dual reference frames, interchanging positions, and ascending/descending property sequences.',
      introductionHi:
        'क्रम एवं स्थान परीक्षण (Order & Ranking) में किसी पंक्ति में बाईं/दाईं या ऊपर/नीचे से स्थिति, स्थान परिवर्तन और तुलनात्मक क्रम पर प्रश्न पूछे जाते हैं।',
      coreConcepts: [
        'Total persons in a row when one person’s rank is given from both ends: Total = (Rank_Left + Rank_Right) - 1.',
        'Finding rank from opposite end: Rank_Right = (Total - Rank_Left) + 1.',
        'Overlapping case for minimum persons between two people: Total = (Rank_Left + Rank_Right) - (Between + 2).',
      ],
      formulas: [
        {
          id: 'rank_f1',
          title: 'Total in Row Formula',
          expression: 'Total = Left + Right - 1',
        },
        {
          id: 'rank_f2',
          title: 'Overlapping Minimum Persons',
          expression: 'Min Total = L + R - (Middle + 2)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'rank_t1',
          title: 'Position Interchange Shortcut',
          rule: 'When A and B swap positions, the increase/decrease in A’s rank equals the increase/decrease in B’s rank. Total = New Rank(A) + Old Rank(B) - 1.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting to subtract 1 when summing ranks from both ends for the same individual (the person is counted twice).',
      ],
      solvedExamples: [
        {
          id: 'rank_ex1',
          question: 'In a class of 50 students, Rohan is 18th from the top. What is his rank from the bottom?',
          solution: 'Rank from bottom = 50 - 18 + 1 = 33rd.',
        },
      ],
    }),
    displayOrder: 7,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_venn_diagrams',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Verbal Reasoning',
    chapterNameHi: 'भाषिक तर्कशक्ति',
    slug: 'venn-diagrams',
    name: 'Logical Venn Diagrams & Set Relations',
    nameHi: 'तार्किक वेन आरेख एवं समुच्चय संबंध',
    description: 'Geometric intersection counting, 3-circle universe relations, and categorical classification.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Logical Venn Diagrams evaluate visual set relationships among three or more groups, classes, or attributes in real-world classifications.',
      coreConcepts: [
        'Mutually exclusive sets (Disjoint): No member shared (e.g., Dog, Cat, Horse).',
        'Universal subset (Nested): Every A is B and every B is C (e.g., Seconds, Minutes, Hours).',
        'Intersecting sets: Some A are B and some B are C (e.g., Teachers, Authors, Women).',
      ],
      formulas: [
        {
          id: 'venn_f1',
          title: 'Two-Set Union Identity',
          expression: 'n(A ∪ B) = n(A) + n(B) - n(A ∩ B)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'venn_t1',
          title: '"Only" Region vs "Total" Circle',
          rule: 'Always differentiate between "Students who play Cricket" (whole circle) and "Students who play ONLY Cricket" (non-intersecting portion).',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Treating the intersection region as including members outside the specified boundary.',
      ],
      solvedExamples: [
        {
          id: 'venn_ex1',
          question: 'Which diagram represents the relationship between Animals, Elephants, and Lions?',
          solution: 'Both Elephants and Lions are animals (subsets of Animals), but Elephants and Lions are mutually disjoint. Hence, two separate circles inside one large circle.',
        },
      ],
    }),
    displayOrder: 8,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_inequality',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Analytical & Logical Deduction',
    chapterNameHi: 'विश्लेषणात्मक तर्कशक्ति',
    slug: 'inequality',
    name: 'Coded & Mathematical Inequalities',
    nameHi: 'गणितीय एवं कोडेड असमानताएँ',
    description: 'Open gate method, priority hierarchy (>, ≥, =), definite vs possible relations, and either-or pairs.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Inequalities test algebraic order transitions through chained expressions using the standard priority hierarchy and open-gate traversal.',
      coreConcepts: [
        'Priority Hierarchy: King (>, <) > Minister (≥, ≤) > Soldier (=).',
        'Open Gate Traversal: You can move through A > B from A to B because the gate is open at A. You CANNOT move from B to A.',
        'Opposite signs (e.g., A > B < C) immediately block any definite relation between A and C.',
      ],
      formulas: [
        {
          id: 'ineq_f1',
          title: 'Definite Greater-Than Rule',
          expression: 'For A > B to hold: Complete path must be open AND at least one > must be present.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'ineq_t1',
          title: 'Either-Or in Inequalities',
          rule: 'If path is blocked between X and Y (opposite signs), then Conclusions (1) X > Y and (2) X ≤ Y form an Either-Or pair (all 3 signs >, <, = covered).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Choosing A ≥ B when there is even one strict > sign on the path from A to B.',
      ],
      solvedExamples: [
        {
          id: 'ineq_ex1',
          question: 'Statement: P ≥ Q > R = S. Conclusions: (I) P > S, (II) P = S.',
          solution: 'From P to S: P ≥ Q > R = S. The path is open and contains a King sign (>). Hence P > S is definitely true, and P = S is false.',
        },
      ],
    }),
    displayOrder: 9,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_reas_critical_reasoning',
    subjectId: 'tax_subj_reasoning',
    parentTopicId: null,
    chapterName: 'Analytical & Logical Deduction',
    chapterNameHi: 'विश्लेषणात्मक तर्कशक्ति',
    slug: 'critical-reasoning',
    name: 'Statement, Assumptions & Course of Action',
    nameHi: 'कथन, पूर्वधारणाएँ एवं कार्यवाही',
    description: 'Implicit vs explicit assumptions, strong vs weak arguments, cause & effect, and practical administrative courses of action.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_civil_services'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Critical Reasoning measures decision-making, administrative logic, and detection of unstated premises in given organizational scenarios.',
      coreConcepts: [
        'An assumption is an unstated belief taken for granted by the speaker before making the statement.',
        'Never bring extreme external opinions; valid assumptions must follow directly and reasonably from the context.',
        'Valid courses of action must be feasible, proportionate, and aim to mitigate the problem without creating larger side-effects.',
      ],
      formulas: [
        {
          id: 'crit_f1',
          title: 'Assumption Negation Test',
          expression: 'Negate the assumption → If argument collapses, the assumption is implicit/valid.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'crit_t1',
          title: 'Extreme Words Elimination',
          rule: 'Words like "only", "all", "never", "best", "definitely" usually make an assumption or argument weak and invalid in competitive exams.',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Judging course of action on personal emotion rather than administrative feasibility.',
      ],
      solvedExamples: [
        {
          id: 'crit_ex1',
          question: 'Statement: "Please do not lean out of the train window." Assumption I: Leaning out is dangerous. Assumption II: People generally read safety notices.',
          solution: 'Both assumptions are implicit. Safety warnings are issued because danger exists, and the issuer assumes passengers will read and comply.',
        },
      ],
    }),
    displayOrder: 10,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 3. ENGLISH LANGUAGE (tax_subj_english)
  // Chapters: Grammar & Usage, Vocabulary, Reading Comprehension & Verbal Ability
  // ============================================================================
  {
    id: 'tax_topic_eng_grammar',
    subjectId: 'tax_subj_english',
    parentTopicId: null,
    chapterName: 'Grammar & Usage',
    chapterNameHi: 'अंग्रेज़ी व्याकरण',
    slug: 'grammar-error-detection',
    name: 'Grammar & Error Detection',
    nameHi: 'व्याकरण एवं त्रुटि पहचान',
    description: 'Subject-verb agreement, tenses, conditional sentences, prepositions, articles, and active/passive voice.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_police_defence', 'tax_exam_civil_services'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Grammar & Error Detection tests high-frequency structural rules in Subject-Verb Agreement, Conditional Clauses, Tense Sequence, and Voice/Narration.',
      coreConcepts: [
        'Rule of Proximity: With "Neither...nor", "Either...or", "Not only...but also", the verb agrees with the NEARER subject.',
        'Additive connectors ("as well as", "along with", "together with", "in addition to"): the verb agrees with the FIRST subject.',
        'Three Golden Conditionals: (1) If + V₁ → will + V₁; (2) If + V₂/were → would + V₁; (3) If + had + V₃ → would have + V₃.',
      ],
      formulas: [
        {
          id: 'eng_f1',
          title: 'Type-3 Unfulfilled Past Conditional',
          expression: 'If + Subject + had + V₃  →  Subject + would have + V₃',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'eng_t1',
          title: '"Look Forward To" + Gerund (V-ing) Trap',
          rule: 'Phrases like "look forward to", "accustomed to", "with a view to", "habituated to", and "addicted to" ALWAYS take V-ing (Gerund), never base verb V₁!',
          category: 'trap',
        },
        {
          id: 'eng_t2',
          title: 'Correlative Conjunction Pairings',
          rule: 'Hardly/Scarcely → when (never than); No sooner → than (never when); Lest → should; Both → and (never as well as).',
          category: 'rule',
        },
      ],
      commonMistakes: [
        'Using "would have" inside the "If" clause (e.g., "If he would have studied" is wrong; use "If he had studied").',
      ],
      solvedExamples: [
        {
          id: 'eng_ex1',
          question: 'Spot the error: "The captain along with the players were felicitated after the tournament."',
          solution: 'With "along with", the verb agrees with the first subject ("The captain", singular). Replace "were" with "was".',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_eng_vocabulary',
    subjectId: 'tax_subj_english',
    parentTopicId: null,
    chapterName: 'Vocabulary & Word Power',
    chapterNameHi: 'शब्दावली एवं मुहावरे',
    slug: 'vocabulary',
    name: 'Vocabulary, Idioms & One-Word Substitution',
    nameHi: 'शब्दावली, मुहावरे एवं अनेक शब्दों के लिए एक शब्द',
    description: 'Synonyms, antonyms, idioms & phrases, one-word substitution, root words, and spelling accuracy.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Vocabulary accounts for 35–45% of SSC and Defence English papers through Synonyms, Antonyms, One-Word Substitutions, and Idioms.',
      coreConcepts: [
        'Etymological roots: "Bene-" (good), "Mal-" (bad), "Loqu/Loc" (speak), "Greg" (herd/group), "Cred" (believe), "Phil" (love), "Miso" (hate).',
        'Positive/Negative Tone Polarity helps eliminate 2–3 options even when a word is partially unfamiliar.',
      ],
      formulas: [
        {
          id: 'evoc_f1',
          title: 'Root Word Decoding',
          expression: 'Prefix (Direction/Negation) + Root (Core Meaning) + Suffix (Part of Speech)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'evoc_t1',
          title: 'Match Part of Speech in Synonyms/Antonyms',
          rule: 'The correct synonym/antonym of an Adjective is an Adjective, and of a Noun is a Noun—check suffixes (-ous, -ive, -tion, -ment).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Marking the synonym instead of the antonym when the question asks for "OPPOSITE in meaning" under time pressure.',
      ],
      solvedExamples: [
        {
          id: 'evoc_ex1',
          question: 'Give one word for: "A person who speaks very little and is reserved."',
          solution: 'Reticent / Taciturn (contrasted with Loquacious / Garrulous = talkative).',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_eng_comprehension',
    subjectId: 'tax_subj_english',
    parentTopicId: null,
    chapterName: 'Reading Comprehension & Verbal Ability',
    chapterNameHi: 'अपठित गद्यांश एवं वाक्य सुधार',
    slug: 'reading-comprehension-cloze',
    name: 'Reading Comprehension & Sentence Improvement',
    nameHi: 'अपठित गद्यांश एवं वाक्य सुधार',
    description: 'Passage inference, tone/main idea, contextual sentence improvement, and verbal comprehension.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_civil_services', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Reading Comprehension, Cloze Test, and Para Jumbles test contextual flow, transition markers, and logical pairing of sentences.',
      coreConcepts: [
        'In Para Jumbles (PQRS), locate the independent opening sentence (introduces a noun/theme without dangling pronouns) and mandatory pairs (Noun → Pronoun, Cause → Therefore).',
        'In Cloze Tests, check fixed preposition collocations immediately following the blank.',
      ],
      formulas: [
        {
          id: 'erc_f1',
          title: 'Para Jumble Mandatory Pair Chain',
          expression: 'Full Name / Noun Introduction  →  Pronoun Reference (He / It / They / This)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'erc_t1',
          title: 'Eliminate Extreme Words in RC Inference',
          rule: 'In Reading Comprehension, options containing absolute words like "always", "never", "completely", or "only" are rarely correct unless the passage explicitly states so.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Bringing outside general knowledge into Reading Comprehension instead of sticking strictly to the author’s stated arguments.',
      ],
      solvedExamples: [
        {
          id: 'erc_ex1',
          question: 'In a PQRS jumble, if sentence R starts with "However, this policy faced stiff resistance", can R be the first sentence?',
          solution: 'No—both the contrast transition "However" and demonstrative "this policy" require a preceding sentence introducing the policy.',
        },
      ],
    }),
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_eng_subject_verb',
    subjectId: 'tax_subj_english',
    parentTopicId: null,
    chapterName: 'Grammar & Usage',
    chapterNameHi: 'अंग्रेज़ी व्याकरण',
    slug: 'subject-verb-agreement',
    name: 'Subject-Verb Agreement Rules',
    nameHi: 'कर्ता-क्रिया सामंजस्य नियम',
    description: 'Rules of proximity, additive parenthetical phrases, collective nouns, compound subjects, and distributive pronouns.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Subject-Verb Agreement forms the single most tested grammar topic in SSC and Banking examinations. Verbs must always agree in number and person with their genuine grammatical subject.',
      coreConcepts: [
        'Intervening phrases ("together with", "along with", "as well as", "in addition to", "accompanied by") do NOT change the subject number; verb agrees with the primary noun.',
        'Correlative pairs ("either...or", "neither...nor", "not only...but also"): verb agrees with the nearer subject.',
        'Indefinite pronouns ("each", "every", "neither", "either", "one of the") are singular and take singular verbs.',
      ],
      formulas: [
        {
          id: 'sva_f1',
          title: 'One of the + Plural Noun + Singular Verb',
          expression: 'One of + Plural Noun + Singular Verb  |  EXCEPTION: ...who/which/that + Plural Verb',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'sva_t1',
          title: 'Parenthetical Clause Elimination',
          rule: 'Bracket or cross out phrases starting with "with", "along with", "as well as" to directly read the genuine subject and verb together.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Making the verb agree with the object of a preposition (e.g., "The quality of the apples ARE good" is wrong; "quality" is singular → "IS good").',
      ],
      solvedExamples: [
        {
          id: 'sva_ex1',
          question: 'Neither the manager nor the employees _____ present at the meeting. (was/were)',
          solution: 'By the rule of proximity, the verb agrees with "employees" (plural). Hence "were" is correct.',
        },
      ],
    }),
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_eng_voice_narration',
    subjectId: 'tax_subj_english',
    parentTopicId: null,
    chapterName: 'Grammar & Usage',
    chapterNameHi: 'अंग्रेज़ी व्याकरण',
    slug: 'voice-and-narration',
    name: 'Active-Passive Voice & Direct-Indirect Speech',
    nameHi: 'वाच्य एवं प्रत्यक्ष-अप्रत्यक्ष कथन',
    description: 'Tense transformation grids, imperative passive forms, question word inversion, and reporting verb adjustments.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Voice and Narration constitute 20–25 marks directly in SSC CGL/CHSL Tier-2. They follow strict mechanical tense and pronoun shifting rules.',
      coreConcepts: [
        'Passive Voice ALWAYS requires a form of "be" + V₃ (Past Participle).',
        'Tenses that cannot be converted to passive: Present/Past/Future Perfect Continuous, and Future Continuous.',
        'In Indirect Speech, Present tenses shift to corresponding Past tenses if the reporting verb is in the past ("said").',
      ],
      formulas: [
        {
          id: 'vn_f1',
          title: 'Imperative Passive Formula',
          expression: 'Let + Object + be + V₃  (e.g., Close the door → Let the door be closed)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'vn_t1',
          title: 'Tense Must NOT Change in Voice',
          rule: 'Active to Passive NEVER changes the tense (Present stays Present). Narration DOES shift tense backwards (Present becomes Past). Do not confuse the two!',
          category: 'trap',
        },
      ],
      commonMistakes: [
        'Retaining the question structure with auxiliary before subject in Indirect Speech (wrong: He asked where was I; correct: He asked where I was).',
      ],
      solvedExamples: [
        {
          id: 'vn_ex1',
          question: 'Convert to Passive: "The chef cooked a delicious meal."',
          solution: 'A delicious meal was cooked by the chef. (Simple Past: was/were + V₃).',
        },
      ],
    }),
    displayOrder: 5,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_eng_idioms_phrases',
    subjectId: 'tax_subj_english',
    parentTopicId: null,
    chapterName: 'Vocabulary & Word Power',
    chapterNameHi: 'शब्दावली एवं मुहावरे',
    slug: 'idioms-phrasal-verbs',
    name: 'Idioms, Phrasal Verbs & Fixed Prepositions',
    nameHi: 'मुहावरे, वाक्यांश एवं निश्चित पूर्वसर्ग',
    description: 'High-frequency competitive idioms, phrasal verb distinctions (look into, break down), and fixed preposition pairings.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Idioms and Phrasal Verbs test figurative English understanding where literal word translations fail. Fixed prepositions govern accurate sentence construction.',
      coreConcepts: [
        'Phrasal verbs combine a base verb with a particle, dramatically shifting meaning: "call off" (cancel), "call on" (visit), "break out" (spread suddenly).',
        'Fixed Prepositions: "abide by", "abstain from", "accustomed to", "conducive to", "comply with", "prohibit from".',
      ],
      formulas: [
        {
          id: 'idm_f1',
          title: 'Fixed Preposition Rule',
          expression: 'Verb / Adjective + Designated Preposition + Noun / Gerund (V-ing)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'idm_t1',
          title: 'Look For Metaphorical Coherence',
          rule: 'In idiom questions, avoid options that take the literal physical meaning of the words (e.g., "spill the beans" is never about cooking beans).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing "comprise of" (wrong: comprise never takes "of") with "consist of" (correct).',
      ],
      solvedExamples: [
        {
          id: 'idm_ex1',
          question: 'What is the meaning of the idiom "to burn the midnight oil"?',
          solution: 'To work or study late into the night.',
        },
      ],
    }),
    displayOrder: 6,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 4. GENERAL AWARENESS (tax_subj_general_awareness)
  // Chapters: Indian Polity, History & Geography, Economy & Banking Awareness
  // ============================================================================
  {
    id: 'tax_topic_ga_polity',
    subjectId: 'tax_subj_general_awareness',
    parentTopicId: null,
    chapterName: 'Indian Polity & Constitution',
    chapterNameHi: 'भारतीय राजव्यवस्था एवं संविधान',
    slug: 'indian-polity-constitution',
    name: 'Indian Polity & Constitution',
    nameHi: 'भारतीय राजव्यवस्था एवं संविधान',
    description: 'Schedules, Parts, Fundamental Rights, DPSP, Fundamental Duties, Parliament, Judiciary, and Amendments.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services', 'tax_exam_state_govt', 'tax_exam_police_defence'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Indian Polity is the most scoring and predictable pillar of General Awareness across SSC, UPSC, State PSC, Railway, and Defence exams.',
      coreConcepts: [
        'Part III (Articles 12–35): Fundamental Rights (justiciable, enforced via Writs under Art. 32 & Art. 226).',
        'Part IV (Articles 36–51): Directive Principles of State Policy (borrowed from Ireland, non-justiciable under Art. 37).',
        'Part IVA (Article 51A): 11 Fundamental Duties (added by 42nd Amendment 1976 on Swaran Singh Committee recommendation; 11th duty added by 86th Amendment 2002).',
      ],
      formulas: [
        {
          id: 'gap_f1',
          title: 'Minimum Qualifying Ages',
          expression: 'Panchayat = 21 yrs | Lok Sabha/MLA = 25 yrs | Rajya Sabha/MLC = 30 yrs | President/VP/Governor = 35 yrs',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'gap_t1',
          title: 'TEARS OF OLD PM — 12 Schedules Mnemonic',
          rule: '1-Territories, 2-Emoluments, 3-Affirmations/Oaths, 4-Rajya Sabha seats, 5-Scheduled Areas, 6-Other Tribal Areas (AMTM: Assam, Meghalaya, Tripura, Mizoram), 7-Federal Lists, 8-Official Languages (22), 9-Land Reforms, 10-Defection, 11-Panchayats, 12-Municipalities.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Article 32 (Supreme Court writ jurisdiction — Fundamental Right itself) with Article 226 (High Court writ jurisdiction — wider scope).',
      ],
      solvedExamples: [
        {
          id: 'gap_ex1',
          question: 'Which Constitutional Amendment lowered the voting age from 21 years to 18 years under Article 326?',
          solution: 'The 61st Constitutional Amendment Act, 1988.',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_ga_history_geography',
    subjectId: 'tax_subj_general_awareness',
    parentTopicId: null,
    chapterName: 'History & Geography',
    chapterNameHi: 'इतिहास एवं भूगोल',
    slug: 'history-and-geography',
    name: 'Indian History & Geography',
    nameHi: 'भारतीय इतिहास एवं भूगोल',
    description: 'Indus Valley, Mauryan/Gupta eras, Indian National Movement, Himalayan/Peninsular rivers, climate, and national parks.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services', 'tax_exam_state_govt', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Indian History (especially the Freedom Struggle 1885–1947) and Indian Physical Geography (Rivers, Passes, Soils, and Latitudes) form the core of Static GK.',
      coreConcepts: [
        'Modern History chronology: Partition of Bengal (1905) → Surat Split (1907) → Lucknow Pact (1916) → Non-Cooperation (1920) → Civil Disobedience / Dandi March (1930) → Quit India (1942).',
        'West-flowing Peninsular rivers forming estuaries: Narmada, Tapi, Mahi (crosses Tropic of Cancer twice), Sabarmati, Luni.',
      ],
      formulas: [
        {
          id: 'gahg_f1',
          title: 'Indian Standard Time (IST) Meridian',
          expression: '82°30′ E Longitude  =  UTC + 5 hours 30 minutes',
          note: 'Passes through 5 states: UP, MP, Chhattisgarh, Odisha, Andhra Pradesh.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'gahg_t1',
          title: 'West-Flowing Rivers Mnemonic ("Samanata")',
          rule: 'Sa = Sabarmati, Ma = Mahi, Na = Narmada, Ta = Tapi — all drain into the Arabian Sea / Gulf of Khambhat.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing the Tropic of Cancer (8 states) with the IST Meridian 82.5°E (5 states; Chhattisgarh and MP are common to both).',
      ],
      solvedExamples: [
        {
          id: 'gahg_ex1',
          question: 'Which Indian river crosses the Tropic of Cancer twice?',
          solution: 'The Mahi River (originates in Madhya Pradesh, flows through Rajasthan and Gujarat into the Arabian Sea).',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_ga_economy',
    subjectId: 'tax_subj_general_awareness',
    parentTopicId: null,
    chapterName: 'Economy & Financial Awareness',
    chapterNameHi: 'अर्थव्यवस्था एवं बैंकिंग जागरूकता',
    slug: 'indian-economy-banking',
    name: 'Indian Economy & Financial Awareness',
    nameHi: 'भारतीय अर्थव्यवस्था एवं वित्तीय जागरूकता',
    description: 'Monetary policy (RBI, Repo, CRR, SLR), National Income (GDP, GNP), Union Budget, Fiscal Deficit, and Banking reforms.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_civil_services', 'tax_exam_state_govt'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Indian Economy and Banking Awareness are decisive in IBPS/SBI/RBI Mains as well as SSC and UPSC prelims.',
      coreConcepts: [
        'Monetary Policy Committee (MPC) has 6 members (3 from RBI including Governor + 3 Government nominees) targeting 4% ± 2% CPI inflation.',
        'Quantitative RBI tools: Repo Rate, Reverse Repo, SDF, MSF, Bank Rate, CRR, SLR, Open Market Operations (OMO).',
        'GDP vs GNP: GNP = GDP + Net Factor Income from Abroad (NFIA).',
      ],
      formulas: [
        {
          id: 'gae_f1',
          title: 'National Income Identity',
          expression: 'NNP at Factor Cost = GDP_MP + NFIA - Depreciation - Net Indirect Taxes',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'gae_t1',
          title: 'Inflation Control Direction Rule',
          rule: 'To curb inflation (excess liquidity), RBI INCREASES Repo Rate and CRR. To boost growth during slowdown, RBI CUTS Repo Rate.',
          category: 'rule',
        },
      ],
      commonMistakes: [
        'Classifying Income Tax or GST changes as Monetary Policy (taxation and public expenditure belong to Fiscal Policy of the Government of India).',
      ],
      solvedExamples: [
        {
          id: 'gae_ex1',
          question: 'What is Primary Deficit in the Union Budget?',
          solution: 'Primary Deficit = Fiscal Deficit - Interest Payments on previous borrowings.',
        },
      ],
    }),
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_ga_ancient_medieval_history',
    subjectId: 'tax_subj_general_awareness',
    parentTopicId: null,
    chapterName: 'History & Heritage',
    chapterNameHi: 'इतिहास एवं संस्कृति',
    slug: 'ancient-medieval-history',
    name: 'Ancient & Medieval Indian History',
    nameHi: 'प्राचीन एवं मध्यकालीन भारतीय इतिहास',
    description: 'Indus Valley Civilization, Vedic period, Buddhism & Jainism, Maurya/Gupta empires, Delhi Sultanate, and Mughal administration.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Ancient and Medieval Indian History tests archaeological sites, dynastic chronologies, administrative terminology, and art/architecture from the Indus Valley through the Mughal era.',
      coreConcepts: [
        'Harappan site discoveries: Harappa (Daya Ram Sahni, Ravi river), Mohenjo-daro (RD Banerjee, Indus), Lothal (dockyard in Gujarat), Kalibangan (ploughed field, Rajasthan).',
        'Buddhist Councils: 1st at Rajgriha (Ajatashatru), 2nd at Vaishali (Kalasoka), 3rd at Pataliputra (Ashoka), 4th at Kundalvana/Kashmir (Kanishka).',
        'Mughal land revenue: Todar Mal’s Bandobast (Zabt system) dividing land into Polaj (annually cultivated), Parauti, Chachar, and Banjar.',
      ],
      formulas: [
        {
          id: 'gamh_f1',
          title: 'Buddhist Councils Chronology Formula',
          expression: 'Places: R-V-P-K  |  Kings: A-K-A-K (Ajatashatru, Kalasoka, Ashoka, Kanishka)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'gamh_t1',
          title: 'Delhi Sultanate Dynasties Chronology',
          rule: 'Gul Khile Toh Saans Lo → Ghulam (Slave, 1206-1290) → Khilji (1290-1320) → Tughlaq (1320-1414) → Sayyid (1414-1451) → Lodi (1451-1526).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Chandragupta Maurya (founder of Mauryan Dynasty, 322 BCE) with Chandragupta I (founder of Gupta Era, 319 CE).',
      ],
      solvedExamples: [
        {
          id: 'gamh_ex1',
          question: 'Which ruler introduced the Market Control Regulations and Chehra/Dagh system in the Delhi Sultanate?',
          solution: 'Alauddin Khilji (1296–1316).',
        },
      ],
    }),
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_ga_physical_geography',
    subjectId: 'tax_subj_general_awareness',
    parentTopicId: null,
    chapterName: 'Geography & Environment',
    chapterNameHi: 'भूगोल एवं पर्यावरण',
    slug: 'physical-geography-india',
    name: 'Indian Physical Geography & River Systems',
    nameHi: 'भारतीय भौतिक भूगोल एवं नदी तंत्र',
    description: 'Himalayan and Peninsular river basins, mountain passes, monsoon mechanics, soil classification, and national water resources.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Indian Geography assesses spatial geography, drainage systems, physiographic divisions (Himalayas, Northern Plains, Peninsular Plateau), and climatic patterns.',
      coreConcepts: [
        'Himalayan Rivers (Indus, Ganga, Brahmaputra) are perennial and antecedent; Peninsular Rivers (Godavari, Krishna, Mahanadi, Cauvery) are seasonal and rain-fed.',
        'South-West Monsoon brings over 75% of India’s rainfall between June and September via Arabian Sea and Bay of Bengal branches.',
        'Major Soil Types: Alluvial (largest, most fertile, Northern Plains), Black/Regur (volcanic, ideal for cotton), Red & Yellow (iron-rich), Laterite (high rainfall leaching).',
      ],
      formulas: [
        {
          id: 'gag_f1',
          title: 'River Length Order in India',
          expression: 'Ganga (2525 km) > Godavari (1465 km) > Krishna (1400 km) > Yamuna (1376 km) > Narmada (1312 km)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'gag_t1',
          title: 'Tropic of Cancer Passing States',
          rule: 'Mnemonic: "Mitra Par Gamchha Jhar" → Mizoram, Tripura, Paschim Bangal, Rajasthan, Gujarat, MP, Chhattisgarh, Jharkhand.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Calling Godavari "Dakshin Ganga" and Cauvery "Ganga of the South" interchangeably without checking exam board convention.',
      ],
      solvedExamples: [
        {
          id: 'gag_ex1',
          question: 'Through which Indian state does the river Brahmaputra enter India under the name Dihang?',
          solution: 'Arunachal Pradesh (after cutting through Namcha Barwa gorge).',
        },
      ],
    }),
    displayOrder: 5,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_ga_static_gk',
    subjectId: 'tax_subj_general_awareness',
    parentTopicId: null,
    chapterName: 'Static GK & Heritage',
    chapterNameHi: 'स्टैटिक सामान्य ज्ञान',
    slug: 'static-gk-culture',
    name: 'Static GK, National Parks & Indian Heritage',
    nameHi: 'स्टैटिक सामान्य ज्ञान, राष्ट्रीय उद्यान एवं धरोहर',
    description: 'National parks, biosphere reserves, classical dances, Ramsar wetland sites, UNESCO heritage list, and scientific awards.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Static GK questions test high-frequency factual knowledge in wildlife sanctuaries, UNESCO World Heritage monuments, dance forms, and landmark national appointments.',
      coreConcepts: [
        '8 Sangeet Natak Akademi Classical Dances: Bharatanatyam (TN), Kathak (North India), Kathakali (Kerala), Kuchipudi (AP), Odissi (Odisha), Sattriya (Assam), Manipuri (Manipur), Mohiniyattam (Kerala).',
        'First National Park in India: Hailey National Park (1936), now Jim Corbett National Park in Uttarakhand.',
        'Largest Ramsar Wetland in India: Sunderbans (West Bengal); Smallest: Renuka Wetland (Himachal Pradesh).',
      ],
      formulas: [
        {
          id: 'gask_f1',
          title: 'First in Independent India',
          expression: 'President: Dr. Rajendra Prasad | PM: Jawaharlal Nehru | Election Commissioner: Sukumar Sen',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'gask_t1',
          title: 'Floating National Park Landmark',
          rule: 'Keibul Lamjao National Park on Loktak Lake in Manipur is the world’s ONLY floating national park (home to the Sangai dancing deer).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Kathakali (dance drama with elaborate face paint) with Mohiniyattam (gentle solo dance by women) — both originate from Kerala.',
      ],
      solvedExamples: [
        {
          id: 'gask_ex1',
          question: 'In which state is the Kaziranga National Park, famous for the one-horned rhinoceros, situated?',
          solution: 'Assam.',
        },
      ],
    }),
    displayOrder: 6,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 5. PROFESSIONAL KNOWLEDGE (tax_subj_professional_knowledge)
  // Strict IT Officer / IT Specialist Officer Scope:
  // Chapter 1: Database, Software Engineering & Data Structures (PK-IT-001)
  // Chapter 2: Operating Systems & Computer Networks (PK-IT-002)
  // ============================================================================
  {
    id: 'tax_topic_prof_it_so',
    subjectId: 'tax_subj_professional_knowledge',
    parentTopicId: null,
    chapterName: 'Database, Software Engineering & Data Structures',
    chapterNameHi: 'डेटाबेस, सॉफ्टवेयर इंजीनियरिंग एवं डेटा स्ट्रक्चर',
    slug: 'specialist-officer-it-dbms',
    name: 'DBMS, Software Engineering & Data Structures',
    nameHi: 'डीबीएमएस, सॉफ्टवेयर इंजीनियरिंग एवं डेटा स्ट्रक्चर',
    description:
      'DBMS architecture, ER models, SQL joins/indexes, 1NF–BCNF normalization, ACID transactions, arrays/linked lists/stacks/queues/trees/graphs, Big-O complexity, OOP, SDLC, Agile, and software testing.',
    applicableExamIds: ['tax_exam_banking'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'DBMS, Software Engineering, and Data Structures constitute the core technical syllabus for IBPS Specialist Officer (IT Officer Scale-I), SBI Specialist Cadre Officer (IT), and RBI/NABARD IT Officer examinations. This module integrates relational database design, SQL query execution, algorithmic data structures, Object-Oriented Programming, and SDLC engineering practices.',
      introductionHi:
        'डीबीएमएस (DBMS), सॉफ्टवेयर इंजीनियरिंग और डेटा स्ट्रक्चर IBPS स्पेशलिस्ट ऑफिसर (IT Officer Scale-I) तथा SBI स्पेशलिस्ट कैडर ऑफिसर (IT) परीक्षाओं के मुख्य तकनीकी स्तंभ हैं। इस अध्याय में रिलेशनल डेटाबेस आर्किटेक्चर, SQL क्वेरीज़, नॉर्मलाइजेशन (1NF–BCNF), एल्गोरिदम जटिलता (Big-O), OOP और SDLC मॉडल शामिल हैं।',
      coreConcepts: [
        'DBMS Architecture & Relational Model: Three-schema architecture (Internal/Physical, Conceptual/Logical, External/View levels) providing Physical and Logical Data Independence; ER Model entities, attributes, cardinalities (1:1, 1:N, M:N), and Relational Algebra (Select σ, Project π, Union ∪, Set Difference −, Cartesian Product ×, Natural Join ⋈).',
        'SQL Commands & Query Processing: DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME), DML (SELECT, INSERT, UPDATE, DELETE), TCL (COMMIT, ROLLBACK, SAVEPOINT), DCL (GRANT, REVOKE); INNER, LEFT, RIGHT, FULL OUTER, and SELF Joins; Subqueries, Views, and B+ Tree Indexing.',
        'Database Normalization & Functional Dependencies: Armstrong’s Axioms, Closure of attribute sets (X⁺), Candidate/Primary/Foreign/Super Keys; 1NF (atomic attributes), 2NF (no partial dependency on candidate key), 3NF (no transitive dependency: X → A implies X is superkey or A is prime), BCNF (every determinant X → Y is a superkey).',
        'Transactions, Concurrency & Recovery: ACID properties (Atomicity via shadow paging/undo logs, Consistency via integrity constraints, Isolation via 2-Phase Locking & Timestamp Ordering, Durability via Write-Ahead Logging / ARIES recovery), conflict serializability, and distributed 2-Phase Commit.',
        'Data Structures, Algorithms & OOP: Linear structures (Arrays, Singly/Doubly/Circular Linked Lists, LIFO Stacks, FIFO/Priority Queues) and Non-linear structures (Binary Trees, BST, AVL Balanced Trees, Min/Max Heaps, Graphs with BFS/DFS, Dijkstra, Prim, Kruskal); Hashing & collision resolution; Searching & Sorting (Binary Search O(log n), Merge/Heap Sort O(n log n), Quick Sort average O(n log n)); OOP pillars (Encapsulation, Abstraction, Inheritance, Polymorphism).',
        'Software Engineering & SDLC: Waterfall, Iterative, Spiral (risk-driven), and Agile/Scrum frameworks; White-box (basis path, cyclomatic complexity V(G) = E − N + 2P) vs Black-box testing (equivalence partitioning, boundary value analysis); Regression, Unit, Integration, and Acceptance (Alpha/Beta) testing; Software maintenance & SCM.',
      ],
      coreConceptsHi: [
        'DBMS आर्किटेक्चर एवं रिलेशनल मॉडल: त्रि-स्तरीय स्कीमा (Internal, Conceptual, External) जो भौतिक और तार्किक डेटा स्वतंत्रता प्रदान करता है; ER मॉडल एवं रिलेशनल अल्जेब्रा (σ, π, ∪, −, ×, ⋈)।',
        'SQL कमांड और क्वेरी प्रोसेसिंग: DDL (CREATE, ALTER, DROP, TRUNCATE), DML (SELECT, INSERT, UPDATE, DELETE), TCL (COMMIT, ROLLBACK, SAVEPOINT), DCL (GRANT, REVOKE); Joins, Views और B+ Tree इंडेक्सिंग।',
        'डेटाबेस नॉर्मलाइजेशन एवं फंक्शनल डिपेंडेंसी: 1NF (परमाण्विक मान), 2NF (आंशिक निर्भरता का अभाव), 3NF (संक्रामक निर्भरता का अभाव), और BCNF (प्रत्येक निर्धारक एक सुपरकी होता है)।',
        'ट्रांजेक्शन एवं ACID गुण: Atomicity, Consistency, Isolation (2-Phase Locking), और Durability (Write-Ahead Logging)।',
        'डेटा स्ट्रक्चर, एल्गोरिदम एवं OOP: ऐरे, लिंक्ड लिस्ट, स्टैक (LIFO), क्यू (FIFO), बाइनरी सर्च ट्री (BST), हीप, ग्राफ (BFS/DFS), हैशिंग, Big-O समय जटिलता तथा OOP के 4 स्तंभ (एनकैप्सुलेशन, एब्स्ट्रैक्शन, इनहेरिटेंस, पॉलीमॉर्फिज्म)।',
        'सॉफ्टवेयर इंजीनियरिंग एवं SDLC: वॉटरफॉल, स्पाइरल (जोखिम-आधारित) और एजाइल/स्क्रम मॉडल; व्हाइट-बॉक्स (साइक्लोमैटिक जटिलता V(G) = E − N + 2P) बनाम ब्लैक-बॉक्स टेस्टिंग।',
      ],
      formulas: [
        {
          id: 'prof_f1',
          title: 'Binary Tree Maximum Nodes & Height Relation',
          titleHi: 'बाइनरी ट्री में अधिकतम नोड्स का सूत्र',
          expression: 'Max nodes at level L = 2^L  |  Max nodes in height h = 2^h − 1  |  Leaf nodes n₀ = n₂ + 1',
          note: 'For any full binary tree, number of leaf nodes (degree 0) is always 1 more than internal nodes of degree 2.',
          noteHi: 'पूर्ण बाइनरी ट्री में लीफ नोड्स (n₀) की संख्या डिग्री-2 वाले नोड्स (n₂) से सदैव 1 अधिक होती है।',
        },
        {
          id: 'prof_f2',
          title: 'Cyclomatic Complexity (McCabe Metric)',
          titleHi: 'मैककेब साइक्लोमैटिक जटिलता सूत्र',
          expression: 'V(G) = E − N + 2P  =  Number of Predicate Nodes (D) + 1',
          note: 'Determines the minimum number of independent basis paths required for 100% branch coverage in White-box testing.',
          noteHi: 'व्हाइट-बॉक्स टेस्टिंग में स्वतंत्र पथों की संख्या ज्ञात करने के लिए।',
        },
        {
          id: 'prof_f3',
          title: 'Sorting & Searching Time Complexity Benchmarks',
          titleHi: 'सॉर्टिंग और सर्चिंग एल्गोरिदम की समय जटिलता',
          expression: 'Binary Search: O(log n) | Merge/Heap Sort: O(n log n) | Quick Sort Worst: O(n²) | Hash Lookup: O(1) avg',
          note: 'Merge Sort requires O(n) auxiliary space and is stable; Heap Sort is in-place O(1) auxiliary space.',
          noteHi: 'मर्ज सॉर्ट स्थिर (Stable) है और O(n) अतिरिक्त स्पेस लेता है।',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'prof_t1',
          title: 'DDL vs DML vs TCL Command Filter',
          titleHi: 'DDL बनाम DML बनाम TCL कमांड पहचान ट्रिक',
          rule: 'DDL (Schema): CREATE, ALTER, DROP, TRUNCATE. DML (Rows): SELECT, INSERT, UPDATE, DELETE. TCL: COMMIT, ROLLBACK, SAVEPOINT. DCL: GRANT, REVOKE.',
          ruleHi: 'DDL (स्कीमा): CREATE, ALTER, DROP, TRUNCATE। DML (डेटा): SELECT, INSERT, UPDATE, DELETE। TCL: COMMIT, ROLLBACK, SAVEPOINT।',
          category: 'shortcut',
        },
        {
          id: 'prof_t2',
          title: 'Normal Form Rapid Identification Ladder',
          titleHi: 'नॉर्मल फॉर्म (1NF से 4NF) पहचानने की त्वरित सीढ़ी',
          rule: '1NF = No multivalued attributes | 2NF = No partial dependency | 3NF = No transitive dependency | BCNF = Every determinant is a candidate key | 4NF = No multivalued dependency.',
          ruleHi: '1NF = परमाण्विक मान | 2NF = आंशिक निर्भरता समाप्त | 3NF = संक्रामक निर्भरता समाप्त | BCNF = प्रत्येक निर्धारक कैंडिडेट कुंजी | 4NF = बहु-मान निर्भरता समाप्त।',
          category: 'shortcut',
        },
        {
          id: 'prof_t3',
          title: 'Tree Traversal Root Position Mnemonic',
          titleHi: 'ट्री ट्रैवर्सल (Inorder, Preorder, Postorder) नियम',
          rule: 'Preorder = Root–Left–Right (Root first) | Inorder = Left–Root–Right (gives sorted ascending order in BST!) | Postorder = Left–Right–Root (Root last).',
          ruleHi: 'BST का Inorder ट्रैवर्सल सदैव संख्याओं को आरोही (Sorted Ascending) क्रम में प्रिंट करता है।',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Treating TRUNCATE as a DML command (TRUNCATE is a DDL command that deallocates data pages and cannot use a WHERE clause, whereas DELETE is a row-by-row DML command).',
        'Assuming Quick Sort has O(n log n) worst-case complexity (Quick Sort degrades to O(n²) on already sorted arrays if the pivot is the first/last element; Merge Sort and Heap Sort guarantee O(n log n) worst case).',
        'Confusing Alpha Testing (performed at the developer’s site in a controlled environment) with Beta Testing (performed by real end-users at the customer’s site).',
      ],
      commonMistakesHi: [
        'TRUNCATE को DML कमांड मानना (TRUNCATE एक DDL कमांड है जिसमें WHERE क्लॉज का उपयोग नहीं हो सकता, जबकि DELETE एक DML कमांड है)।',
        'क्विक सॉर्ट की सबसे खराब स्थिति (Worst-case) को O(n log n) मानना (इसकी सबसे खराब स्थिति O(n²) होती है, जबकि मर्ज और हीप सॉर्ट हमेशा O(n log n) रहते हैं)।',
        'अल्फा टेस्टिंग (डेवलपर साइट पर) और बीटा टेस्टिंग (ग्राहक के वास्तविक वातावरण में) में भ्रम करना।',
      ],
      solvedExamples: [
        {
          id: 'prof_ex1',
          question: 'Which normal form eliminates transitive functional dependencies of non-prime attributes on candidate keys in a relational schema?',
          questionHi: 'रिलेशनल स्कीमा में कैंडिडेट कुंजी पर गैर-प्राइम विशेषताओं की संक्रामक निर्भरता (Transitive Dependency) को कौन-सा नॉर्मल फॉर्म समाप्त करता है?',
          solution:
            'Step 1: Recall that 2NF removes partial dependencies (non-prime attribute depending on part of a composite key).\nStep 2: 3NF removes transitive dependencies (Candidate Key → Non-Prime A → Non-Prime B).\nStep 3: Therefore, Third Normal Form (3NF) is the correct answer.',
          solutionHi:
            'चरण 1: 2NF आंशिक निर्भरता (Partial Dependency) को हटाता है।\nचरण 2: 3NF संक्रामक निर्भरता (Transitive Dependency) को समाप्त करता है।\nअतः तृतीय नॉर्मल फॉर्म (3NF) सही उत्तर है।',
        },
        {
          id: 'prof_ex2',
          question: 'A control flow graph of a software module has 11 edges and 9 nodes (single connected component). What is its McCabe Cyclomatic Complexity?',
          questionHi: 'एक सॉफ्टवेयर मॉड्यूल के कंट्रोल फ्लो ग्राफ में 11 किनारे (Edges) और 9 नोड्स (Nodes) हैं। इसकी साइक्लोमैटिक जटिलता क्या होगी?',
          solution:
            'Using McCabe’s formula V(G) = E − N + 2P with E = 11, N = 9, P = 1:\nV(G) = 11 − 9 + 2(1) = 4.',
          solutionHi:
            'सूत्र V(G) = E − N + 2P का उपयोग करने पर: V(G) = 11 − 9 + 2(1) = 4।',
        },
      ],
      importantFacts: [
        'In a Binary Search Tree (BST), In-order traversal (Left → Root → Right) always produces elements in sorted ascending order.',
        'B+ Trees store all data records exclusively in leaf nodes linked sequentially, making them the standard structure for RDBMS disk indexes.',
        'The Spiral Model (proposed by Barry Boehm) explicitly incorporates Risk Analysis in every iterative loop.',
        'FOREIGN KEY enforces Referential Integrity; PRIMARY KEY enforces Entity Integrity (UNIQUE + NOT NULL).',
      ],
      importantFactsHi: [
        'बाइनरी सर्च ट्री (BST) का In-order ट्रैवर्सल सदैव तत्वों को आरोही क्रम में देता है।',
        'B+ ट्री में सभी डेटा रिकॉर्ड केवल लीफ नोड्स में संग्रहीत होते हैं, इसलिए इसका उपयोग RDBMS इंडेक्सिंग में किया जाता है।',
        'बैरी बोहम द्वारा प्रस्तावित स्पाइरल मॉडल में जोखिम विश्लेषण (Risk Analysis) प्रमुख विशेषता है।',
        'फॉरेन की (Foreign Key) रेफरेंशियल इंटीग्रिटी और प्राइमरी की (Primary Key) एंटिटी इंटीग्रिटी सुनिश्चित करती है।',
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_pk_os_networks',
    subjectId: 'tax_subj_professional_knowledge',
    parentTopicId: null,
    chapterName: 'Operating Systems & Computer Networks',
    chapterNameHi: 'ऑपरेटिंग सिस्टम एवं कंप्यूटर नेटवर्क',
    slug: 'os-computer-networks',
    name: 'Operating Systems & Computer Networks',
    nameHi: 'ऑपरेटिंग सिस्टम एवं कंप्यूटर नेटवर्क',
    description:
      'OS process scheduling, synchronization, deadlocks, paging/virtual memory, disk scheduling, OSI & TCP/IP layers, IPv4/IPv6 CIDR subnetting, TCP/UDP, DNS/HTTP/SMTP protocols, and network security.',
    applicableExamIds: ['tax_exam_banking'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Operating Systems and Computer Networks form the second core pillar of the IBPS SO (IT Officer) and SBI SO (IT) specialist curriculum. Questions test process management, CPU & disk scheduling, virtual memory paging, OSI/TCP-IP protocol suites, IPv4/IPv6 CIDR subnetting, and enterprise network security.',
      introductionHi:
        'ऑपरेटिंग सिस्टम और कंप्यूटर नेटवर्क IBPS SO (IT Officer) एवं SBI SO (IT) पाठ्यक्रम का दूसरा मुख्य स्तंभ हैं। इसमें प्रोसेस शेड्यूलिंग, डेडलॉक, वर्चुअल मेमोरी पेजिंग, OSI/TCP-IP मॉडल, IPv4/IPv6 सबनेटिंग और नेटवर्क सुरक्षा से प्रश्न पूछे जाते हैं।',
      coreConcepts: [
        'OS Processes, Threads & CPU Scheduling: Process Control Block (PCB), user vs kernel threads, context switching; Preemptive vs Non-preemptive scheduling — FCFS (Convoy effect), SJF/SRTF (provably optimal minimum average waiting time), Priority Scheduling (Starvation solved via Aging), and Round Robin (Time Quantum for time-sharing systems).',
        'Process Synchronization & Deadlocks: Critical Section Problem (Mutual Exclusion, Progress, Bounded Waiting), Semaphores (wait/P and signal/V) & Mutex locks; Four necessary Coffman Deadlock conditions (Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait) and Dijkstra’s Banker’s Algorithm for deadlock avoidance.',
        'Memory Management, Virtual Memory & Disk Scheduling: Contiguous allocation (Internal vs External Fragmentation, Compaction), Paging (Page Table, TLB hit ratio) & Segmentation; Demand Paging & Page Replacement Algorithms — FIFO (suffers from Belady’s Anomaly), Optimal (lowest page faults), and LRU (Stack algorithm, immune to Belady’s Anomaly); Thrashing & Working Set Model; Disk Scheduling (FCFS, SSTF, SCAN/Elevator, C-SCAN, LOOK).',
        'OSI 7-Layer & TCP/IP Architecture: Physical (bits, hubs/repeaters), Data Link (frames, MAC 48-bit address, switches/bridges, CSMA/CD, VLANs), Network (packets, IP logical routing, routers, ICMP, ARP/RARP, OSPF/BGP/RIP), Transport (segments/datagrams, port numbers, TCP reliable 3-way handshake vs UDP connectionless), Session, Presentation (encryption/compression), and Application (HTTP/443 HTTPS, DNS/53, DHCP/67-68, FTP/20-21, SSH/22, Telnet/23, SMTP/25, POP3/110, IMAP/143, SNMP/161).',
        'IPv4, IPv6 & CIDR Subnetting: Classful addressing (Class A: 1–126, B: 128–191, C: 192–223, D: Multicast 224–239, E: 240–255; 127.0.0.1 loopback) and Classless Inter-Domain Routing (CIDR /n); Private IP ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) & NAT; IPv6 128-bit hexadecimal addressing.',
        'Network Security, Cryptography & Cloud Virtualization: Symmetric encryption (AES, DES) vs Asymmetric public-key cryptography (RSA, Diffie-Hellman, ECC); Digital Signatures & SHA hashing; Packet-filtering vs Stateful Inspection Firewalls, IDS/IPS, VPN (IPsec), TLS/SSL, and Hypervisors (Type-1 Bare Metal vs Type-2 Hosted).',
      ],
      coreConceptsHi: [
        'प्रोसेस, थ्रेड्स एवं CPU शेड्यूलिंग: PCB, FCFS, SJF/SRTF (न्यूनतम औसत प्रतीक्षा समय), प्रायोरिटी शेड्यूलिंग (Aging द्वारा Starvation का समाधान) और राउंड रॉबिन।',
        'प्रोसेस सिंक्रोनाइज़ेशन एवं डेडलॉक: क्रिटिकल सेक्शन, सेमाफोर, और डेडलॉक की 4 कॉफमैन शर्तें (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait) तथा बैंकर्स एल्गोरिदम।',
        'मेमोरी प्रबंधन एवं वर्चुअल मेमोरी: पेजिंग (TLB), सेगमेंटेशन, पेज रिप्लेसमेंट (FIFO में बेलाडी की विसंगति, LRU और Optimal) तथा डिस्क शेड्यूलिंग (SSTF, SCAN, C-SCAN)।',
        'OSI 7-लेयर एवं TCP/IP मॉडल: फिजिकल, डेटा लिंक (MAC, स्विच), नेटवर्क (IP, राउटर, ARP), ट्रांसपोर्ट (TCP बनाम UDP), सेशन, प्रेजेंटेशन और एप्लीकेशन लेयर प्रोटोकॉल (DNS, HTTP, HTTPS, FTP, SSH, SMTP)।',
        'IPv4, IPv6 एवं CIDR सबनेटिंग: क्लास A–E रेंज, प्राइवेट IP रेंज, CIDR (/n) में कुल होस्ट = 2^(32−n) − 2 तथा 128-बिट IPv6।',
        'नेटवर्क सुरक्षा एवं क्लाउड वर्चुअलाइजेशन: सममित (AES) बनाम असममित (RSA) एन्क्रिप्शन, फ़ायरवॉल, VPN (IPsec), TLS/SSL और टाइप-1/टाइप-2 हाइपरवाइज़र।',
      ],
      formulas: [
        {
          id: 'pos_f1',
          title: 'Usable Hosts & Subnets in IPv4 CIDR (/n)',
          titleHi: 'IPv4 CIDR (/n) में उपयोग योग्य होस्ट का सूत्र',
          expression: 'Host Bits h = 32 − n  |  Total IPv4 Addresses = 2^h  |  Usable Hosts = 2^(32 − n) − 2',
          note: 'Subtract 2 for the Network Address (all host bits 0) and Broadcast Address (all host bits 1).',
          noteHi: 'नेटवर्क आईडी और ब्रॉडकास्ट पते के लिए 2 घटाया जाता है।',
        },
        {
          id: 'pos_f2',
          title: 'Effective Memory Access Time (EMAT with TLB)',
          titleHi: 'प्रभावी मेमोरी एक्सेस समय (EMAT)',
          expression: 'EMAT = h × (T_tlb + T_mem) + (1 − h) × (T_tlb + 2 × T_mem)',
          note: 'Where h is TLB hit ratio, T_tlb is TLB lookup time, and T_mem is main memory access time (single-level page table).',
          noteHi: 'जहाँ h = TLB हिट अनुपात, T_tlb = TLB एक्सेस समय, और T_mem = मुख्य मेमोरी समय है।',
        },
        {
          id: 'pos_f3',
          title: 'CPU Scheduling Turnaround & Waiting Time',
          titleHi: 'टर्नअराउंड समय और प्रतीक्षा समय सूत्र',
          expression: 'Turnaround Time (TAT) = Completion Time − Arrival Time  |  Waiting Time (WT) = TAT − Burst Time',
          note: 'Response Time = First CPU Allocation Time − Arrival Time.',
          noteHi: 'प्रतीक्षा समय (WT) = टर्नअराउंड समय (TAT) − बर्स्ट समय (BT)।',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'pos_t1',
          title: 'TCP 3-Way Handshake & Standard Port Map',
          titleHi: 'TCP 3-वे हैंडशेक एवं प्रमुख पोर्ट नंबर',
          rule: 'Handshake: SYN → SYN-ACK → ACK. Key Ports: FTP (20 Data, 21 Control), SSH (22), Telnet (23), SMTP (25), DNS (53), DHCP (67/68), HTTP (80), POP3 (110), IMAP (143), HTTPS (443).',
          ruleHi: 'प्रमुख पोर्ट: FTP (20/21), SSH (22), Telnet (23), SMTP (25), DNS (53), DHCP (67/68), HTTP (80), HTTPS (443)।',
          category: 'shortcut',
        },
        {
          id: 'pos_t2',
          title: 'Belady’s Anomaly Immunity Rule',
          titleHi: 'बेलाडी की विसंगति (Belady’s Anomaly) पहचान ट्रिक',
          rule: 'Only FIFO page replacement suffers from Belady’s Anomaly (increasing page frames increases page faults). Stack algorithms like LRU and Optimal NEVER suffer from Belady’s Anomaly!',
          ruleHi: 'केवल FIFO पेज रिप्लेसमेंट में बेलाडी की विसंगति होती है; LRU और Optimal एल्गोरिदम में यह कभी नहीं होती।',
          category: 'trap',
        },
        {
          id: 'pos_t3',
          title: 'Collision Domain vs Broadcast Domain Device Split',
          titleHi: 'हब, स्विच और राउटर का डोमेन नियम',
          rule: 'Hub (Layer 1): 1 Collision Domain, 1 Broadcast Domain. Switch (Layer 2): Separate Collision Domain per port, 1 Broadcast Domain. Router (Layer 3): Separates BOTH Collision and Broadcast Domains.',
          ruleHi: 'स्विच (Layer 2) कोलिजन डोमेन को विभाजित करता है, जबकि राउटर (Layer 3) ब्रॉडकास्ट डोमेन को भी विभाजित करता है।',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Hub (Physical layer broadcast device) with Switch (Data Link layer MAC frame forwarding device) or Router (Network layer IP packet routing device).',
        'Forgetting to subtract 2 when asked for "usable host addresses" in a subnet vs "total IP addresses" in a block.',
        'Confusing Internal Fragmentation (wasted space inside fixed-size allocated partitions/pages) with External Fragmentation (scattered free memory blocks between variable partitions/segments).',
      ],
      commonMistakesHi: [
        'हब (लेयर 1), स्विच (लेयर 2 - MAC पता) और राउटर (लेयर 3 - IP पता) की कार्यप्रणाली में भ्रम करना।',
        'सबनेट में "उपयोग योग्य होस्ट" निकालते समय 2^(32−n) से 2 घटाना भूल जाना।',
        'इंटरनल फ्रैगमेंटेशन (पेजिंग में) और एक्सटर्नल फ्रैगमेंटेशन (सेगमेंटेशन में) के बीच अंतर न समझना।',
      ],
      solvedExamples: [
        {
          id: 'pos_ex1',
          question: 'How many usable host IPv4 addresses are available in a network with subnet mask 255.255.255.192 (/26)?',
          questionHi: 'सबनेट मास्क 255.255.255.192 (/26) वाले नेटवर्क में कितने उपयोग योग्य (Usable) होस्ट IPv4 पते उपलब्ध हैं?',
          solution:
            'Step 1: 255.255.255.192 corresponds to prefix /26 (since 192 = 11000000₂ gives 2 network bits in the 4th octet: 24 + 2 = 26).\nStep 2: Remaining host bits h = 32 − 26 = 6.\nStep 3: Usable hosts = 2⁶ − 2 = 64 − 2 = 62.',
          solutionHi:
            'चरण 1: 255.255.255.192 का अर्थ /26 प्रीफिक्स है, अतः होस्ट बिट्स h = 32 − 26 = 6।\nचरण 2: कुल उपयोग योग्य होस्ट = 2⁶ − 2 = 64 − 2 = 62।',
        },
        {
          id: 'pos_ex2',
          question: 'If TLB hit ratio is 80%, TLB access time is 10 ns, and main memory access time is 100 ns, find the Effective Memory Access Time (EMAT).',
          questionHi: 'यदि TLB हिट अनुपात 80% है, TLB एक्सेस समय 10 ns है, और मुख्य मेमोरी एक्सेस समय 100 ns है, तो प्रभावी मेमोरी एक्सेस समय (EMAT) ज्ञात करें।',
          solution:
            'EMAT = 0.80 × (10 + 100) + 0.20 × (10 + 2 × 100) = 0.80 × 110 + 0.20 × 210 = 88 + 42 = 130 ns.',
          solutionHi:
            'EMAT = 0.80 × (10 + 100) + 0.20 × (10 + 200) = 88 + 42 = 130 ns।',
        },
      ],
      importantFacts: [
        'Shortest Remaining Time First (SRTF) gives the minimum possible average waiting time among all CPU scheduling algorithms.',
        'ARP (Address Resolution Protocol) resolves a known 32-bit IPv4 address into a 48-bit physical MAC address.',
        'DHCP uses UDP ports 67 (Server) and 68 (Client) and follows the DORA sequence: Discover → Offer → Request → Acknowledge.',
        'Thrashing occurs when a process spends more time paging (swapping pages in and out of disk) than executing instructions.',
      ],
      importantFactsHi: [
        'SRTF (Shortest Remaining Time First) सभी CPU शेड्यूलिंग एल्गोरिदम में न्यूनतम औसत प्रतीक्षा समय प्रदान करता है।',
        'ARP प्रोटोकॉल 32-बिट तार्किक IPv4 पते को 48-बिट भौतिक MAC पते में बदलता है।',
        'DHCP प्रोटोकॉल DORA क्रम (Discover → Offer → Request → Acknowledge) का पालन करता है।',
        'जब कोई प्रोसेस निष्पादन से अधिक समय पेज स्वैपिंग में बिताता है, तो उसे थ्रैशिंग (Thrashing) कहते हैं।',
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  // Retired non-IT Professional Knowledge records preserved as archived/inactive for safe historical attempt reconciliation
  {
    id: 'tax_topic_prof_pedagogy',
    subjectId: 'tax_subj_professional_knowledge',
    parentTopicId: null,
    chapterName: 'Teaching Aptitude & Pedagogy',
    chapterNameHi: 'शिक्षण अभिक्षमता एवं बाल विकास',
    slug: 'teaching-aptitude-cdp',
    name: 'Child Development, NEP 2020 & Teaching Pedagogy',
    nameHi: 'बाल विकास, NEP 2020 एवं शिक्षण शास्त्र',
    description: 'Retired non-IT historical topic retained for student attempt preservation.',
    applicableExamIds: ['tax_exam_state_govt'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Child Development and Pedagogy (CDP) and Research/Teaching Aptitude are central to CTET, State TET, and UGC NET Paper-1.',
      coreConcepts: [
        'NEP 2020 curricular structure: 5 (Foundational: ages 3–8) + 3 (Preparatory: classes 3–5) + 3 (Middle: classes 6–8) + 4 (Secondary: classes 9–12).',
        'Piaget (Cognitive Constructivism: 4 stages) vs Vygotsky (Socio-Cultural theory: ZPD & Scaffolding).',
      ],
      formulas: [
        {
          id: 'ped_f1',
          title: 'Intelligence Quotient (Terman Formula)',
          expression: 'IQ = (Mental Age / Chronological Age) × 100',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'ped_t1',
          title: 'Child-Centric Positive Tag Words',
          rule: 'In pedagogy MCQs, options emphasizing "active exploration", "divergent thinking", "scaffolding", and "formative diagnostic feedback" are strongly favored over rote memorization.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Assessment OF Learning (Summative) with Assessment FOR Learning (Formative).',
      ],
      solvedExamples: [
        {
          id: 'ped_ex1',
          question: 'A child has a Mental Age of 12 years and a Chronological Age of 10 years. Calculate their IQ.',
          solution: 'IQ = (12 / 10) × 100 = 120.',
        },
      ],
    }),
    displayOrder: 3,
    isActive: false,
    isArchived: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_pk_marketing_management',
    subjectId: 'tax_subj_professional_knowledge',
    parentTopicId: null,
    chapterName: 'Marketing & Management Core',
    chapterNameHi: 'विपणन एवं प्रबंधन',
    slug: 'marketing-management-stp',
    name: 'Marketing Management, STP & Brand Strategy',
    nameHi: 'विपणन प्रबंधन, एसटीपी एवं ब्रांड रणनीति',
    description: 'Retired non-IT historical topic retained for student attempt preservation.',
    applicableExamIds: ['tax_exam_banking'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Marketing Management is the technical core for IBPS SO Marketing Officer and PSU management trainee exams.',
      coreConcepts: [
        'Traditional 4Ps (Product, Price, Place, Promotion) expanded to 7Ps for Services (+ People, Process, Physical Evidence).',
        'STP Framework: Market Segmentation → Targeting → Market Positioning.',
      ],
      formulas: [
        {
          id: 'mkt_f1',
          title: 'Customer Lifetime Value (CLV)',
          expression: 'CLV = (Average Purchase Value × Purchase Frequency) × Customer Lifespan',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'mkt_t1',
          title: 'BCG Matrix Quadrants',
          rule: 'Stars (High growth, High share) | Cash Cows (Low growth, High share) | Question Marks (High growth, Low share) | Dogs (Low growth, Low share).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Push Strategy (incentivizing channel wholesalers/dealers) with Pull Strategy (consumer advertising to pull demand).',
      ],
      solvedExamples: [
        {
          id: 'mkt_ex1',
          question: 'In the BCG Matrix, which business unit generates substantial cash surplus with minimal investment need in a mature market?',
          solution: 'Cash Cow.',
        },
      ],
    }),
    displayOrder: 4,
    isActive: false,
    isArchived: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_pk_agriculture_sciences',
    subjectId: 'tax_subj_professional_knowledge',
    parentTopicId: null,
    chapterName: 'Agricultural Science & Agronomy',
    chapterNameHi: 'कृषि विज्ञान एवं सस्य विज्ञान',
    slug: 'agricultural-sciences-afo',
    name: 'Agronomy, Soil Science & Government Schemes',
    nameHi: 'सस्य विज्ञान, मृदा विज्ञान एवं कृषि योजनाएँ',
    description: 'Retired non-IT historical topic retained for student attempt preservation.',
    applicableExamIds: ['tax_exam_banking'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Agricultural Science forms the technical paper for IBPS AFO (Agricultural Field Officer) and state agriculture assistant director examinations.',
      coreConcepts: [
        'Crop Seasons in India: Kharif, Rabi, and Zaid.',
        'Ideal NPK ratio for cereal crops in India: 4 : 2 : 1.',
      ],
      formulas: [
        {
          id: 'agr_f1',
          title: 'Fertilizer Dose Calculation Formula',
          expression: 'Quantity of Urea (kg) = (Recommended N in kg × 100) / 46',
          note: 'Urea contains 46% Nitrogen by weight.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'agr_t1',
          title: 'PMFBY Farmer Premium Rates Mnemonic',
          rule: 'Kharif = 2% | Rabi = 1.5% | Commercial / Horticulture = 5%.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing leguminous nitrogen fixation by Rhizobium in root nodules with free-living Azotobacter in soil.',
      ],
      solvedExamples: [
        {
          id: 'agr_ex1',
          question: 'What is the percentage of nitrogen contained in agricultural grade Urea fertilizer?',
          solution: '46% N.',
        },
      ],
    }),
    displayOrder: 5,
    isActive: false,
    isArchived: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 6. SPEED MATHS (tax_subj_speed_maths)
  // Chapters: Rapid Calculation & Approximation, Number Series & Inequalities
  // ============================================================================
  {
    id: 'tax_topic_speed_approx',
    subjectId: 'tax_subj_speed_maths',
    parentTopicId: null,
    chapterName: 'Rapid Calculation & Approximation',
    chapterNameHi: 'त्वरित गणना एवं सन्निकटन',
    slug: 'approximation-and-mental-math',
    name: 'Approximation, Squares, Cubes & Percentage Splits',
    nameHi: 'सन्निकटन, वर्ग, घन एवं प्रतिशत विभाजन',
    description: 'Vedic multiplication, base-100 squares, cube roots, and banking approximation sets.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Speed Maths trains sub-20-second mental calculation for Banking Prelims (IBPS PO/Clerk, SBI PO/Clerk) where 10–15 questions come directly from Simplification and Approximation.',
      coreConcepts: [
        'Memorize squares up to 40, cubes up to 25, and reciprocal percentages up to 1/20.',
        'Split-and-Merge percentage: Break 56% into (50% + 5% + 1%) or (60% - 4%).',
      ],
      formulas: [
        {
          id: 'spd_f1',
          title: 'Square of Numbers Ending in 5',
          expression: '(10n + 5)² = [n × (n + 1)] concatenated with 25',
          note: 'Example: 65² → 6×7 = 42 → 4225.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'spd_t1',
          title: 'Base-50 & Base-100 Squaring',
          rule: 'For (100 ± d)²: Add/subtract d from the number, then append d² (2 digits). Example: 96² (d = -4) → (96 - 4) | 16 = 9216.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Rounding both numbers UP in multiplication (if one number is rounded up slightly, round the other down slightly to minimize error).',
      ],
      solvedExamples: [
        {
          id: 'spd_ex1',
          question: 'Find the approximate value of: 24.98% of 639.95 + √(1224.8) = ?',
          solution: '(1/4) × 640 + √1225 = 160 + 35 = 195.',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_speed_series_quad',
    subjectId: 'tax_subj_speed_maths',
    parentTopicId: null,
    chapterName: 'Number Series & Quadratic Comparisons',
    chapterNameHi: 'संख्या श्रृंखला एवं द्विघात तुलना',
    slug: 'wrong-number-series-quadratics',
    name: 'Missing/Wrong Number Series & Quadratic Inequality',
    nameHi: 'लुप्त/गलत संख्या श्रृंखला एवं द्विघात असमिका',
    description: 'Banking wrong-number series patterns and 5-second quadratic root comparisons.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Missing/Wrong Number Series and Quadratic Inequalities together provide 10 high-speed marks in every IBPS and SBI Prelims paper.',
      coreConcepts: [
        'In Wrong Number Series, compute at least 4 consecutive differences so the broken link between two adjacent differences reveals the wrong term.',
        'In Quadratic Comparisons, compare both roots of X against both roots of Y before deciding > , < , ≥ , ≤ , or C&D.',
      ],
      formulas: [
        {
          id: 'spds_f1',
          title: 'n³ ± n and n² ± n Benchmarks',
          expression: 'n³ - n: 0, 6, 24, 60, 120, 210  |  n³ + n: 2, 10, 30, 68, 130, 222',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'spds_t1',
          title: 'Two Negative Constants = Instant C&D',
          rule: 'In ax² + bx + c₁ = 0 and dy² + ey + c₂ = 0, if both c₁ and c₂ are negative, each equation has one positive and one negative root—so the relationship is ALWAYS x = y or Cannot be Determined!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Blaming the second term when the first difference is wrong (check whether the 2nd difference is also wrong before deciding which term is the culprit).',
      ],
      solvedExamples: [
        {
          id: 'spds_ex1',
          question: 'Find the wrong number in the series: 10, 14, 23, 39, 65, 100.',
          solution: 'Differences are +4 (2²), +9 (3²), +16 (4²), +26 (should be +25 = 5²), +35 (should be +36 = 6²). Hence 65 is wrong (should be 39 + 25 = 64).',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_sm_squares_cubes_tricks',
    subjectId: 'tax_subj_speed_maths',
    parentTopicId: null,
    chapterName: 'Powers, Roots & Surds',
    chapterNameHi: 'घात, वर्गमूल एवं घनमूल',
    slug: 'squares-cubes-speed-tricks',
    name: 'Squares, Cubes & Roots Speed Tricks',
    nameHi: 'वर्ग, घन एवं मूल निकालने की त्वरित ट्रिक्स',
    description: 'Base-50 and Base-100 squares, unit-digit pairing for square roots, and rapid cube root extraction.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Squares, Cubes, and Roots speed tricks enable solving quantitative simplification sets in banking and SSC exams without scratch-pad multiplication.',
      coreConcepts: [
        'Numbers ending in 5: (N5)² = [N × (N + 1)] followed by 25 (e.g., 75² = 7 × 8 | 25 = 5625).',
        'Base-50 Squares: (50 ± x)² = (25 ± x) | x² (e.g., 54² = 25 + 4 | 16 = 2916).',
        'Cube Roots: Cubes have unique unit digits (1→1, 2→8, 3→7, 4→4, 5→5, 6→6, 7→3, 8→2, 9→9, 0→0). Strike off last 3 digits and match the nearest cube.',
      ],
      formulas: [
        {
          id: 'sqc_f1',
          title: 'Base-100 Square Rule',
          expression: '(100 + x)² = (100 + 2x) | x²  (e.g., 106² = 112 | 36 = 11236)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'sqc_t1',
          title: 'Digital Root Elimination',
          rule: 'A perfect square can only have a digital sum of 1, 4, 7, or 9. If a number’s digital sum is 2, 3, 5, 6, or 8, it CANNOT be a perfect square!',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Forgetting that numbers ending in 2, 3, 7, or 8 can NEVER be perfect squares.',
      ],
      solvedExamples: [
        {
          id: 'sqc_ex1',
          question: 'Find the cube root of 175616.',
          solution: 'Last digit is 6 → unit digit of cube root is 6. Strike out 616, remaining number is 175. Nearest cube ≤ 175 is 5³ = 125. Hence ∛175616 = 56.',
        },
      ],
    }),
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_sm_percentage_fractions_speed',
    subjectId: 'tax_subj_speed_maths',
    parentTopicId: null,
    chapterName: 'Rapid Calculation & Approximation',
    chapterNameHi: 'त्वरित गणना एवं सन्निकटन',
    slug: 'fractions-percentage-speed',
    name: 'Fraction-to-Percentage Rapid Splits',
    nameHi: 'भिन्न-प्रतिशत रूपांतरण एवं त्वरित गणना',
    description: 'Fraction values from 1/2 to 1/20, percentage split method (10%, 5%, 1%), and product constancy rules.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Converting percentages directly into standard fractions reduces complex multiplication into quick mental division.',
      coreConcepts: [
        'Essential Fraction Table: 1/6 = 16.66%, 1/7 = 14.28%, 1/8 = 12.5%, 1/9 = 11.11%, 1/11 = 9.09%, 1/12 = 8.33%, 1/14 = 7.14%, 1/16 = 6.25%.',
        'Percentage Split Method: Calculate 43% of 620 as 50% (310) - 10% (62) + 3% (18.6) = 266.6.',
        'A% of B = B% of A: 68% of 25 = 25% of 68 = 68 / 4 = 17.',
      ],
      formulas: [
        {
          id: 'fps_f1',
          title: 'Product Constancy (AB Rule)',
          expression: 'If A increases by x/(y + x), B must decrease by x/y to keep product constant.',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'fps_t1',
          title: 'Swap Percentages for Instant Mental Math',
          rule: 'Whenever computing X% of Y looks clumsy, immediately check Y% of X! (e.g. 84% of 50 = 50% of 84 = 42).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing 1/7 (14.28%) with 1/14 (7.14%).',
      ],
      solvedExamples: [
        {
          id: 'fps_ex1',
          question: 'Calculate 37.5% of 640 mentally.',
          solution: '37.5% = 3 × 12.5% = 3/8. So, (3/8) × 640 = 3 × 80 = 240.',
        },
      ],
    }),
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 7. COMPUTER KNOWLEDGE (tax_subj_computer)
  // Chapters: Hardware & OS, Networking, DBMS & Cybersecurity
  // ============================================================================
  {
    id: 'tax_topic_comp_fundamentals',
    subjectId: 'tax_subj_computer',
    parentTopicId: null,
    chapterName: 'Hardware, Memory & Operating Systems',
    chapterNameHi: 'हार्डवेयर, मेमोरी एवं ऑपरेटिंग सिस्टम',
    slug: 'computer-architecture-os',
    name: 'Hardware, Memory & Operating Systems',
    nameHi: 'हार्डवेयर, मेमोरी एवं ऑपरेटिंग सिस्टम',
    description: 'CPU architecture, memory hierarchy, OS process management, number conversions, and MS Office shortcuts.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Computer Architecture, Memory Hierarchy, and MS Office Keyboard Shortcuts are mandatory qualifying sections in SSC CGL Tier-2, CHSL Tier-2, and RRB PO/Clerk Mains.',
      coreConcepts: [
        'Memory Speed Hierarchy (Fastest to Slowest): CPU Registers → L1/L2/L3 Cache (SRAM) → Main Memory (DRAM) → SSD → Magnetic HDD.',
        'Volatile memory (loses data on power off): RAM, Cache, Registers. Non-volatile: ROM, EEPROM, Flash, SSD.',
      ],
      formulas: [
        {
          id: 'comp_f1',
          title: 'Binary Storage Units',
          expression: '1 Nibble = 4 Bits  |  1 Byte = 8 Bits  |  1 KB = 1024 Bytes (2¹⁰)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'comp_t1',
          title: 'High-Frequency MS Office Shortcuts',
          rule: 'Ctrl+K = Hyperlink; F7 = Spell Check; Shift+F7 = Thesaurus; Ctrl+M = New Slide (PowerPoint); F12 = Save As; Ctrl+; = Current Date (Excel).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing SRAM (Static RAM — used for fast CPU Cache, no refresh needed) with DRAM (Dynamic RAM — used for main RAM, requires constant capacitor refresh).',
      ],
      solvedExamples: [
        {
          id: 'comp_ex1',
          question: 'Convert binary 110101₂ to decimal.',
          solution: '32 + 16 + 0 + 4 + 0 + 1 = 53.',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_comp_networking',
    subjectId: 'tax_subj_computer',
    parentTopicId: null,
    chapterName: 'Networking, Internet & Cybersecurity',
    chapterNameHi: 'नेटवर्किंग, इंटरनेट एवं साइबर सुरक्षा',
    slug: 'networking-and-security',
    name: 'Networking, Internet & Cybersecurity',
    nameHi: 'नेटवर्किंग, इंटरनेट एवं साइबर सुरक्षा',
    description: 'OSI 7-layer model, TCP/IP protocols, port numbers, IPv4/IPv6, networking devices, and malware threats.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'Networking and Cybersecurity cover the 7-layer OSI model, hardware devices per layer, standard port numbers, and cyber threat classification.',
      coreConcepts: [
        'OSI 7 Layers (Bottom to Top): Physical → Data Link → Network → Transport → Session → Presentation → Application.',
        'Devices by Layer: Hub/Repeater (Layer 1: Physical); Switch/Bridge (Layer 2: Data Link — MAC address); Router (Layer 3: Network — IP address); Gateway (All layers).',
      ],
      formulas: [
        {
          id: 'compn_f1',
          title: 'IPv4 vs IPv6 & MAC Address Lengths',
          expression: 'IPv4 = 32-bit (4 Bytes)  |  MAC = 48-bit (6 Bytes)  |  IPv6 = 128-bit (16 Bytes)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'compn_t1',
          title: 'OSI 7 Layers Mnemonic',
          rule: '"Please Do Not Throw Sausage Pizza Away" → Physical, Data Link, Network, Transport, Session, Presentation, Application.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Mapping Switch to the Network Layer (a standard Switch operates at Layer 2 Data Link using MAC addresses; a Router operates at Layer 3 Network using IP addresses).',
      ],
      solvedExamples: [
        {
          id: 'compn_ex1',
          question: 'Which protocol translates human-readable domain names into IP addresses?',
          solution: 'DNS (Domain Name System, operating on port 53).',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_comp_office_productivity',
    subjectId: 'tax_subj_computer',
    parentTopicId: null,
    chapterName: 'Office Productivity & Utilities',
    chapterNameHi: 'कार्यालय उत्पादकता एवं शॉर्टकट',
    slug: 'ms-office-productivity',
    name: 'MS Office Suite & Productivity Shortcuts',
    nameHi: 'एमएस ऑफिस सूट एवं उत्पादकता शॉर्टकट',
    description: 'Word formatting, Excel functions (VLOOKUP, SUMIFS), PowerPoint slide design, and keyboard navigation shortcuts.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Microsoft Office applications (Word, Excel, PowerPoint) and keyboard shortcuts are tested heavily in SSC CGL/CHSL Tier-2, IBPS RRB Mains, and Court Assistant exams.',
      coreConcepts: [
        'Excel core formulas: VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup]), COUNTIF, CONCATENATE, Absolute referencing ($A$1).',
        'Word essentials: Mail Merge, Track Changes, Headers/Footers, Page Breaks (Ctrl+Enter).',
        'PowerPoint: Master Slides, Slide Transitions, F5 (Start slideshow), Shift+F5 (Start from current slide).',
      ],
      formulas: [
        {
          id: 'compo_f1',
          title: 'Excel Absolute Cell Referencing',
          expression: '$A$1 locks column & row | $A1 locks column only | A$1 locks row only',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'compo_t1',
          title: 'Golden Excel Keyboard Shortcuts',
          rule: 'F4 = Repeat last action / Toggle absolute reference ($); Alt + = = AutoSum; Ctrl + 1 = Format Cells dialog.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Setting the 4th parameter of VLOOKUP to TRUE (Approximate match) instead of FALSE (Exact match) for unique lookups.',
      ],
      solvedExamples: [
        {
          id: 'compo_ex1',
          question: 'Which key combination in Microsoft Excel inserts the current system date into the selected cell?',
          solution: 'Ctrl + ; (Semicolon).',
        },
      ],
    }),
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_comp_emerging_tech',
    subjectId: 'tax_subj_computer',
    parentTopicId: null,
    chapterName: 'Modern Computing & Emerging Tech',
    chapterNameHi: 'आधुनिक कम्प्यूटिंग एवं उभरती तकनीक',
    slug: 'cloud-ai-emerging-tech',
    name: 'Cloud Computing, AI & Modern Digital Tech',
    nameHi: 'क्लाउड कम्प्यूटिंग, एआई एवं आधुनिक डिजिटल तकनीक',
    description: 'Cloud deployment models (IaaS, PaaS, SaaS), Artificial Intelligence fundamentals, IoT, and Blockchain basics.',
    applicableExamIds: ['tax_exam_banking', 'tax_exam_ssc'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Emerging digital technologies evaluate student comprehension of modern computing paradigms including Cloud service architectures, AI/ML concepts, and cyber ledger integrity.',
      coreConcepts: [
        'Cloud Service Models: IaaS (Infrastructure as a Service: AWS EC2), PaaS (Platform: Google App Engine), SaaS (Software: Google Workspace, Microsoft 365).',
        'Artificial Intelligence: Machine Learning, Deep Learning, Neural Networks, Natural Language Processing (NLP).',
        'Blockchain: Decentralized, immutable distributed ledger secured by cryptographic hash pointers (SHA-256).',
      ],
      formulas: [
        {
          id: 'compe_f1',
          title: 'Cloud Service Hierarchy Formula',
          expression: 'SaaS (User manages nothing) > PaaS (Manages App & Data) > IaaS (Manages OS, Runtime, App, Data)',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'compe_t1',
          title: 'IaaS vs PaaS vs SaaS Distinction',
          rule: 'If you rent virtual machines/storage = IaaS. If you deploy code without managing servers = PaaS. If you access ready software via browser = SaaS.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Classifying Gmail or Dropbox as PaaS (they are SaaS applications accessed by end-users).',
      ],
      solvedExamples: [
        {
          id: 'compe_ex1',
          question: 'Which cloud computing service model provides customers with virtual machines, storage, and raw networking infrastructure?',
          solution: 'IaaS (Infrastructure as a Service).',
        },
      ],
    }),
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // 8. SCIENCE & HINDI (Retained for General Awareness / State Exams & Compatibility)
  // ============================================================================
  {
    id: 'tax_topic_sci_physics',
    subjectId: 'tax_subj_science',
    parentTopicId: null,
    chapterName: 'General Science',
    chapterNameHi: 'सामान्य विज्ञान',
    slug: 'physics-fundamentals',
    name: 'Physics (Mechanics, Optics & Electricity)',
    nameHi: 'भौतिक विज्ञान (यांत्रिकी, प्रकाशिकी एवं विद्युत)',
    description: 'Laws of motion, work and energy, optics, current electricity, and SI units.',
    applicableExamIds: ['tax_exam_railway', 'tax_exam_ssc', 'tax_exam_police_defence'],
    difficulty: 'medium',
    learningContent: buildLearningContent({
      introduction:
        'General Physics covers SI units, Newton’s laws, mirror/lens formulas, Total Internal Reflection, and Ohm’s Law.',
      coreConcepts: [
        'Ohm’s Law: V = I × R; Electric Power P = V × I = I²R = V²/R.',
        'Total Internal Reflection occurs when light travels from denser to rarer medium above critical angle (e.g., optical fiber, mirage, diamond sparkle).',
      ],
      formulas: [
        {
          id: 'sci_f1',
          title: 'Mirror & Lens Formulas',
          expression: 'Mirror: 1/v + 1/u = 1/f  |  Lens: 1/v - 1/u = 1/f  |  Power P = 1 / f(m) Dioptre',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'sci_t1',
          title: 'Myopia vs Hypermetropia Lens Correction',
          rule: 'Myopia (Short-sightedness, shorter word? No—longer correction: Concave lens, negative power). Hypermetropia (Far-sightedness → Convex lens, positive power).',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Using focal length in centimeters instead of meters when calculating Lens Power in Dioptres (P = 100 / f_cm).',
      ],
      solvedExamples: [
        {
          id: 'sci_ex1',
          question: 'Find the power of a convex lens of focal length 25 cm.',
          solution: 'P = +100 / 25 = +4.0 Dioptre.',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_sci_chemistry_biology',
    subjectId: 'tax_subj_science',
    parentTopicId: null,
    chapterName: 'General Science',
    chapterNameHi: 'सामान्य विज्ञान',
    slug: 'chemistry-and-biology',
    name: 'Chemistry & Life Sciences',
    nameHi: 'रसायन विज्ञान एवं जीव विज्ञान',
    description: 'Atomic structure, acids and bases, common chemical compounds, cell biology, vitamins, and human physiology.',
    applicableExamIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'Chemistry & Life Sciences cover everyday chemical compounds, pH scale, cell organelles, vitamins, and human organ systems.',
      coreConcepts: [
        'Mitochondria (ATP synthesis) and Chloroplasts contain their own circular DNA and 70S ribosomes (semi-autonomous organelles).',
        'Water-soluble vitamins: Vitamin B-complex and Vitamin C; Fat-soluble vitamins: Vitamins A, D, E, and K.',
      ],
      formulas: [
        {
          id: 'scib_f1',
          title: 'Common Chemical Formulas',
          expression: 'Baking Soda = NaHCO₃ | Washing Soda = Na₂CO₃·10H₂O | Plaster of Paris = CaSO₄·½H₂O',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'scib_t1',
          title: 'Fat-Soluble Vitamins Mnemonic ("KEDA")',
          rule: 'Vitamins K, E, D, A are fat-soluble; B and C are water-soluble.',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'Confusing Baking Soda (Sodium Bicarbonate, NaHCO₃) with Washing Soda (Sodium Carbonate Decahydrate, Na₂CO₃·10H₂O).',
      ],
      solvedExamples: [
        {
          id: 'scib_ex1',
          question: 'Deficiency of which vitamin causes Night Blindness (Nyctalopia)?',
          solution: 'Vitamin A (Retinol).',
        },
      ],
    }),
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_topic_hindi_vyakaran',
    subjectId: 'tax_subj_hindi',
    parentTopicId: null,
    chapterName: 'हिंदी व्याकरण',
    chapterNameHi: 'हिंदी व्याकरण',
    slug: 'hindi-vyakaran',
    name: 'संधि, समास एवं शब्द विचार (Hindi Grammar)',
    nameHi: 'संधि, समास एवं शब्द विचार',
    description: 'Sandhi, Samas, Tatsam-Tadbhav, Paryayvachi, and Vilom Shabd.',
    applicableExamIds: ['tax_exam_state_govt'],
    difficulty: 'easy',
    learningContent: buildLearningContent({
      introduction:
        'संधि, समास, तत्सम-तद्भव और पर्यायवाची शब्द राज्य स्तरीय प्रतियोगी परीक्षाओं में अत्यंत महत्वपूर्ण हैं।',
      coreConcepts: [
        'स्वर संधि के 5 भेद: दीर्घ, गुण, वृद्धि, यण और अयादि संधि।',
        'समास के 6 मुख्य भेद: अव्ययीभाव, तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व और बहुव्रीहि समास।',
      ],
      formulas: [
        {
          id: 'hin_f1',
          title: 'दीर्घ एवं गुण स्वर संधि',
          expression: 'अ/आ + अ/आ = आ  |  अ/आ + इ/ई = ए  |  अ/आ + उ/ऊ = ओ',
        },
      ],
      shortcutsAndTricks: [
        {
          id: 'hin_t1',
          title: 'यण संधि पहचान ट्रिक',
          rule: 'यदि शब्द के बीच में य, व के ठीक पहले आधा व्यंजन आए (जैसे—इत्यादि, स्वागत), तो प्रायः यण संधि होती है।',
          category: 'shortcut',
        },
      ],
      commonMistakes: [
        'संख्यावाचक शब्द देखकर बिना अर्थ जाँचे द्विगु समास लगाना (जैसे दशानन = रावण के अर्थ में बहुव्रीहि समास है)।',
      ],
      solvedExamples: [
        {
          id: 'hin_ex1',
          question: '"विद्यार्थी" का संधि-विच्छेद क्या है?',
          solution: 'विद्या + अर्थी (दीर्घ स्वर संधि)।',
        },
      ],
    }),
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

export function resolveFallbackTopicLearningContent(
  topicName: string,
  description?: string,
  chapterName?: string,
): TopicLearningContent {
  return buildLearningContent({
    introduction:
      description ||
      `${topicName} is a core competitive examination topic under ${chapterName || 'this subject'}. Master the foundational concepts, standard formulas, and exam-tested shortcuts before attempting timed 4-option MCQs.`,
    coreConcepts: [
      `Understand the fundamental definitions and standard question patterns of ${topicName}.`,
      'Identify direct ratio or formula relationships before writing multi-step equations.',
      'Eliminate options using unit-digit, divisibility, or boundary checks wherever applicable.',
    ],
    formulas: [
      {
        id: 'fallback_f1',
        title: `${topicName} — Core Principle`,
        expression: 'Concept Mastery → Pattern Recognition → Option Elimination',
        note: 'Apply standard shortcuts during timed practice.',
      },
    ],
    shortcutsAndTricks: [
      {
        id: 'fallback_t1',
        title: 'Two-Pass Option Elimination',
        rule: 'Read all 4 options before calculating—often 2 options can be eliminated immediately by sign, magnitude, or parity.',
        category: 'shortcut',
      },
    ],
    commonMistakes: [
      'Rushing into lengthy calculations without checking if options can be narrowed by estimation or parity.',
    ],
    solvedExamples: [
      {
        id: 'fallback_ex1',
        question: `How should you approach ${topicName} questions in timed competitive exams?`,
        solution:
          'First classify the question sub-type, apply the direct formula or ratio identity, and verify against the 4 options.',
      },
    ],
  });
}

export const STARTER_TAXONOMY_TOPICS: TaxonomyTopicRecord[] = RAW_STARTER_TOPICS.map(
  (topic) => {
    const topicCode =
      APPROVED_TOPIC_CODE_BY_ID[topic.id] ?? topic.id.toUpperCase();
    const displayOrder =
      APPROVED_TOPIC_DISPLAY_ORDER_BY_ID[topic.id] ?? topic.displayOrder;
    const applicableExamStreams = PK_TOPIC_EXAM_STREAM_MAP[topicCode];
    const baseContent =
      topic.learningContent ??
      resolveFallbackTopicLearningContent(
        topic.name,
        topic.description,
        topic.chapterName,
      );

    return {
      ...topic,
      topicCode,
      displayOrder,
      applicableExamStreams,
      learningContent: enrichStarterTopicLearningContent(
        topic.id,
        topic.name,
        topic.nameHi,
        topic.chapterNameHi,
        baseContent,
      ),
    };
  },
).sort((a, b) => {
  if (a.subjectId === b.subjectId) {
    if (a.parentTopicId === null && b.parentTopicId !== null) return -1;
    if (a.parentTopicId !== null && b.parentTopicId === null) return 1;
    return a.displayOrder - b.displayOrder;
  }
  return 0;
});

export const STARTER_TAXONOMY_EXAMS: TaxonomyExamRecord[] = [
  {
    id: 'tax_exam_ssc',
    slug: 'ssc-exams',
    name: 'SSC (CGL, CHSL, MTS, CPO, GD, Steno)',
    nameHi: 'एसएससी (CGL, CHSL, MTS, CPO, GD, Steno)',
    category: 'ssc',
    description:
      'Staff Selection Commission graduate, higher secondary, stenographer, and multi-tasking examinations.',
    subjectIds: [
      'tax_subj_mathematics',
      'tax_subj_reasoning',
      'tax_subj_english',
      'tax_subj_general_awareness',
      'tax_subj_computer',
      'tax_subj_science',
    ],
    displayOrder: 1,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_exam_banking',
    slug: 'banking-exams',
    name: 'Banking (IBPS PO/SO/Clerk, SBI PO/Clerk, RBI Grade B/Asst)',
    nameHi: 'बैंकिंग (IBPS PO/SO/Clerk, SBI PO/Clerk, RBI)',
    category: 'banking',
    description:
      'Public sector bank probationary officer, specialist officer, clerical, and regulatory body exams.',
    subjectIds: [
      'tax_subj_mathematics',
      'tax_subj_reasoning',
      'tax_subj_english',
      'tax_subj_general_awareness',
      'tax_subj_speed_maths',
      'tax_subj_professional_knowledge',
      'tax_subj_computer',
    ],
    displayOrder: 2,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_exam_railway',
    slug: 'railway-exams',
    name: 'Railway (RRB NTPC, Group D, ALP, JE)',
    nameHi: 'रेलवे (RRB NTPC, Group D, ALP, JE)',
    category: 'railway',
    description:
      'Railway Recruitment Board technical and non-technical popular categories.',
    subjectIds: [
      'tax_subj_mathematics',
      'tax_subj_reasoning',
      'tax_subj_general_awareness',
      'tax_subj_speed_maths',
      'tax_subj_professional_knowledge',
      'tax_subj_computer',
      'tax_subj_science',
    ],
    displayOrder: 3,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_exam_state_govt',
    slug: 'state-government-exams',
    name: 'State PSC, Teaching (CTET/TET/UGC NET) & State Exams',
    nameHi: 'राज्य लोक सेवा आयोग एवं शिक्षण (CTET/TET/NET)',
    category: 'state_govt',
    description:
      'State civil services, teaching eligibility, UGC NET, and subordinate service recruitment exams.',
    subjectIds: [
      'tax_subj_mathematics',
      'tax_subj_reasoning',
      'tax_subj_general_awareness',
      'tax_subj_professional_knowledge',
      'tax_subj_hindi',
      'tax_subj_english',
      'tax_subj_science',
    ],
    displayOrder: 4,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_exam_police_defence',
    slug: 'police-and-defence',
    name: 'Defence & Police (CDS, NDA, CAPF, AFCAT, Agniveer, State SI)',
    nameHi: 'पुलिस एवं रक्षा (CDS, NDA, CAPF, AFCAT, Agniveer, SI)',
    category: 'defence',
    description:
      'Armed forces, central armed police forces, Agniveer, and state police sub-inspector/constable exams.',
    subjectIds: [
      'tax_subj_mathematics',
      'tax_subj_reasoning',
      'tax_subj_english',
      'tax_subj_general_awareness',
      'tax_subj_science',
    ],
    displayOrder: 5,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'tax_exam_civil_services',
    slug: 'civil-services',
    name: 'Civil Services & Entrance (UPSC CSE, State PCS, CUET)',
    nameHi: 'सिविल सेवा एवं प्रवेश परीक्षा (UPSC CSE, PCS, CUET)',
    category: 'civil_services',
    description:
      'Union Public Service Commission General Studies, CSAT, State PCS, and CUET UG/PG entrance exams.',
    subjectIds: [
      'tax_subj_general_awareness',
      'tax_subj_science',
      'tax_subj_mathematics',
      'tax_subj_reasoning',
      'tax_subj_english',
      'tax_subj_computer',
    ],
    displayOrder: 6,
    isActive: true,
    isArchived: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];
