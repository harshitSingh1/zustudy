import type { QuestionDifficulty } from '@/types/domain';
import type {
  LeagueBankQuestionRecord,
  LeagueCorrectOptionLetter,
} from '@/types/league';

const SEED_ISO = '2026-11-14T08:00:00.000Z';
const LETTERS: readonly LeagueCorrectOptionLetter[] = ['A', 'B', 'C', 'D'];

interface SeasonSeedTemplate {
  category: string;
  difficulty: QuestionDifficulty;
  en: string;
  hi: string;
  answer: string;
  wrong: [string, string, string];
  expEn: string;
  expHi: string;
}

function buildGeneratedSeasonBatch(params: {
  bankId: 'weekly_league' | 'biweekly_league';
  prefix: string;
  count: number;
  offsetSeed: number;
}): LeagueBankQuestionRecord[] {
  const { bankId, prefix, count, offsetSeed } = params;
  const templates: SeasonSeedTemplate[] = [];

  // Build 40 distinct parameterized questions (12 easy, 20 medium, 8 hard) per league bank
  for (let i = 0; i < count; i += 1) {
    const difficulty: QuestionDifficulty =
      i < 12 ? 'easy' : i < 32 ? 'medium' : 'hard';
    const k = i + 1 + offsetSeed;
    const bucket = i % 5;

    if (bucket === 0) {
      // Quantitative Percentage & Profit
      const cp = (10 + (k % 15)) * 40;
      const pct = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 15 : 25;
      const sp = cp + (cp * pct) / 100;
      templates.push({
        category: 'Profit & Loss',
        difficulty,
        en: `An item bought for ₹${cp} is sold at a ${pct}% profit. What is the selling price?`,
        hi: `₹${cp} में खरीदी गई एक वस्तु को ${pct}% लाभ पर बेचा जाता है। विक्रय मूल्य क्या है?`,
        answer: `₹${sp}`,
        wrong: [`₹${sp - 20}`, `₹${sp + 20}`, `₹${sp + 40}`],
        expEn: `Profit = ${pct}% of ₹${cp} = ₹${(cp * pct) / 100}. Selling Price = ₹${cp} + ₹${(cp * pct) / 100} = ₹${sp}.`,
        expHi: `लाभ = ₹${cp} का ${pct}% = ₹${(cp * pct) / 100}। विक्रय मूल्य = ₹${sp}।`,
      });
    } else if (bucket === 1) {
      // Time & Distance
      const speed = 36 + (k % 8) * 6;
      const hours = 2 + (k % 4);
      const dist = speed * hours;
      templates.push({
        category: 'Speed & Distance',
        difficulty,
        en: `A train travels at a uniform speed of ${speed} km/h for ${hours} hours. Find the total distance covered.`,
        hi: `एक ट्रेन ${speed} किमी/घंटा की एकसमान गति से ${hours} घंटे चलती है। तय की गई कुल दूरी ज्ञात कीजिए।`,
        answer: `${dist} km`,
        wrong: [`${dist - 12} km`, `${dist + 18} km`, `${dist + 24} km`],
        expEn: `Distance = Speed × Time = ${speed} × ${hours} = ${dist} km.`,
        expHi: `दूरी = चाल × समय = ${speed} × ${hours} = ${dist} किमी।`,
      });
    } else if (bucket === 2) {
      // Average & Number Reasoning
      const mid = 18 + k * 2;
      const sum = mid * 5;
      templates.push({
        category: 'Averages',
        difficulty,
        en: `The average of 5 consecutive even numbers centered at ${mid} is ${mid}. What is their sum?`,
        hi: `${mid} पर केंद्रित 5 क्रमागत सम संख्याओं का औसत ${mid} है। उनका योग क्या है?`,
        answer: String(sum),
        wrong: [String(sum - 10), String(sum + 10), String(sum + 20)],
        expEn: `Sum = Average × Count = ${mid} × 5 = ${sum}.`,
        expHi: `योग = औसत × संख्या = ${mid} × 5 = ${sum}।`,
      });
    } else if (bucket === 3) {
      // Simple Interest
      const principal = (12 + (k % 12)) * 200;
      const rate = 5 + (k % 4);
      const years = 2 + (k % 3);
      const si = (principal * rate * years) / 100;
      templates.push({
        category: 'Simple Interest',
        difficulty,
        en: `Find the simple interest on ₹${principal} at ${rate}% per annum for ${years} years.`,
        hi: `₹${principal} पर ${rate}% वार्षिक दर से ${years} वर्षों का साधारण ब्याज ज्ञात कीजिए।`,
        answer: `₹${si}`,
        wrong: [`₹${si + 30}`, `₹${Math.max(10, si - 25)}`, `₹${si + 60}`],
        expEn: `SI = (P × R × T) / 100 = (${principal} × ${rate} × ${years}) / 100 = ₹${si}.`,
        expHi: `साधारण ब्याज = (मूलधन × दर × समय) / 100 = ₹${si}।`,
      });
    } else {
      // Ratio & Mixture
      const partA = 2 + (k % 4);
      const partB = partA + 2;
      const mult = 12 + (k % 7) * 3;
      const total = (partA + partB) * mult;
      const shareB = partB * mult;
      templates.push({
        category: 'Ratio & Proportion',
        difficulty,
        en: `A sum of ₹${total} is shared between A and B in the ratio ${partA} : ${partB}. Find B's share.`,
        hi: `₹${total} की राशि को A और B के बीच ${partA} : ${partB} के अनुपात में बाँटा गया है। B का हिस्सा ज्ञात कीजिए।`,
        answer: `₹${shareB}`,
        wrong: [
          `₹${partA * mult}`,
          `₹${shareB + mult}`,
          `₹${Math.max(10, shareB - mult)}`,
        ],
        expEn: `One unit = ${total} ÷ ${partA + partB} = ${mult}. B's share = ${partB} × ${mult} = ₹${shareB}.`,
        expHi: `एक इकाई = ${total} ÷ ${partA + partB} = ${mult}। B का हिस्सा = ₹${shareB}।`,
      });
    }
  }

  return templates.map((tpl, idx) => {
    const qId = `${prefix}-${String(idx + 1).padStart(3, '0')}`;
    const correctIdx = (idx + offsetSeed) % 4;
    const rawOpts = [...tpl.wrong];
    rawOpts.splice(correctIdx, 0, tpl.answer);

    return {
      id: `lbq_${bankId}_${String(idx + 1).padStart(3, '0')}`,
      questionId: qId,
      bankId,
      question: { en: tpl.en, hi: tpl.hi },
      options: {
        A: { en: rawOpts[0]!, hi: rawOpts[0]! },
        B: { en: rawOpts[1]!, hi: rawOpts[1]! },
        C: { en: rawOpts[2]!, hi: rawOpts[2]! },
        D: { en: rawOpts[3]!, hi: rawOpts[3]! },
      },
      correctOption: LETTERS[correctIdx]!,
      explanation: { en: tpl.expEn, hi: tpl.expHi },
      difficulty: tpl.difficulty,
      category: tpl.category,
      status: 'published',
      scheduledBatchId: null,
      scheduledAt: null,
      publishedAt: SEED_ISO,
      uploadBatchId: `seed_${bankId}_starter_v1`,
      createdBy: 'system',
      createdAt: SEED_ISO,
      updatedAt: SEED_ISO,
    };
  });
}

export const WEEKLY_LEAGUE_STARTER_40: readonly LeagueBankQuestionRecord[] =
  buildGeneratedSeasonBatch({
    bankId: 'weekly_league',
    prefix: 'WL-S1-Q',
    count: 40,
    offsetSeed: 0,
  });

export const BIWEEKLY_LEAGUE_STARTER_40: readonly LeagueBankQuestionRecord[] =
  buildGeneratedSeasonBatch({
    bankId: 'biweekly_league',
    prefix: 'BL-S1-Q',
    count: 40,
    offsetSeed: 100,
  });

export function buildIndependentLeagueQuestionBanksSeed(): LeagueBankQuestionRecord[] {
  return [...WEEKLY_LEAGUE_STARTER_40, ...BIWEEKLY_LEAGUE_STARTER_40];
}
