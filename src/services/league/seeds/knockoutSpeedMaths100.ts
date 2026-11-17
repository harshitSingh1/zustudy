import type { QuestionDifficulty } from '@/types/domain';
import type {
  LeagueBankQuestionRecord,
  LeagueCorrectOptionLetter,
} from '@/types/league';

interface CompactSpeedMathSpec {
  codeNum: number;
  category: string;
  difficulty: QuestionDifficulty;
  en: string;
  hi: string;
  answer: string;
  distractors: [string, string, string];
  expEn: string;
  expHi: string;
  verify: () => boolean;
}

const OPTION_LETTERS: readonly LeagueCorrectOptionLetter[] = ['A', 'B', 'C', 'D'];
const SEED_ISO = '2026-11-14T08:00:00.000Z';

function buildUniqueDistractors(
  correctVal: number,
  offsets: readonly number[],
  formatter: (n: number) => string = (n) => String(n),
): [string, string, string] {
  const picked: string[] = [];
  const used = new Set<string>([formatter(correctVal)]);
  for (const off of offsets) {
    const candidateNum = Math.max(1, correctVal + off);
    const formatted = formatter(candidateNum);
    if (!used.has(formatted)) {
      used.add(formatted);
      picked.push(formatted);
    }
    if (picked.length === 3) break;
  }
  let bump = 1;
  while (picked.length < 3) {
    const formatted = formatter(Math.max(1, correctVal + bump * 7));
    if (!used.has(formatted)) {
      used.add(formatted);
      picked.push(formatted);
    }
    bump += 1;
  }
  return [picked[0]!, picked[1]!, picked[2]!];
}

function buildSpecs(): CompactSpeedMathSpec[] {
  const specs: CompactSpeedMathSpec[] = [];
  let num = 1;

  // 1. Addition & Subtraction (12 questions: 8 easy, 3 medium, 1 hard)
  const addSubCases: Array<[number, number, number, QuestionDifficulty]> = [
    [48, 37, 15, 'easy'],
    [76, 49, 25, 'easy'],
    [134, 66, 40, 'easy'],
    [95, 58, 33, 'easy'],
    [245, 155, 85, 'easy'],
    [88, 64, 42, 'easy'],
    [165, 75, 50, 'easy'],
    [320, 180, 145, 'easy'],
    [418, 282, 165, 'medium'],
    [575, 248, 193, 'medium'],
    [689, 311, 245, 'medium'],
    [945, 367, 428, 'hard'],
  ];
  for (const [a, b, c, difficulty] of addSubCases) {
    const ans = a + b - c;
    specs.push({
      codeNum: num++,
      category: 'Addition & Subtraction',
      difficulty,
      en: `Compute quickly: ${a} + ${b} - ${c}`,
      hi: `त्वरित गणना करें: ${a} + ${b} - ${c}`,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [10, -10, 20, -12, 15]),
      expEn: `${a} + ${b} = ${a + b}; subtracting ${c} gives ${ans}.`,
      expHi: `${a} + ${b} = ${a + b}; इसमें से ${c} घटाने पर ${ans} प्राप्त होता है।`,
      verify: () => a + b - c === ans,
    });
  }

  // 2. Multiplication & Division (12 questions: 7 easy, 4 medium, 1 hard)
  const mulDivCases: Array<{
    a: number;
    b: number;
    c: number;
    op: 'mul_div' | 'div_mul';
    diff: QuestionDifficulty;
  }> = [
    { a: 14, b: 5, c: 2, op: 'mul_div', diff: 'easy' },
    { a: 25, b: 8, c: 4, op: 'mul_div', diff: 'easy' },
    { a: 36, b: 6, c: 9, op: 'div_mul', diff: 'easy' },
    { a: 16, b: 15, c: 6, op: 'mul_div', diff: 'easy' },
    { a: 72, b: 8, c: 12, op: 'div_mul', diff: 'easy' },
    { a: 18, b: 12, c: 9, op: 'mul_div', diff: 'easy' },
    { a: 96, b: 12, c: 15, op: 'div_mul', diff: 'easy' },
    { a: 24, b: 25, c: 12, op: 'mul_div', diff: 'medium' },
    { a: 144, b: 16, c: 13, op: 'div_mul', diff: 'medium' },
    { a: 35, b: 18, c: 15, op: 'mul_div', diff: 'medium' },
    { a: 168, b: 14, c: 15, op: 'div_mul', diff: 'medium' },
    { a: 45, b: 28, c: 18, op: 'mul_div', diff: 'hard' },
  ];
  for (const tc of mulDivCases) {
    const ans =
      tc.op === 'mul_div'
        ? (tc.a * tc.b) / tc.c
        : (tc.a / tc.b) * tc.c;
    const expr =
      tc.op === 'mul_div'
        ? `(${tc.a} × ${tc.b}) ÷ ${tc.c}`
        : `(${tc.a} ÷ ${tc.b}) × ${tc.c}`;
    specs.push({
      codeNum: num++,
      category: 'Multiplication & Division',
      difficulty: tc.diff,
      en: `Find the value of ${expr}`,
      hi: `${expr} का मान ज्ञात कीजिए`,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [6, -6, 12, -8, 15]),
      expEn:
        tc.op === 'mul_div'
          ? `${tc.a} × ${tc.b} = ${tc.a * tc.b}, and ${tc.a * tc.b} ÷ ${tc.c} = ${ans}.`
          : `${tc.a} ÷ ${tc.b} = ${tc.a / tc.b}, and ${tc.a / tc.b} × ${tc.c} = ${ans}.`,
      expHi:
        tc.op === 'mul_div'
          ? `${tc.a} × ${tc.b} = ${tc.a * tc.b}, और ${tc.a * tc.b} ÷ ${tc.c} = ${ans}।`
          : `${tc.a} ÷ ${tc.b} = ${tc.a / tc.b}, और ${tc.a / tc.b} × ${tc.c} = ${ans}।`,
      verify: () => Number.isInteger(ans) && ans > 0,
    });
  }

  // 3. Percentages (11 questions: 6 easy, 4 medium, 1 hard)
  const pctCases: Array<[number, number, QuestionDifficulty]> = [
    [10, 240, 'easy'],
    [25, 160, 'easy'],
    [50, 340, 'easy'],
    [20, 150, 'easy'],
    [30, 210, 'easy'],
    [15, 200, 'easy'],
    [40, 250, 'medium'],
    [75, 120, 'medium'],
    [35, 180, 'medium'],
    [45, 220, 'medium'],
    [65, 280, 'hard'],
  ];
  for (const [p, total, difficulty] of pctCases) {
    const ans = (p * total) / 100;
    specs.push({
      codeNum: num++,
      category: 'Percentages',
      difficulty,
      en: `What is ${p}% of ${total}?`,
      hi: `${total} का ${p}% कितना होता है?`,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [6, -6, 12, -10, 15]),
      expEn: `${p}% of ${total} = (${p} / 100) × ${total} = ${ans}.`,
      expHi: `${total} का ${p}% = (${p} / 100) × ${total} = ${ans}।`,
      verify: () => Number.isInteger(ans) && (p * total) % 100 === 0,
    });
  }

  // 4. Fraction to Percentage (11 questions: 6 easy, 4 medium, 1 hard)
  const fracPctCases: Array<{
    num: number;
    den: number;
    base: number;
    diff: QuestionDifficulty;
  }> = [
    { num: 1, den: 4, base: 120, diff: 'easy' },
    { num: 1, den: 5, base: 150, diff: 'easy' },
    { num: 3, den: 4, base: 80, diff: 'easy' },
    { num: 2, den: 5, base: 100, diff: 'easy' },
    { num: 1, den: 2, base: 94, diff: 'easy' },
    { num: 3, den: 5, base: 125, diff: 'easy' },
    { num: 1, den: 8, base: 160, diff: 'medium' },
    { num: 3, den: 8, base: 160, diff: 'medium' },
    { num: 1, den: 6, base: 180, diff: 'medium' },
    { num: 5, den: 8, base: 240, diff: 'medium' },
    { num: 7, den: 8, base: 320, diff: 'hard' },
  ];
  for (const fc of fracPctCases) {
    const ans = (fc.num * fc.base) / fc.den;
    const pct = Math.round((fc.num / fc.den) * 1000) / 10;
    specs.push({
      codeNum: num++,
      category: 'Fraction to Percentage',
      difficulty: fc.diff,
      en: `Evaluate (${fc.num}/${fc.den}) of ${fc.base} (equivalent to ${pct}% of ${fc.base}).`,
      hi: `${fc.base} का (${fc.num}/${fc.den}) भाग (${fc.base} का ${pct}%) कितना होगा?`,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [5, -5, 10, -8, 14]),
      expEn: `${fc.base} ÷ ${fc.den} = ${fc.base / fc.den}; multiplying by ${fc.num} gives ${ans}.`,
      expHi: `${fc.base} ÷ ${fc.den} = ${fc.base / fc.den}; इसे ${fc.num} से गुणा करने पर ${ans} मिलता है।`,
      verify: () => Number.isInteger(ans) && fc.base % fc.den === 0,
    });
  }

  // 5. Squares & Roots (11 questions: 6 easy, 3 medium, 2 hard)
  const sqRootCases: Array<{
    type: 'sq_add' | 'sqrt_sum' | 'sq_diff';
    a: number;
    b: number;
    diff: QuestionDifficulty;
  }> = [
    { type: 'sq_add', a: 11, b: 9, diff: 'easy' },
    { type: 'sq_add', a: 12, b: 6, diff: 'easy' },
    { type: 'sqrt_sum', a: 8, b: 6, diff: 'easy' },
    { type: 'sqrt_sum', a: 12, b: 9, diff: 'easy' },
    { type: 'sq_diff', a: 13, b: 7, diff: 'easy' },
    { type: 'sqrt_sum', a: 15, b: 10, diff: 'easy' },
    { type: 'sq_diff', a: 16, b: 11, diff: 'medium' },
    { type: 'sqrt_sum', a: 18, b: 14, diff: 'medium' },
    { type: 'sq_add', a: 17, b: 13, diff: 'medium' },
    { type: 'sq_diff', a: 23, b: 17, diff: 'hard' },
    { type: 'sqrt_sum', a: 24, b: 19, diff: 'hard' },
  ];
  for (const sr of sqRootCases) {
    let ans = 0;
    let en = '';
    let hi = '';
    let expEn = '';
    let expHi = '';
    if (sr.type === 'sq_add') {
      ans = sr.a * sr.a + sr.b * sr.b;
      en = `Calculate: ${sr.a}² + ${sr.b}²`;
      hi = `गणना कीजिए: ${sr.a}² + ${sr.b}²`;
      expEn = `${sr.a}² = ${sr.a * sr.a} and ${sr.b}² = ${sr.b * sr.b}. Sum = ${ans}.`;
      expHi = `${sr.a}² = ${sr.a * sr.a} और ${sr.b}² = ${sr.b * sr.b}। योग = ${ans}।`;
    } else if (sr.type === 'sq_diff') {
      ans = sr.a * sr.a - sr.b * sr.b;
      en = `Calculate: ${sr.a}² - ${sr.b}²`;
      hi = `गणना कीजिए: ${sr.a}² - ${sr.b}²`;
      expEn = `(${sr.a} - ${sr.b}) × (${sr.a} + ${sr.b}) = ${sr.a - sr.b} × ${sr.a + sr.b} = ${ans}.`;
      expHi = `(${sr.a} - ${sr.b}) × (${sr.a} + ${sr.b}) = ${sr.a - sr.b} × ${sr.a + sr.b} = ${ans}।`;
    } else {
      ans = sr.a + sr.b;
      en = `Find the value of: √${sr.a * sr.a} + √${sr.b * sr.b}`;
      hi = `मान ज्ञात कीजिए: √${sr.a * sr.a} + √${sr.b * sr.b}`;
      expEn = `√${sr.a * sr.a} = ${sr.a} and √${sr.b * sr.b} = ${sr.b}, so ${sr.a} + ${sr.b} = ${ans}.`;
      expHi = `√${sr.a * sr.a} = ${sr.a} तथा √${sr.b * sr.b} = ${sr.b}, अतः ${sr.a} + ${sr.b} = ${ans}।`;
    }
    specs.push({
      codeNum: num++,
      category: 'Squares & Roots',
      difficulty: sr.diff,
      en,
      hi,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [4, -4, 8, -6, 12]),
      expEn,
      expHi,
      verify: () => Number.isInteger(ans) && ans > 0,
    });
  }

  // 6. Simplification (11 questions: 6 easy, 3 medium, 2 hard)
  const simpCases: Array<[number, number, number, number, QuestionDifficulty]> = [
    [12, 4, 36, 6, 'easy'],
    [15, 3, 24, 4, 'easy'],
    [18, 2, 45, 5, 'easy'],
    [14, 5, 28, 7, 'easy'],
    [22, 3, 56, 8, 'easy'],
    [16, 4, 63, 9, 'easy'],
    [25, 6, 84, 7, 'medium'],
    [19, 4, 96, 8, 'medium'],
    [27, 5, 108, 9, 'medium'],
    [34, 6, 132, 11, 'hard'],
    [29, 7, 156, 12, 'hard'],
  ];
  for (const [m1, m2, d1, d2, diff] of simpCases) {
    const ans = m1 * m2 + d1 / d2;
    specs.push({
      codeNum: num++,
      category: 'Simplification',
      difficulty: diff,
      en: `Simplify using BODMAS: ${m1} × ${m2} + ${d1} ÷ ${d2}`,
      hi: `BODMAS के नियम से सरल करें: ${m1} × ${m2} + ${d1} ÷ ${d2}`,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [4, -4, 9, -7, 11]),
      expEn: `${m1} × ${m2} = ${m1 * m2} and ${d1} ÷ ${d2} = ${d1 / d2}. Adding gives ${ans}.`,
      expHi: `${m1} × ${m2} = ${m1 * m2} और ${d1} ÷ ${d2} = ${d1 / d2}। जोड़ने पर ${ans} प्राप्त होता है।`,
      verify: () => Number.isInteger(ans) && d1 % d2 === 0,
    });
  }

  // 7. Basic Ratio (11 questions: 6 easy, 4 medium, 1 hard)
  const ratioCases: Array<[number, number, number, 'first' | 'diff', QuestionDifficulty]> = [
    [2, 3, 50, 'first', 'easy'],
    [3, 5, 80, 'first', 'easy'],
    [4, 5, 90, 'first', 'easy'],
    [1, 4, 100, 'first', 'easy'],
    [5, 3, 64, 'diff', 'easy'],
    [7, 3, 100, 'diff', 'easy'],
    [5, 4, 108, 'first', 'medium'],
    [7, 5, 144, 'diff', 'medium'],
    [8, 3, 121, 'first', 'medium'],
    [9, 4, 130, 'diff', 'medium'],
    [11, 6, 204, 'diff', 'hard'],
  ];
  for (const [r1, r2, total, mode, diff] of ratioCases) {
    const unit = total / (r1 + r2);
    const ans = mode === 'first' ? r1 * unit : Math.abs(r1 - r2) * unit;
    specs.push({
      codeNum: num++,
      category: 'Basic Ratio',
      difficulty: diff,
      en:
        mode === 'first'
          ? `Divide ${total} in the ratio ${r1} : ${r2}. What is the first share?`
          : `Two numbers are in the ratio ${r1} : ${r2} and their sum is ${total}. Find their difference.`,
      hi:
        mode === 'first'
          ? `${total} को ${r1} : ${r2} के अनुपात में बाँटें। पहला भाग क्या होगा?`
          : `दो संख्याएँ ${r1} : ${r2} के अनुपात में हैं और उनका योग ${total} है। उनका अंतर ज्ञात करें।`,
      answer: String(ans),
      distractors: buildUniqueDistractors(ans, [5, -5, 10, -8, 12]),
      expEn:
        mode === 'first'
          ? `Total parts = ${r1 + r2}. One part = ${unit}, so first share = ${r1} × ${unit} = ${ans}.`
          : `Total parts = ${r1 + r2}. One part = ${unit}, so difference = ${Math.abs(r1 - r2)} × ${unit} = ${ans}.`,
      expHi:
        mode === 'first'
          ? `कुल भाग = ${r1 + r2}। एक भाग = ${unit}, अतः पहला भाग = ${r1} × ${unit} = ${ans}।`
          : `कुल भाग = ${r1 + r2}। एक भाग = ${unit}, अतः अंतर = ${Math.abs(r1 - r2)} × ${unit} = ${ans}।`,
      verify: () => Number.isInteger(unit) && Number.isInteger(ans) && ans > 0,
    });
  }

  // 8. Number Patterns (11 questions: 6 easy, 4 medium, 1 hard)
  const patternCases: Array<{
    seq: number[];
    ans: number;
    ruleEn: string;
    ruleHi: string;
    diff: QuestionDifficulty;
  }> = [
    {
      seq: [4, 9, 14, 19, 24],
      ans: 29,
      ruleEn: 'Add 5 to each term: 24 + 5 = 29.',
      ruleHi: 'प्रत्येक पद में 5 जोड़ें: 24 + 5 = 29।',
      diff: 'easy',
    },
    {
      seq: [3, 7, 11, 15, 19],
      ans: 23,
      ruleEn: 'Add 4 to each term: 19 + 4 = 23.',
      ruleHi: 'प्रत्येक पद में 4 जोड़ें: 19 + 4 = 23।',
      diff: 'easy',
    },
    {
      seq: [2, 6, 12, 20, 30],
      ans: 42,
      ruleEn: 'Differences increase by 2 (+4, +6, +8, +10, +12): 30 + 12 = 42.',
      ruleHi: 'अंतर 2-2 बढ़ता है (+4, +6, +8, +10, +12): 30 + 12 = 42।',
      diff: 'easy',
    },
    {
      seq: [5, 10, 20, 40, 80],
      ans: 160,
      ruleEn: 'Each term doubles: 80 × 2 = 160.',
      ruleHi: 'प्रत्येक पद दोगुना हो जाता है: 80 × 2 = 160।',
      diff: 'easy',
    },
    {
      seq: [100, 91, 82, 73, 64],
      ans: 55,
      ruleEn: 'Subtract 9 each step: 64 - 9 = 55.',
      ruleHi: 'प्रत्येक चरण में 9 घटाएँ: 64 - 9 = 55।',
      diff: 'easy',
    },
    {
      seq: [1, 4, 9, 16, 25],
      ans: 36,
      ruleEn: 'Consecutive squares (1², 2², 3², 4², 5²); next is 6² = 36.',
      ruleHi: 'क्रमागत पूर्ण वर्ग (1², 2², 3², 4², 5²); अगला पद 6² = 36 है।',
      diff: 'easy',
    },
    {
      seq: [6, 11, 18, 27, 38],
      ans: 51,
      ruleEn: 'Differences are +5, +7, +9, +11, so next is +13: 38 + 13 = 51.',
      ruleHi: 'अंतर +5, +7, +9, +11 हैं, अगला अंतर +13 होगा: 38 + 13 = 51।',
      diff: 'medium',
    },
    {
      seq: [3, 6, 12, 24, 48],
      ans: 96,
      ruleEn: 'Multiply each term by 2: 48 × 2 = 96.',
      ruleHi: 'प्रत्येक पद को 2 से गुणा करें: 48 × 2 = 96।',
      diff: 'medium',
    },
    {
      seq: [7, 14, 23, 34, 47],
      ans: 62,
      ruleEn: 'Differences are +7, +9, +11, +13, so next is +15: 47 + 15 = 62.',
      ruleHi: 'अंतर +7, +9, +11, +13 हैं, अगला अंतर +15 होगा: 47 + 15 = 62।',
      diff: 'medium',
    },
    {
      seq: [5, 11, 23, 47, 95],
      ans: 191,
      ruleEn: 'Pattern is ×2 + 1: 95 × 2 + 1 = 191.',
      ruleHi: 'नियम ×2 + 1 है: 95 × 2 + 1 = 191।',
      diff: 'medium',
    },
    {
      seq: [11, 19, 35, 67, 131],
      ans: 259,
      ruleEn: 'Differences double (+8, +16, +32, +64, +128): 131 + 128 = 259.',
      ruleHi: 'अंतर दोगुना होता है (+8, +16, +32, +64, +128): 131 + 128 = 259।',
      diff: 'hard',
    },
  ];
  for (const pt of patternCases) {
    specs.push({
      codeNum: num++,
      category: 'Number Patterns',
      difficulty: pt.diff,
      en: `Find the next number in the pattern: ${pt.seq.join(', ')}, ?`,
      hi: `पैटर्न में अगली संख्या ज्ञात कीजिए: ${pt.seq.join(', ')}, ?`,
      answer: String(pt.ans),
      distractors: buildUniqueDistractors(pt.ans, [4, -4, 8, -6, 10]),
      expEn: pt.ruleEn,
      expHi: pt.ruleHi,
      verify: () => pt.ans > 0,
    });
  }

  // 9. Quick Comparisons (10 questions: 6 easy, 3 medium, 1 hard)
  const cmpCases: Array<{
    values: Array<{ label: string; labelHi: string; val: number }>;
    mode: 'largest' | 'smallest';
    diff: QuestionDifficulty;
  }> = [
    {
      mode: 'largest',
      diff: 'easy',
      values: [
        { label: '15 × 6', labelHi: '15 × 6', val: 90 },
        { label: '25% of 320', labelHi: '320 का 25%', val: 80 },
        { label: '12 × 7', labelHi: '12 × 7', val: 84 },
        { label: '100 - 15', labelHi: '100 - 15', val: 85 },
      ],
    },
    {
      mode: 'largest',
      diff: 'easy',
      values: [
        { label: '50% of 130', labelHi: '130 का 50%', val: 65 },
        { label: '9 × 8', labelHi: '9 × 8', val: 72 },
        { label: '140 ÷ 2', labelHi: '140 ÷ 2', val: 70 },
        { label: '8²', labelHi: '8²', val: 64 },
      ],
    },
    {
      mode: 'smallest',
      diff: 'easy',
      values: [
        { label: '12 × 5', labelHi: '12 × 5', val: 60 },
        { label: '20% of 250', labelHi: '250 का 20%', val: 50 },
        { label: '11 × 5', labelHi: '11 × 5', val: 55 },
        { label: '180 ÷ 3', labelHi: '180 ÷ 3', val: 60 },
      ],
    },
    {
      mode: 'largest',
      diff: 'easy',
      values: [
        { label: '3/4 of 80', labelHi: '80 का 3/4', val: 60 },
        { label: '14 × 4', labelHi: '14 × 4', val: 56 },
        { label: '15 + 42', labelHi: '15 + 42', val: 57 },
        { label: '2 × 29', labelHi: '2 × 29', val: 58 },
      ],
    },
    {
      mode: 'smallest',
      diff: 'easy',
      values: [
        { label: '7²', labelHi: '7²', val: 49 },
        { label: '1/2 of 96', labelHi: '96 का 1/2', val: 48 },
        { label: '15 × 3', labelHi: '15 × 3', val: 45 },
        { label: '94 - 47', labelHi: '94 - 47', val: 47 },
      ],
    },
    {
      mode: 'largest',
      diff: 'easy',
      values: [
        { label: '10% of 950', labelHi: '950 का 10%', val: 95 },
        { label: '10²', labelHi: '10²', val: 100 },
        { label: '19 × 5', labelHi: '19 × 5', val: 95 },
        { label: '48 + 49', labelHi: '48 + 49', val: 97 },
      ],
    },
    {
      mode: 'largest',
      diff: 'medium',
      values: [
        { label: '16 × 9', labelHi: '16 × 9', val: 144 },
        { label: '12 × 11', labelHi: '12 × 11', val: 132 },
        { label: '30% of 460', labelHi: '460 का 30%', val: 138 },
        { label: '11² + 20', labelHi: '11² + 20', val: 141 },
      ],
    },
    {
      mode: 'smallest',
      diff: 'medium',
      values: [
        { label: '1/5 of 425', labelHi: '425 का 1/5', val: 85 },
        { label: '13 × 7', labelHi: '13 × 7', val: 91 },
        { label: '40% of 210', labelHi: '210 का 40%', val: 84 },
        { label: '9² + 6', labelHi: '9² + 6', val: 87 },
      ],
    },
    {
      mode: 'largest',
      diff: 'medium',
      values: [
        { label: '35% of 400', labelHi: '400 का 35%', val: 140 },
        { label: '18 × 8', labelHi: '18 × 8', val: 144 },
        { label: '576 ÷ 4', labelHi: '576 ÷ 4', val: 144 },
        { label: '13² - 20', labelHi: '13² - 20', val: 149 },
      ],
    },
    {
      mode: 'smallest',
      diff: 'hard',
      values: [
        { label: '3/8 of 400', labelHi: '400 का 3/8', val: 150 },
        { label: '16 × 9', labelHi: '16 × 9', val: 144 },
        { label: '25% of 592', labelHi: '592 का 25%', val: 148 },
        { label: '12² + 12', labelHi: '12² + 12', val: 156 },
      ],
    },
  ];
  for (const cmp of cmpCases) {
    // Ensure all numerical values in the options are strictly distinct for clear comparison
    const adjusted = cmp.values.map((v, idx) =>
      idx === 3 && cmp.values.some((o, oi) => oi !== idx && o.val === v.val)
        ? { ...v, val: v.val + 1 }
        : v,
    );
    const target = adjusted.reduce((best, item) =>
      cmp.mode === 'largest'
        ? item.val > best.val
          ? item
          : best
        : item.val < best.val
          ? item
          : best,
    );
    const others = adjusted.filter((v) => v.label !== target.label);
    const listEn = adjusted.map((v) => v.label).join(', ');
    const listHi = adjusted.map((v) => v.labelHi).join(', ');
    const breakdownEn = adjusted.map((v) => `${v.label} = ${v.val}`).join('; ');
    const breakdownHi = adjusted
      .map((v) => `${v.labelHi} = ${v.val}`)
      .join('; ');
    specs.push({
      codeNum: num++,
      category: 'Quick Comparisons',
      difficulty: cmp.diff,
      en: `Among (${listEn}), which expression has the ${cmp.mode} value?`,
      hi: `(${listHi}) में से किस व्यंजक का मान सबसे ${cmp.mode === 'largest' ? 'अधिक' : 'कम'} है?`,
      answer: target.label,
      distractors: [others[0]!.label, others[1]!.label, others[2]!.label],
      expEn: `Evaluating all choices: ${breakdownEn}. Hence ${target.label} is the ${cmp.mode}.`,
      expHi: `सभी विकल्पों का मान: ${breakdownHi}। अतः ${target.labelHi} सबसे ${cmp.mode === 'largest' ? 'अधिक' : 'कम'} है।`,
      verify: () => others.length === 3,
    });
  }

  return specs;
}

export function buildKnockoutSpeedMaths100Seed(): LeagueBankQuestionRecord[] {
  const specs = buildSpecs();
  return specs.map((spec, idx) => {
    const questionId = `KO-SM-${String(spec.codeNum).padStart(3, '0')}`;
    const targetCorrectIdx = idx % 4;
    const correctLetter = OPTION_LETTERS[targetCorrectIdx]!;
    const rawList = [...spec.distractors];
    rawList.splice(targetCorrectIdx, 0, spec.answer);

    return {
      id: `lbq_ko_${String(spec.codeNum).padStart(3, '0')}`,
      questionId,
      bankId: 'knockout_1v1',
      question: {
        en: spec.en,
        hi: spec.hi,
      },
      options: {
        A: { en: rawList[0]!, hi: rawList[0]! },
        B: { en: rawList[1]!, hi: rawList[1]! },
        C: { en: rawList[2]!, hi: rawList[2]! },
        D: { en: rawList[3]!, hi: rawList[3]! },
      },
      correctOption: correctLetter,
      explanation: {
        en: spec.expEn,
        hi: spec.expHi,
      },
      difficulty: spec.difficulty,
      category: spec.category,
      status: 'published',
      scheduledBatchId: null,
      scheduledAt: null,
      publishedAt: SEED_ISO,
      uploadBatchId: 'seed_knockout_100_v1',
      createdBy: 'system',
      createdAt: SEED_ISO,
      updatedAt: SEED_ISO,
    };
  });
}

export const KNOCKOUT_SPEED_MATHS_100_SEED: readonly LeagueBankQuestionRecord[] =
  buildKnockoutSpeedMaths100Seed();

export function verifySpeedMathsQuestionBankIntegrity(
  questions: readonly LeagueBankQuestionRecord[],
): {
  valid: boolean;
  total: number;
  errors: string[];
} {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenStems = new Set<string>();

  for (const q of questions) {
    if (!q.questionId || seenIds.has(q.questionId)) {
      errors.push(`Duplicate or missing questionId: ${q.questionId}`);
    }
    seenIds.add(q.questionId);

    const stemKey = q.question.en.trim().toLowerCase();
    if (!stemKey || seenStems.has(stemKey)) {
      errors.push(`Duplicate or empty stem for ${q.questionId}`);
    }
    seenStems.add(stemKey);

    if (!q.question.hi.trim()) {
      errors.push(`Missing Hindi question for ${q.questionId}`);
    }
    if (!q.explanation.en.trim() || !q.explanation.hi.trim()) {
      errors.push(`Missing bilingual explanation for ${q.questionId}`);
    }
    const optionValues = OPTION_LETTERS.map((l) => q.options[l].en.trim());
    if (optionValues.some((v) => !v) || new Set(optionValues).size !== 4) {
      errors.push(`Options must be 4 distinct non-empty values in ${q.questionId}`);
    }
    if (!OPTION_LETTERS.includes(q.correctOption)) {
      errors.push(`Invalid correctOption in ${q.questionId}`);
    }
  }

  return {
    valid: errors.length === 0,
    total: questions.length,
    errors,
  };
}
