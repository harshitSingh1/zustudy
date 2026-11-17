import { APPROVED_TOPIC_CODE_BY_ID } from '@/services/questionBank/approvedCurriculum';
import type { QuestionRecord, QuestionStatus } from '@/types/domain';

const SAMPLE_TIMESTAMP = '2026-02-01T09:00:00.000Z';

function buildSampleMeta(status: QuestionStatus = 'published') {
  return {
    source: {
      sourceType: 'sample' as const,
      sourceName: 'ZUSTUDY Original Sample Question Bank',
      licenseType: 'internal_sample' as const,
      licenseNotes:
        'Original illustrative 4-option single-choice bilingual MCQ authored for ZUSTUDY competitive exam practice.',
      isSampleData: true,
      redistributable: true,
    },
    review: {
      submittedAt: SAMPLE_TIMESTAMP,
      submittedBy: 'ZUSTUDY Content Team',
      reviewedAt: SAMPLE_TIMESTAMP,
      reviewedBy: 'ZUSTUDY Academic Reviewer',
      reviewerNotes:
        'Verified standardized 4-option single-correct-answer bilingual MCQ for accuracy and clarity.',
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
        summary: 'Seeded standardized 4-option single-correct-answer bilingual MCQ.',
        status,
      },
    ],
    authorName: 'ZUSTUDY Content Team',
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  };
}

/**
 * 24 Standardized 4-Option, Single-Correct-Answer Bilingual MCQs across all 7 canonical subjects
 * (Quantitative Aptitude, Verbal Reasoning, English, General Awareness, Professional Knowledge,
 * Speed Maths, Computer Knowledge) plus General Science and Hindi.
 */
export function buildOriginalSampleQuestions(
  initialStatus: QuestionStatus = 'published',
): QuestionRecord[] {
  const meta = () => buildSampleMeta(initialStatus);

  const rawQuestions: QuestionRecord[] = [
    // 1. Quantitative Aptitude - Percentage (Direct Calculation MCQ, Easy)
    {
      id: 'sample_q_math_01',
      topicCode: 'QA-ARI-005',
      type: 'single_choice',
      statement:
        'A student scores 360 marks out of a maximum of 450 marks in an internal assessment. What is the student’s percentage score?',
      statementHi:
        'एक छात्र आंतरिक मूल्यांकन में अधिकतम 450 अंकों में से 360 अंक प्राप्त करता है। छात्र का प्रतिशत स्कोर क्या है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '75%', textHi: '75%' },
        { id: 'opt_b', text: '80%', textHi: '80%' },
        { id: 'opt_c', text: '82.5%', textHi: '82.5%' },
        { id: 'opt_d', text: '85%', textHi: '85%' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Percentage = (360 / 450) × 100 = (4 / 5) × 100 = 80%.',
      explanationHi:
        'प्रतिशत = (360 / 450) × 100 = (4 / 5) × 100 = 80%।',
      latexExpression: '\\frac{360}{450} \\times 100 = 80\\%',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_percentage',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
      examCodes: ['SSC_CGL', 'IBPS_PO', 'RRB_NTPC'],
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
      topicCode: 'QA-ARI-008',
      type: 'single_choice',
      statement:
        'A bookshop marks a notebook 40% above its cost price and offers a discount of 15% on the marked price. What is the net profit percentage?',
      statementHi:
        'एक बुकशॉप एक नोटबुक पर उसके क्रय मूल्य से 40% अधिक मूल्य अंकित करता है और अंकित मूल्य पर 15% की छूट देता है। शुद्ध लाभ प्रतिशत क्या है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '19%', textHi: '19%' },
        { id: 'opt_b', text: '21%', textHi: '21%' },
        { id: 'opt_c', text: '24%', textHi: '24%' },
        { id: 'opt_d', text: '25%', textHi: '25%' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Let Cost Price = 100. Marked Price = 140. Selling Price after 15% discount = 140 × 0.85 = 119. Net profit = 19%.',
      explanationHi:
        'माना क्रय मूल्य = 100। अंकित मूल्य = 140। 15% छूट के बाद विक्रय मूल्य = 140 × 0.85 = 119। शुद्ध लाभ = 19%।',
      latexExpression: '100 \\times 1.40 \\times 0.85 = 119 \\Rightarrow 19\\%',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_profit_loss',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examCodes: ['SSC_CGL', 'IBPS_PO'],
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
      topicCode: 'QA-ARI-010',
      type: 'single_choice',
      statement:
        'Pipe A can fill an empty tank in 12 hours and Pipe B can fill the same tank in 24 hours. If both pipes are opened together, how many hours will it take to fill the empty tank completely?',
      statementHi:
        'पाइप A एक खाली टंकी को 12 घंटे में भर सकता है और पाइप B उसी टंकी को 24 घंटे में भर सकता है। यदि दोनों पाइप एक साथ खोल दिए जाएँ, तो खाली टंकी को पूरी तरह भरने में कितने घंटे लगेंगे?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '6 hours', textHi: '6 घंटे' },
        { id: 'opt_b', text: '8 hours', textHi: '8 घंटे' },
        { id: 'opt_c', text: '9 hours', textHi: '9 घंटे' },
        { id: 'opt_d', text: '10 hours', textHi: '10 घंटे' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Let total tank capacity = LCM(12, 24) = 24 units. Efficiency of Pipe A = 2 units/hr and Pipe B = 1 unit/hr. Combined time = 24 / (2 + 1) = 8 hours.',
      explanationHi:
        'माना कुल टंकी क्षमता = LCM(12, 24) = 24 इकाई। पाइप A की क्षमता = 2 इकाई/घंटा और पाइप B = 1 इकाई/घंटा। कुल समय = 24 / (2 + 1) = 8 घंटे।',
      latexExpression: '\\frac{1}{12} + \\frac{1}{24} = \\frac{1}{8} \\Rightarrow 8\\text{ hours}',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_time_work',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway'],
      examCodes: ['RRB_NTPC', 'SSC_CHSL'],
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
      topicCode: 'QA-ARI-001',
      type: 'single_choice',
      statement:
        'Consider the following divisors with respect to the number 2520:\n1. It is completely divisible by 7.\n2. It is completely divisible by 8.\n3. It is completely divisible by 9.\n4. It is completely divisible by 11.\nWhich of the statements given above are correct?',
      statementHi:
        'संख्या 2520 के संदर्भ में निम्नलिखित भाजकों पर विचार करें:\n1. यह 7 से पूर्णतः विभाज्य है।\n2. यह 8 से पूर्णतः विभाज्य है।\n3. यह 9 से पूर्णतः विभाज्य है।\n4. यह 11 से पूर्णतः विभाज्य है।\nउपर्युक्त में से कौन-से कथन सही हैं?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '1, 2 and 3 only', textHi: 'केवल 1, 2 और 3' },
        { id: 'opt_b', text: '1, 3 and 4 only', textHi: 'केवल 1, 3 और 4' },
        { id: 'opt_c', text: '2, 3 and 4 only', textHi: 'केवल 2, 3 और 4' },
        { id: 'opt_d', text: '1, 2, 3 and 4', textHi: '1, 2, 3 और 4' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Prime factorization of 2520 = 2³ × 3² × 5 × 7. Hence 2520 is divisible by 7, 8 (2³), and 9 (3²), but not by 11 (2520 ÷ 11 leaves remainder 1). Thus statements 1, 2 and 3 only are correct.',
      explanationHi:
        '2520 का अभाज्य गुणनखंडन = 2³ × 3² × 5 × 7। अतः 2520 संख्या 7, 8 (2³), और 9 (3²) से विभाज्य है, परंतु 11 से नहीं। इसलिए केवल कथन 1, 2 और 3 सही हैं।',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_number_system',
      subtopicId: 'tax_subtopic_math_divisibility',
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_civil_services'],
      examCodes: ['UPSC_CSAT', 'SSC_CGL'],
      examName: 'UPSC CSAT / SSC CGL',
      examYear: 2026,
      difficulty: 'hard',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 75,
      tags: ['number-system', 'divisibility', 'statement-mcq', 'sample'],
      ...meta(),
    },

    // 5. Quantitative Aptitude - Ratio & Proportion (4-Option MCQ, Easy)
    {
      id: 'sample_q_math_05_hi',
      topicCode: 'QA-ARI-006',
      type: 'single_choice',
      statement:
        'If the ratio of two numbers is 5 : 7 and their sum is 144, what is the larger number?',
      statementHi:
        'यदि दो संख्याओं का अनुपात 5 : 7 है और उनका योग 144 है, तो बड़ी संख्या क्या होगी?',
      language: 'hi',
      options: [
        { id: 'opt_a', text: '60', textHi: '60' },
        { id: 'opt_b', text: '72', textHi: '72' },
        { id: 'opt_c', text: '84', textHi: '84' },
        { id: 'opt_d', text: '96', textHi: '96' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'Let the two numbers be 5x and 7x. Then 5x + 7x = 12x = 144 ⇒ x = 12. Therefore, the larger number = 7 × 12 = 84.',
      explanationHi:
        'माना संख्याएँ 5x और 7x हैं। 5x + 7x = 12x = 144 ⇒ x = 12। अतः बड़ी संख्या = 7 × 12 = 84।',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_ratio',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_state_govt', 'tax_exam_railway'],
      examCodes: ['SSC_GD', 'RRB_NTPC'],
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
      topicCode: 'QA-ARI-012',
      type: 'single_choice',
      statement:
        'A train 180 meters long is running at a uniform speed of 72 km/h. How many seconds will it take to cross a stationary pole?',
      statementHi:
        '180 मीटर लंबी एक रेलगाड़ी 72 किमी/घंटा की एकसमान चाल से चल रही है। एक स्थिर खंभे को पार करने में उसे कितने सेकंड लगेंगे?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '7.5 seconds', textHi: '7.5 सेकंड' },
        { id: 'opt_b', text: '9 seconds', textHi: '9 सेकंड' },
        { id: 'opt_c', text: '10.5 seconds', textHi: '10.5 सेकंड' },
        { id: 'opt_d', text: '12 seconds', textHi: '12 सेकंड' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Convert speed to m/s: 72 × (5 / 18) = 20 m/s. Time to cross a pole = Length / Speed = 180 / 20 = 9 seconds.',
      explanationHi:
        'चाल को मी/से में बदलें: 72 × (5 / 18) = 20 मी/से। खंभे को पार करने का समय = लंबाई / चाल = 180 / 20 = 9 सेकंड।',
      subjectId: 'tax_subj_mathematics',
      topicId: 'tax_topic_math_time_speed_distance',
      subtopicId: null,
      examCategoryIds: ['tax_exam_railway', 'tax_exam_ssc'],
      examCodes: ['RRB_ALP', 'SSC_CPO'],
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
      topicCode: 'VR-VER-003',
      type: 'single_choice',
      statement:
        'Find the next number in the sequence: 4, 9, 19, 39, 79, ?',
      statementHi:
        'दी गई श्रृंखला में अगली संख्या ज्ञात कीजिए: 4, 9, 19, 39, 79, ?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '149', textHi: '149' },
        { id: 'opt_b', text: '158', textHi: '158' },
        { id: 'opt_c', text: '159', textHi: '159' },
        { id: 'opt_d', text: '161', textHi: '161' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'Each term follows the pattern (× 2 + 1): 4×2+1=9, 9×2+1=19, 19×2+1=39, 39×2+1=79, and 79×2+1 = 159.',
      explanationHi:
        'प्रत्येक पद (× 2 + 1) पैटर्न का अनुसरण करता है: 4×2+1=9, 9×2+1=19, 19×2+1=39, 39×2+1=79, तथा 79×2+1 = 159।',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_series',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
      examCodes: ['SSC_CGL', 'IBPS_CLERK', 'RRB_NTPC'],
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
      topicCode: 'VR-VER-002',
      type: 'single_choice',
      statement:
        'In a certain code language, if "FOCUS" is written as "GPBVT", how is "STUDY" written in that code?',
      statementHi:
        'किसी निश्चित कूट भाषा में यदि "FOCUS" को "GPBVT" लिखा जाता है, तो उसी कूट भाषा में "STUDY" को कैसे लिखा जाएगा?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'TUVEZ', textHi: 'TUVEZ' },
        { id: 'opt_b', text: 'TUVCZ', textHi: 'TUVCZ' },
        { id: 'opt_c', text: 'TSVEZ', textHi: 'TSVEZ' },
        { id: 'opt_d', text: 'TUVEX', textHi: 'TUVEX' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Look at the letter shifts in FOCUS → GPBVT: positions 1, 2, 4, 5 shift +1 and position 3/4 shifts -1. Applying (+1, +1, +1, -1, +1) to STUDY gives TUVCZ.',
      explanationHi:
        'FOCUS → GPBVT में अक्षरों का विस्थापन (+1, +1, +1, -1, +1) नियम के अनुसार STUDY को बदलने पर TUVCZ प्राप्त होता है।',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_coding',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examCodes: ['SSC_CHSL', 'SBI_CLERK'],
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
      topicCode: 'VR-LOG-001',
      type: 'single_choice',
      statement:
        'Rohan walks 6 km North from his starting point, then turns East and walks 8 km. What is the shortest straight-line distance from his starting point to his final position?',
      statementHi:
        'रोहन अपने प्रारंभिक बिंदु से 6 किमी उत्तर की ओर चलता है, फिर पूर्व की ओर मुड़कर 8 किमी चलता है। उसके प्रारंभिक बिंदु से अंतिम स्थिति के बीच की न्यूनतम सीधी दूरी क्या है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '9 km', textHi: '9 किमी' },
        { id: 'opt_b', text: '10 km', textHi: '10 किमी' },
        { id: 'opt_c', text: '12 km', textHi: '12 किमी' },
        { id: 'opt_d', text: '14 km', textHi: '14 किमी' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'By Pythagoras theorem, shortest distance = √(6² + 8²) = √(36 + 64) = √100 = 10 km.',
      explanationHi:
        'पाइथागोरस प्रमेय के अनुसार, न्यूनतम दूरी = √(6² + 8²) = √(36 + 64) = √100 = 10 किमी।',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_blood_relations',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_police_defence'],
      examCodes: ['SSC_CPO', 'STATE_SI'],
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
      topicCode: 'VR-LOG-002',
      type: 'single_choice',
      statement:
        'Statements:\nI. All squares are rectangles.\nII. All rectangles are polygons.\nConclusions:\n1. All squares are polygons.\n2. Some polygons are squares.\nWhich of the conclusions logically follow(s)?',
      statementHi:
        'कथन:\nI. सभी वर्ग आयत हैं।\nII. सभी आयत बहुभुज हैं।\nनिष्कर्ष:\n1. सभी वर्ग बहुभुज हैं।\n2. कुछ बहुभुज वर्ग हैं।\nकौन-सा/से निष्कर्ष तार्किक रूप से अनुसरण करता/करते है/हैं?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Only Conclusion 1 follows', textHi: 'केवल निष्कर्ष 1 अनुसरण करता है' },
        { id: 'opt_b', text: 'Only Conclusion 2 follows', textHi: 'केवल निष्कर्ष 2 अनुसरण करता है' },
        { id: 'opt_c', text: 'Both Conclusions 1 and 2 follow', textHi: 'निष्कर्ष 1 और 2 दोनों अनुसरण करते हैं' },
        { id: 'opt_d', text: 'Neither Conclusion 1 nor 2 follows', textHi: 'न तो निष्कर्ष 1 और न ही 2 अनुसरण करता है' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'Since Squares ⊂ Rectangles ⊂ Polygons, every square is a polygon (Conclusion 1 follows) and consequently some polygons are squares (Conclusion 2 also follows).',
      explanationHi:
        'चूँकि वर्ग ⊂ आयत ⊂ बहुभुज, अतः प्रत्येक वर्ग एक बहुभुज है (निष्कर्ष 1 सही है) और कुछ बहुभुज वर्ग हैं (निष्कर्ष 2 भी सही है)।',
      subjectId: 'tax_subj_reasoning',
      topicId: 'tax_topic_reas_syllogism',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examCodes: ['IBPS_PO', 'SSC_CGL'],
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
      topicCode: 'EN-GRM-001',
      type: 'single_choice',
      statement:
        'Choose the grammatically correct verb form to complete the sentence: "Neither the teacher nor the students _____ present at the rehearsal yesterday."',
      statementHi:
        'वाक्य को पूरा करने के लिए व्याकरणिक रूप से सही क्रिया रूप चुनें: "Neither the teacher nor the students _____ present at the rehearsal yesterday."',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'was', textHi: 'was' },
        { id: 'opt_b', text: 'were', textHi: 'were' },
        { id: 'opt_c', text: 'is', textHi: 'is' },
        { id: 'opt_d', text: 'has been', textHi: 'has been' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'With correlative conjunctions "Neither...nor", the verb agrees with the closer subject ("the students", plural) and the past time marker "yesterday" requires the plural past verb "were".',
      explanationHi:
        '"Neither...nor" के साथ क्रिया निकटतम कर्ता ("the students", बहुवचन) के अनुसार होती है और भूतकाल सूचक "yesterday" के कारण बहुवचन भूतकाल क्रिया "were" सही है।',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_grammar',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_police_defence'],
      examCodes: ['SSC_CGL', 'CDS'],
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
      topicCode: 'EN-VOC-001',
      type: 'single_choice',
      statement:
        'Select the word that is closest in meaning (synonym) to the word "METICULOUS":',
      statementHi:
        '"METICULOUS" शब्द के सबसे निकटतम अर्थ (पर्यायवाची/Synonym) वाले विकल्प का चयन करें:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Careless', textHi: 'Careless (लापरवाह)' },
        { id: 'opt_b', text: 'Thorough and precise', textHi: 'Thorough and precise (अत्यंत सूक्ष्म एवं सटीक)' },
        { id: 'opt_c', text: 'Impulsive', textHi: 'Impulsive (आवेगी)' },
        { id: 'opt_d', text: 'Obscure', textHi: 'Obscure (अस्पष्ट)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        '"Meticulous" means showing great attention to detail; very careful, thorough, and precise.',
      explanationHi:
        '"Meticulous" का अर्थ है हर विवरण पर अत्यंत सावधानी और सटीकता से ध्यान देने वाला (Thorough and precise)।',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_vocabulary',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_civil_services'],
      examCodes: ['SSC_CGL', 'NDA'],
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
      topicCode: 'EN-GRM-001',
      type: 'single_choice',
      statement:
        'Select the most appropriate preposition to fill in the blank: "She has been consistently preparing _____ the civil services examination since January."',
      statementHi:
        'रिक्त स्थान की पूर्ति के लिए सबसे उपयुक्त पूर्वसर्ग (Preposition) चुनें: "She has been consistently preparing _____ the civil services examination since January."',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'for', textHi: 'for' },
        { id: 'opt_b', text: 'with', textHi: 'with' },
        { id: 'opt_c', text: 'by', textHi: 'by' },
        { id: 'opt_d', text: 'into', textHi: 'into' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'The verb "prepare" takes the preposition "for" when referring to getting ready for an examination or goal ("preparing for").',
      explanationHi:
        'किसी परीक्षा या लक्ष्य की तैयारी के संदर्भ में "prepare" क्रिया के साथ निश्चित पूर्वसर्ग "for" ("preparing for") का प्रयोग होता है।',
      subjectId: 'tax_subj_english',
      topicId: 'tax_topic_eng_grammar',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking'],
      examCodes: ['SBI_PO', 'SSC_CHSL'],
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
      topicCode: 'GA-POL-001',
      type: 'single_choice',
      statement:
        'Which Part of the Constitution of India deals with Fundamental Rights?',
      statementHi:
        'भारतीय संविधान का कौन-सा भाग मौलिक अधिकारों (Fundamental Rights) से संबंधित है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Part II', textHi: 'भाग II (Part II)' },
        { id: 'opt_b', text: 'Part III', textHi: 'भाग III (Part III)' },
        { id: 'opt_c', text: 'Part IV', textHi: 'भाग IV (Part IV)' },
        { id: 'opt_d', text: 'Part IVA', textHi: 'भाग IVA (Part IVA)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Part III (Articles 12 to 35) of the Constitution of India guarantees Fundamental Rights to citizens and persons.',
      explanationHi:
        'भारतीय संविधान का भाग III (अनुच्छेद 12 से 35) नागरिकों एवं व्यक्तियों को मौलिक अधिकार प्रदान करता है।',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_polity',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_civil_services', 'tax_exam_state_govt'],
      examCodes: ['SSC_CGL', 'UPSC_PRELIMS', 'RRB_NTPC'],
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
      topicCode: 'GA-ECO-001',
      type: 'single_choice',
      statement:
        'Which of the following instruments are quantitative tools of monetary policy managed by the Reserve Bank of India (RBI)?\n1. Repo Rate\n2. Cash Reserve Ratio (CRR)\n3. Open Market Operations (OMO)\n4. Income Tax Slab Revision\nSelect the correct answer using the code below:',
      statementHi:
        'निम्नलिखित में से कौन-से भारतीय रिज़र्व बैंक (RBI) द्वारा प्रबंधित मौद्रिक नीति के मात्रात्मक उपकरण हैं?\n1. रेपो दर (Repo Rate)\n2. नकद आरक्षित अनुपात (CRR)\n3. खुले बाजार की क्रियाएँ (OMO)\n4. आयकर स्लैब में संशोधन\nनीचे दिए गए कूट का प्रयोग कर सही उत्तर चुनिए:',
      language: 'en',
      options: [
        { id: 'opt_a', text: '1, 2 and 3 only', textHi: 'केवल 1, 2 और 3' },
        { id: 'opt_b', text: '1 and 4 only', textHi: 'केवल 1 और 4' },
        { id: 'opt_c', text: '2, 3 and 4 only', textHi: 'केवल 2, 3 और 4' },
        { id: 'opt_d', text: '1, 2, 3 and 4', textHi: '1, 2, 3 और 4' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Repo Rate, Cash Reserve Ratio (CRR), and Open Market Operations (OMO) are monetary policy tools managed by the RBI, whereas Income Tax slabs are part of Fiscal Policy managed by the Union Government.',
      explanationHi:
        'रेपो दर, सीआरआर (CRR) और खुले बाजार की क्रियाएँ (OMO) भारतीय रिज़र्व बैंक के मौद्रिक नीति उपकरण हैं, जबकि आयकर स्लैब केंद्र सरकार की राजकोषीय नीति का भाग हैं।',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_economy',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_civil_services', 'tax_exam_ssc'],
      examCodes: ['RBI_GRADE_B', 'IBPS_PO'],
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
      topicCode: 'GA-HGE-001',
      type: 'single_choice',
      statement:
        'The imaginary line of latitude at 23°30′ North that passes through eight states of India is known as the:',
      statementHi:
        '23°30′ उत्तरी अक्षांश की वह काल्पनिक रेखा जो भारत के आठ राज्यों से होकर गुजरती है, कहलाती है:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Tropic of Capricorn', textHi: 'मकर रेखा (Tropic of Capricorn)' },
        { id: 'opt_b', text: 'Tropic of Cancer', textHi: 'कर्क रेखा (Tropic of Cancer)' },
        { id: 'opt_c', text: 'Equator', textHi: 'भूमध्य रेखा (Equator)' },
        { id: 'opt_d', text: 'Arctic Circle', textHi: 'आर्कटिक वृत्त (Arctic Circle)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'The Tropic of Cancer (23°30′ N) passes through 8 Indian states: Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram.',
      explanationHi:
        'कर्क रेखा (23°30′ उत्तरी अक्षांश) भारत के 8 राज्यों (गुजरात, राजस्थान, मध्य प्रदेश, छत्तीसगढ़, झारखंड, पश्चिम बंगाल, त्रिपुरा और मिजोरम) से होकर गुजरती है।',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_history_geography',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
      examCodes: ['RRB_NTPC', 'STATE_PSC'],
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
      topicCode: 'GA-POL-001',
      type: 'single_choice',
      statement:
        'Assertion (A): Fundamental Rights in Part III of the Constitution of India are justiciable in courts of law.\nReason (R): Article 32 empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights.\nChoose the correct option:',
      statementHi:
        'अभिकथन (A): भारतीय संविधान के भाग III में वर्णित मौलिक अधिकार न्यायालय में प्रवर्तनीय (वादयोग्य) हैं।\nकारण (R): अनुच्छेद 32 सर्वोच्च न्यायालय को मौलिक अधिकारों के प्रवर्तन के लिए रिट जारी करने का अधिकार देता है।\nसही विकल्प चुनें:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Both A and R are true and R is the correct explanation of A', textHi: 'A और R दोनों सत्य हैं तथा R, A की सही व्याख्या है' },
        { id: 'opt_b', text: 'Both A and R are true but R is NOT the correct explanation of A', textHi: 'A और R दोनों सत्य हैं परंतु R, A की सही व्याख्या नहीं है' },
        { id: 'opt_c', text: 'A is true but R is false', textHi: 'A सत्य है परंतु R असत्य है' },
        { id: 'opt_d', text: 'A is false but R is true', textHi: 'A असत्य है परंतु R सत्य है' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'Fundamental Rights are enforceable (justiciable) directly in the Supreme Court under Article 32 and High Courts under Article 226, whereas DPSPs (Article 37) are non-justiciable.',
      explanationHi:
        'मौलिक अधिकार अनुच्छेद 32 के अंतर्गत सर्वोच्च न्यायालय और अनुच्छेद 226 के अंतर्गत उच्च न्यायालयों द्वारा सीधे प्रवर्तनीय हैं, जबकि नीति निदेशक तत्व (अनुच्छेद 37) गैर-वादयोग्य हैं।',
      subjectId: 'tax_subj_general_awareness',
      topicId: 'tax_topic_ga_polity',
      subtopicId: null,
      examCategoryIds: ['tax_exam_civil_services', 'tax_exam_state_govt', 'tax_exam_ssc'],
      examCodes: ['UPSC_CSE', 'STATE_PCS'],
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
      topicCode: 'CK-HW-001',
      type: 'single_choice',
      statement:
        'Which of the following types of computer memory is fastest and sits closest to the CPU execution cores?',
      statementHi:
        'निम्नलिखित में से कौन-सी कंप्यूटर मेमोरी सबसे तेज़ होती है और CPU निष्पादन कोर के सबसे निकट स्थित होती है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Magnetic Hard Disk', textHi: 'मैग्नेटिक हार्ड डिस्क (Magnetic Hard Disk)' },
        { id: 'opt_b', text: 'Main RAM (DRAM)', textHi: 'मुख्य रैम (Main RAM / DRAM)' },
        { id: 'opt_c', text: 'CPU Registers and L1 Cache', textHi: 'CPU रजिस्टर और L1 कैश (CPU Registers and L1 Cache)' },
        { id: 'opt_d', text: 'Solid State Drive (NVMe SSD)', textHi: 'सॉलिड स्टेट ड्राइव (NVMe SSD)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'In the computer memory hierarchy, CPU registers followed by Level 1 (L1) SRAM cache have the lowest access latency and highest speed.',
      explanationHi:
        'कंप्यूटर मेमोरी पदानुक्रम में CPU रजिस्टर और उसके बाद लेवल 1 (L1) SRAM कैश की गति सर्वाधिक और एक्सेस समय न्यूनतम होता है।',
      subjectId: 'tax_subj_computer',
      topicId: 'tax_topic_comp_fundamentals',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
      examCodes: ['SSC_CGL', 'IBPS_RRB'],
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
      topicCode: 'CK-NET-001',
      type: 'single_choice',
      statement:
        'Which of the following protocols operates at the Network / Link boundary to resolve an IPv4 address into a physical 48-bit MAC address?',
      statementHi:
        'निम्नलिखित में से कौन-सा प्रोटोकॉल IPv4 पते को भौतिक 48-बिट MAC पते में बदलने के लिए नेटवर्क/लिंक सीमा पर कार्य करता है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'HTTPS', textHi: 'HTTPS' },
        { id: 'opt_b', text: 'DNS', textHi: 'DNS' },
        { id: 'opt_c', text: 'SMTP', textHi: 'SMTP' },
        { id: 'opt_d', text: 'ARP (Address Resolution Protocol)', textHi: 'ARP (एड्रेस रेज़ोल्यूशन प्रोटोकॉल)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_d' },
      explanation:
        'HTTPS, DNS, and SMTP are Application Layer protocols, whereas ARP (Address Resolution Protocol) maps a 32-bit IPv4 address to a 48-bit physical MAC address.',
      explanationHi:
        'HTTPS, DNS और SMTP एप्लीकेशन लेयर प्रोटोकॉल हैं, जबकि ARP (Address Resolution Protocol) 32-बिट IPv4 पते को 48-बिट भौतिक MAC पते से मैप करता है।',
      subjectId: 'tax_subj_computer',
      topicId: 'tax_topic_comp_networking',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examCodes: ['SSC_CHSL', 'RBI_ASSISTANT'],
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
      topicCode: 'SM-CAL-001',
      type: 'single_choice',
      statement:
        'What approximate value should come in place of the question mark (?) in the following equation?\n24.98% of 639.95 + √(1224.8) = ?',
      statementHi:
        'निम्नलिखित समीकरण में प्रश्नवाचक चिह्न (?) के स्थान पर लगभग क्या मान आना चाहिए?\n639.95 का 24.98% + √(1224.8) = ?',
      language: 'en',
      options: [
        { id: 'opt_a', text: '185', textHi: '185' },
        { id: 'opt_b', text: '195', textHi: '195' },
        { id: 'opt_c', text: '205', textHi: '205' },
        { id: 'opt_d', text: '215', textHi: '215' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Approximate to nearest clean numbers: 25% of 640 + √1225 = (1/4) × 640 + 35 = 160 + 35 = 195.',
      explanationHi:
        'निकटतम पूर्ण संख्याओं में सन्निकटन करने पर: 640 का 25% + √1225 = (1/4) × 640 + 35 = 160 + 35 = 195।',
      subjectId: 'tax_subj_speed_maths',
      topicId: 'tax_topic_speed_approx',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examCodes: ['IBPS_PO', 'SBI_CLERK'],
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
      topicCode: 'SM-SER-001',
      type: 'single_choice',
      statement:
        'Find the WRONG number in the following number series:\n10, 14, 23, 39, 65, 100',
      statementHi:
        'निम्नलिखित संख्या श्रृंखला में गलत (WRONG) संख्या ज्ञात कीजिए:\n10, 14, 23, 39, 65, 100',
      language: 'en',
      options: [
        { id: 'opt_a', text: '23', textHi: '23' },
        { id: 'opt_b', text: '39', textHi: '39' },
        { id: 'opt_c', text: '65', textHi: '65' },
        { id: 'opt_d', text: '100', textHi: '100' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_c' },
      explanation:
        'The consecutive differences should be squares of consecutive integers: +2² (4), +3² (9), +4² (16), +5² (25), +6² (36). Thus after 39 the term should be 39 + 25 = 64 (not 65), and 64 + 36 = 100.',
      explanationHi:
        'क्रमागत अंतर क्रमिक पूर्णांकों के वर्ग होने चाहिए: +2² (4), +3² (9), +4² (16), +5² (25), +6² (36)। अतः 39 के बाद पद 39 + 25 = 64 होना चाहिए (65 नहीं), और 64 + 36 = 100।',
      subjectId: 'tax_subj_speed_maths',
      topicId: 'tax_topic_speed_series_quad',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking', 'tax_exam_ssc'],
      examCodes: ['SBI_PO', 'IBPS_PO'],
      examName: 'SBI PO Prelims',
      examYear: 2026,
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 45,
      tags: ['wrong-number-series', 'speed-maths', 'sample'],
      ...meta(),
    },

    // 22. Professional Knowledge - DBMS, Software Engineering & Data Structures (4-Option MCQ, Medium)
    {
      id: 'sample_q_prof_01',
      topicCode: 'PK-IT-001',
      type: 'single_choice',
      statement:
        'In Relational Database Management Systems (RDBMS), a relation that is in Second Normal Form (2NF) and contains no transitive functional dependencies of non-prime attributes on any candidate key satisfies:',
      statementHi:
        'रिलेशनल डेटाबेस मैनेजमेंट सिस्टम (RDBMS) में, वह रिलेशन जो द्वितीय नॉर्मल फॉर्म (2NF) में है और जिसमें किसी भी कैंडिडेट कुंजी पर गैर-प्राइम विशेषताओं की कोई संक्रामक निर्भरता (Transitive Dependency) नहीं है, संतुष्ट करता है:',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'First Normal Form (1NF)', textHi: 'प्रथम नॉर्मल फॉर्म (1NF)' },
        { id: 'opt_b', text: 'Third Normal Form (3NF)', textHi: 'तृतीय नॉर्मल फॉर्म (3NF)' },
        { id: 'opt_c', text: 'Fourth Normal Form (4NF)', textHi: 'चतुर्थ नॉर्मल फॉर्म (4NF)' },
        { id: 'opt_d', text: 'Unnormalized Form (UNF)', textHi: 'अननॉर्मलाइज्ड फॉर्म (UNF)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'A table is in 3NF if it is in 2NF and has no transitive dependency (no non-prime attribute depends on another non-prime attribute).',
      explanationHi:
        'कोई तालिका तृतीय नॉर्मल फॉर्म (3NF) में होती है यदि वह 2NF में हो और उसमें कोई संक्रामक निर्भरता (Transitive Dependency) न हो।',
      subjectId: 'tax_subj_professional_knowledge',
      topicId: 'tax_topic_prof_it_so',
      subtopicId: null,
      examCategoryIds: ['tax_exam_banking'],
      examCodes: ['IBPS_SO_IT', 'SBI_SO_IT'],
      examName: 'IBPS SO (IT Officer) / SBI SO IT',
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
      topicCode: 'GS-CHB-001',
      type: 'single_choice',
      statement:
        'Which cellular organelle is primarily responsible for aerobic respiration and ATP synthesis in eukaryotic cells?',
      statementHi:
        'यूकेरियोटिक कोशिकाओं में वायवीय श्वसन और एटीपी (ATP) संश्लेषण के लिए मुख्य रूप से कौन-सा कोशिकांग उत्तरदायी है?',
      language: 'en',
      options: [
        { id: 'opt_a', text: 'Golgi apparatus', textHi: 'गॉल्जी काय (Golgi apparatus)' },
        { id: 'opt_b', text: 'Mitochondria', textHi: 'माइटोकॉन्ड्रिया (Mitochondria)' },
        { id: 'opt_c', text: 'Lysosome', textHi: 'लाइसोसोम (Lysosome)' },
        { id: 'opt_d', text: 'Ribosome', textHi: 'राइबोसोम (Ribosome)' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
      explanation:
        'Mitochondria generate most of the cell’s supply of adenosine triphosphate (ATP) through oxidative phosphorylation and are known as the powerhouse of the cell.',
      explanationHi:
        'माइटोकॉन्ड्रिया ऑक्सीडेटिव फॉस्फोराइलेशन के माध्यम से कोशिका के अधिकांश एटीपी (ATP) का निर्माण करता है और इसे कोशिका का पावरहाउस कहा जाता है।',
      subjectId: 'tax_subj_science',
      topicId: 'tax_topic_sci_chemistry_biology',
      subtopicId: null,
      examCategoryIds: ['tax_exam_ssc', 'tax_exam_railway', 'tax_exam_state_govt'],
      examCodes: ['RRB_GROUP_D', 'SSC_MTS'],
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
      topicCode: 'HI-GRM-001',
      type: 'single_choice',
      statement:
        'Which of the following is the correct Sandhi-Vichchhed (phonetic split) of the Hindi word "विद्यार्थी" (Vidyarthi)?',
      statementHi:
        '"विद्यार्थी" शब्द का सही संधि-विच्छेद निम्नलिखित में से कौन-सा है?',
      language: 'hi',
      options: [
        { id: 'opt_a', text: 'विद्या + अर्थी', textHi: 'विद्या + अर्थी' },
        { id: 'opt_b', text: 'विद्य + आर्थी', textHi: 'विद्य + आर्थी' },
        { id: 'opt_c', text: 'विद्या + रथी', textHi: 'विद्या + रथी' },
        { id: 'opt_d', text: 'विदि + अर्थी', textHi: 'विदि + अर्थी' },
      ],
      answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      explanation:
        'विद्या + अर्थी = विद्यार्थी (आ + अ = आ), which is an example of Dirgha Swar Sandhi (long vowel combination).',
      explanationHi:
        'विद्या + अर्थी = विद्यार्थी (आ + अ = आ), यह दीर्घ स्वर संधि का उदाहरण है।',
      subjectId: 'tax_subj_hindi',
      topicId: 'tax_topic_hindi_vyakaran',
      subtopicId: null,
      examCategoryIds: ['tax_exam_state_govt'],
      examCodes: ['STATE_PSC', 'STATE_TET'],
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

  return rawQuestions.map((q) => ({
    ...q,
    topicCode:
      q.topicCode ||
      APPROVED_TOPIC_CODE_BY_ID[q.topicId] ||
      q.topicId.toUpperCase(),
  }));
}
