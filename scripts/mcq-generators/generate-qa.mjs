import {
  gcd,
  lcm,
  buildNumericOptions,
  assembleQuestion,
  CONTEXT_FRAMES,
  QUESTION_TAILS,
} from './utils.mjs';

const ACTORS = [
  ['Aarav', 'आरव'], ['Meera', 'मीरा'], ['Rohan', 'रोहन'], ['Kavya', 'काव्या'], ['Vikram', 'विक्रम'],
  ['Ananya', 'अनन्या'], ['Dev', 'देव'], ['Nisha', 'निशा'], ['Karan', 'करण'], ['Pooja', 'पूजा'],
  ['Siddharth', 'सिद्धार्थ'], ['Ritu', 'ऋतु'], ['Manish', 'मनीष'], ['Sneha', 'स्नेहा'], ['Arjun', 'अर्जुन'],
  ['Divya', 'दिव्या'], ['Nikhil', 'निखिल'], ['Priya', 'प्रिया'], ['Rahul', 'राहुल'], ['Swati', 'स्वाति'],
  ['Harsh', 'हर्ष'], ['Neha', 'नेहा'], ['Varun', 'वरुण'], ['Aditi', 'अदिति'], ['Gaurav', 'गौरव'],
];

const ITEMS = [
  ['notebooks', 'नोटबुक'], ['calculators', 'कैलकुलेटर'], ['lanterns', 'लालटेन'], ['water bottles', 'पानी की बोतलें'],
  ['textbooks', 'पाठ्यपुस्तकें'], ['compasses', 'कम्पास'], ['desks', 'डेस्क'], ['chairs', 'कुर्सियाँ'],
  ['watches', 'घड़ियाँ'], ['backpacks', 'बैग'], ['jackets', 'जैकेट'], ['helmets', 'हेलमेट'],
  ['keyboards', 'कीबोर्ड'], ['monitors', 'मॉनिटर'], ['printers', 'प्रिंटर'], ['tablets', 'टैबलेट'],
  ['Thermos flasks', 'थर्मस फ्लास्क'], ['study lamps', 'स्टडी लैंप'], ['file folders', 'फ़ाइल फ़ोल्डर'], ['Globes', 'ग्लोब'],
];

export function generateQaTopics() {
  const result = {};

  // 1. QA-ARI-003: LCM and HCF
  result['QA-ARI-003'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const variant = idx % 5;
    let qEn, qHi, ans, deltas, expEn, expHi, unitEn = '', unitHi = '';

    if (variant === 0) {
      const a = 12 + idx * 2;
      const b = 18 + idx * 3;
      ans = lcm(a, b);
      deltas = [a, -gcd(a, b), b, ans + 6];
      qEn = `${f.en} two automated bells ring at intervals of ${a} seconds and ${b} seconds respectively. After how many seconds will both bells ring together again? ${t.en}`;
      qHi = `${f.hi} दो स्वचालित घंटियाँ क्रमशः ${a} सेकंड और ${b} सेकंड के अंतराल पर बजती हैं। कितने सेकंड बाद दोनों घंटियाँ फिर एक साथ बजेंगी? ${t.hi}`;
      expEn = `The time before both bells ring together equals LCM(${a}, ${b}) = (${a}×${b})/HCF(${a}, ${b}) = ${ans} seconds.`;
      expHi = `दोनों घंटियों के एक साथ बजने का समय = LCM(${a}, ${b}) = (${a}×${b})/HCF(${a}, ${b}) = ${ans} सेकंड।`;
    } else if (variant === 1) {
      const h = 4 + (idx % 9);
      const p = 3 + (idx % 5);
      const q = p + 1 + (idx % 3); // coprime or small
      const n1 = h * p;
      const n2 = h * q;
      ans = gcd(n1, n2);
      deltas = [ans + 2, ans * 2, Math.max(1, ans - 2), ans + 5];
      qEn = `${f.en} a merchant has ${n1} litres of groundnut oil and ${n2} litres of sesame oil. What is the maximum capacity (in litres) of a container that can measure both quantities an exact number of times? ${t.en}`;
      qHi = `${f.hi} एक व्यापारी के पास ${n1} लीटर मूंगफली का तेल और ${n2} लीटर तिल का तेल है। उस पात्र की अधिकतम धारिता (लीटर में) क्या है जो दोनों मात्राओं को पूरी-पूरी बार माप सके? ${t.hi}`;
      expEn = `The maximum measuring container capacity is HCF(${n1}, ${n2}) = ${ans} litres.`;
      expHi = `पात्र की अधिकतम धारिता = HCF(${n1}, ${n2}) = ${ans} लीटर।`;
    } else if (variant === 2) {
      const gVal = 6 + (idx % 8);
      const u = 2 + (idx % 4);
      const v = u + 3;
      const num1 = gVal * u;
      const num2 = gVal * v;
      const lVal = lcm(num1, num2);
      const hVal = gcd(num1, num2);
      ans = num2;
      deltas = [num1, num2 + hVal, num2 - hVal, lVal];
      qEn = `${f.en} the LCM of two positive integers is ${lVal} and their HCF is ${hVal}. If one of the integers is ${num1}, what is the other integer? ${t.en}`;
      qHi = `${f.hi} दो धनात्मक पूर्णांकों का ल.स.प. (LCM) ${lVal} है और उनका म.स.प. (HCF) ${hVal} है। यदि एक संख्या ${num1} है, तो दूसरी संख्या क्या है? ${t.hi}`;
      expEn = `Using Product of two numbers = LCM × HCF, the second number is (${lVal} × ${hVal}) ÷ ${num1} = ${ans}.`;
      expHi = `दो संख्याओं का गुणनफल = LCM × HCF के सूत्र से दूसरी संख्या = (${lVal} × ${hVal}) ÷ ${num1} = ${ans}।`;
    } else if (variant === 3) {
      const a = 8 + (idx % 7);
      const b = 10 + (idx % 6);
      const rem = 3 + (idx % 4);
      ans = lcm(a, b) + rem;
      deltas = [lcm(a, b) - rem, lcm(a, b), ans + a, ans + b];
      qEn = `${f.en} find the smallest positive integer which when divided by ${a} and ${b} leaves a remainder of ${rem} in each case. ${t.en}`;
      qHi = `${f.hi} वह सबसे छोटी धनात्मक संख्या ज्ञात करें जिसे ${a} और ${b} से विभाजित करने पर प्रत्येक स्थिति में ${rem} शेष बचता है। ${t.hi}`;
      expEn = `Required number = LCM(${a}, ${b}) + ${rem} = ${lcm(a, b)} + ${rem} = ${ans}.`;
      expHi = `अभीष्ट संख्या = LCM(${a}, ${b}) + ${rem} = ${lcm(a, b)} + ${rem} = ${ans}।`;
    } else {
      const r1 = 3 + (idx % 4);
      const r2 = r1 + 2;
      const h = 5 + Math.floor(idx / 5);
      ans = r1 * h + r2 * h;
      deltas = [ans + h, ans - h, lcm(r1 * h, r2 * h), h * r1 * r2];
      qEn = `${f.en} two numbers are in the ratio ${r1}:${r2} and their HCF is ${h}. What is the sum of these two numbers? ${t.en}`;
      qHi = `${f.hi} दो संख्याओं का अनुपात ${r1}:${r2} है और उनका म.स.प. (HCF) ${h} है। इन दोनों संख्याओं का योग क्या है? ${t.hi}`;
      expEn = `The numbers are ${r1}×${h} = ${r1 * h} and ${r2}×${h} = ${r2 * h}. Their sum is ${ans}.`;
      expHi = `संख्याएँ ${r1}×${h} = ${r1 * h} और ${r2}×${h} = ${r2 * h} हैं। उनका योग = ${ans}।`;
    }
    const opts = buildNumericOptions(ans, deltas, unitEn, unitHi);
    return assembleQuestion({
      topicCode: 'QA-ARI-003', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 2. QA-ARI-004: Fractions and Decimals
  result['QA-ARI-004'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const variant = idx % 5;
    let qEn, qHi, correctEn, correctHi, distractorsEn, distractorsHi, expEn, expHi;

    if (variant === 0) {
      const n1 = 1 + (idx % 5);
      const d1 = 6;
      const n2 = 1 + ((idx + 2) % 4);
      const d2 = 8;
      const num = n1 * d2 + n2 * d1;
      const den = d1 * d2;
      const g = gcd(num, den);
      correctEn = `${num / g}/${den / g}`;
      correctHi = correctEn;
      distractorsEn = [`${(num + 2) / gcd(num + 2, den)}/${den / gcd(num + 2, den)}`, `${n1 + n2}/${d1 + d2}`, `${num / g}/${(den / g) + 1}`];
      distractorsHi = [...distractorsEn];
      qEn = `${f.en} simplify the fractional sum (${n1}/${d1}) + (${n2}/${d2}) to its lowest terms. ${t.en}`;
      qHi = `${f.hi} भिन्नात्मक योग (${n1}/${d1}) + (${n2}/${d2}) को न्यूनतम रूप में सरल कीजिए। ${t.hi}`;
      expEn = `Adding with common denominator ${den}: (${n1 * d2} + ${n2 * d1})/${den} = ${num}/${den} = ${correctEn}.`;
      expHi = `हर ${den} लेने पर: (${n1 * d2} + ${n2 * d1})/${den} = ${num}/${den} = ${correctEn}।`;
    } else if (variant === 1) {
      const a = Number(((idx + 3) * 0.25).toFixed(2));
      const b = Number(((idx % 7 + 2) * 0.4).toFixed(2));
      const val = Number((a * b).toFixed(3));
      const opts = buildNumericOptions(val, [0.15, -0.1, 0.25, 0.5]);
      correctEn = opts.correctEn; correctHi = opts.correctHi;
      distractorsEn = opts.distractorsEn; distractorsHi = opts.distractorsHi;
      qEn = `${f.en} compute the exact decimal product of ${a} and ${b}. ${t.en}`;
      qHi = `${f.hi} दशमलव संख्याओं ${a} और ${b} का सटीक गुणनफल ज्ञात कीजिए। ${t.hi}`;
      expEn = `Multiplying ${a} × ${b} directly yields ${val}.`;
      expHi = `${a} × ${b} का सीधा गुणा करने पर ${val} प्राप्त होता है।`;
    } else if (variant === 2) {
      const num = 11 + idx * 2;
      const g = gcd(num, 99);
      correctEn = `${num / g}/${99 / g}`;
      correctHi = correctEn;
      distractorsEn = [`${num}/100`, `${num / gcd(num, 90)}/${90 / gcd(num, 90)}`, `${(num + 1) / gcd(num + 1, 99)}/${99 / gcd(num + 1, 99)}`];
      distractorsHi = [...distractorsEn];
      const decStr = String(num).padStart(2, '0');
      qEn = `${f.en} express the recurring decimal 0.${decStr}${decStr}... (with ${decStr} repeating infinitely) as a simplified vulgar fraction. ${t.en}`;
      qHi = `${f.hi} आवर्त दशमलव 0.${decStr}${decStr}... (जहाँ ${decStr} की पुनरावृत्ति अनंत तक है) को सरल भिन्न में बदलें। ${t.hi}`;
      expEn = `A two-digit pure recurring decimal 0.${decStr}... equals ${num}/99, which simplifies by dividing by ${g} to ${correctEn}.`;
      expHi = `दो अंकों का शुद्ध आवर्त दशमलव 0.${decStr}... = ${num}/99, जिसे ${g} से भाग देकर सरल करने पर ${correctEn} मिलता है।`;
    } else if (variant === 3) {
      const whole = 18 + idx * 3;
      const num = 3;
      const den = 4 + (idx % 5);
      const ans = (whole * den) / num;
      const resVal = Number(ans.toFixed(2));
      const opts = buildNumericOptions(resVal, [den, -num, 6, 9]);
      correctEn = opts.correctEn; correctHi = opts.correctHi;
      distractorsEn = opts.distractorsEn; distractorsHi = opts.distractorsHi;
      qEn = `${f.en} if ${num}/${den} of a consignment weighs ${whole} kg, what is the total weight (in kg) of the full consignment? ${t.en}`;
      qHi = `${f.hi} यदि किसी खेप का ${num}/${den} भाग ${whole} किग्रा है, तो पूरी खेप का कुल भार (किग्रा में) क्या है? ${t.hi}`;
      expEn = `Full weight = ${whole} × (${den}/${num}) = ${resVal} kg.`;
      expHi = `कुल भार = ${whole} × (${den}/${num}) = ${resVal} किग्रा।`;
    } else {
      const d = Number((0.125 * (idx + 2)).toFixed(3));
      const n = idx + 2;
      const g = gcd(n, 8);
      correctEn = `${n / g}/${8 / g}`;
      correctHi = correctEn;
      distractorsEn = [`${n + 1}/8`, `${n}/16`, `${n + 2}/5`];
      distractorsHi = [...distractorsEn];
      qEn = `${f.en} convert the terminating decimal ${d} into its simplest fractional form p/q. ${t.en}`;
      qHi = `${f.hi} सांत दशमलव ${d} को उसके सरलतम भिन्न रूप p/q में व्यक्त करें। ${t.hi}`;
      expEn = `Since 0.125 = 1/8, ${d} = ${n}/8 = ${correctEn}.`;
      expHi = `चूँकि 0.125 = 1/8 है, इसलिए ${d} = ${n}/8 = ${correctEn}।`;
    }
    return assembleQuestion({
      topicCode: 'QA-ARI-004', index: i, questionEn: qEn, questionHi: qHi,
      correctEn, correctHi, distractorsEn, distractorsHi, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 3. QA-ARI-005: Percentage
  result['QA-ARI-005'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const actor = ACTORS[idx % ACTORS.length];
    const variant = idx % 5;
    let qEn, qHi, ans, deltas, expEn, expHi;

    if (variant === 0) {
      const base = 200 + idx * 20;
      const pct = 15 + (idx % 7) * 5;
      ans = (base * pct) / 100;
      deltas = [15, -10, 25, 30];
      qEn = `${f.en} ${actor[0]} allocates ${pct}% of a ₹${base} stipend toward reference books. How many rupees are spent on reference books? ${t.en}`;
      qHi = `${f.hi} ${actor[1]} ₹${base} की छात्रवृत्ति का ${pct}% संदर्भ पुस्तकों पर खर्च करता है। पुस्तकों पर कितने रुपये खर्च किए गए? ${t.hi}`;
      expEn = `${pct}% of ${base} = (${pct}/100) × ${base} = ₹${ans}.`;
      expHi = `${base} का ${pct}% = (${pct}/100) × ${base} = ₹${ans}।`;
    } else if (variant === 1) {
      const orig = 400 + idx * 10;
      const inc = 10 + (idx % 6) * 5;
      ans = Number((orig * (1 + inc / 100)).toFixed(2));
      deltas = [20, -15, 35, 50];
      qEn = `${f.en} the monthly output of a unit rises by ${inc}% from a baseline of ${orig} units. What is the new monthly output? ${t.en}`;
      qHi = `${f.hi} एक इकाई का मासिक उत्पादन ${orig} इकाइयों के आधार स्तर से ${inc}% बढ़ जाता है। नया मासिक उत्पादन कितना है? ${t.hi}`;
      expEn = `New output = ${orig} × (1 + ${inc}/100) = ${ans} units.`;
      expHi = `नया उत्पादन = ${orig} × (1 + ${inc}/100) = ${ans} इकाइयाँ।`;
    } else if (variant === 2) {
      const a = 10 + (idx % 5) * 10;
      const b = 20;
      ans = Number((a + b + (a * b) / 100).toFixed(2));
      deltas = [-2, 4, -4, 6];
      qEn = `${f.en} a commodity price is increased first by ${a}% and subsequently by ${b}%. What is the net percentage increase overall? ${t.en}`;
      qHi = `${f.hi} किसी वस्तु के मूल्य में पहले ${a}% और उसके बाद ${b}% की वृद्धि की जाती है। कुल शुद्ध प्रतिशत वृद्धि कितनी है? ${t.hi}`;
      expEn = `Net percentage change = a + b + (ab/100) = ${a} + ${b} + (${a * b}/100) = ${ans}%.`;
      expHi = `शुद्ध प्रतिशत परिवर्तन = a + b + (ab/100) = ${a} + ${b} + (${a * b}/100) = ${ans}%।`;
    } else if (variant === 3) {
      const score = 180 + idx * 6;
      const passDiff = 30;
      const pct = 35;
      const maxMarks = Math.round(((score + passDiff) * 100) / pct);
      ans = maxMarks;
      deltas = [50, -40, 100, -80];
      qEn = `${f.en} a candidate scores ${score} marks and fails by ${passDiff} marks in an exam where the passing threshold is ${pct}%. Find the maximum marks of the exam. ${t.en}`;
      qHi = `${f.hi} एक अभ्यर्थी ${score} अंक प्राप्त करता है और ${passDiff} अंकों से अनुत्तीर्ण हो जाता है, जबकि उत्तीर्णांक ${pct}% है। परीक्षा का पूर्णांक ज्ञात करें। ${t.hi}`;
      expEn = `Passing marks = ${score} + ${passDiff} = ${score + passDiff}, which is ${pct}% of maximum marks. Thus maximum marks = (${score + passDiff} × 100)/${pct} = ${ans}.`;
      expHi = `उत्तीर्णांक = ${score} + ${passDiff} = ${score + passDiff}, जो पूर्णांक का ${pct}% है। अतः पूर्णांक = (${score + passDiff} × 100)/${pct} = ${ans}।`;
    } else {
      const spendPct = 60 + (idx % 4) * 5;
      const savePct = 100 - spendPct;
      const savings = savePct * (120 + idx * 10);
      ans = (savings / savePct) * 100;
      deltas = [500, -400, 1000, 800];
      qEn = `${f.en} ${actor[0]} spends ${spendPct}% of monthly income and saves ₹${savings}. What is ${actor[0]}'s total monthly income (in ₹)? ${t.en}`;
      qHi = `${f.hi} ${actor[1]} अपनी मासिक आय का ${spendPct}% खर्च करता है और ₹${savings} बचाता है। ${actor[1]} की कुल मासिक आय (₹ में) क्या है? ${t.hi}`;
      expEn = `Savings represent 100% - ${spendPct}% = ${savePct}% of income. Total income = (${savings} ÷ ${savePct}) × 100 = ₹${ans}.`;
      expHi = `बचत आय का 100% - ${spendPct}% = ${savePct}% है। कुल आय = (${savings} ÷ ${savePct}) × 100 = ₹${ans}।`;
    }
    const opts = buildNumericOptions(ans, deltas);
    return assembleQuestion({
      topicCode: 'QA-ARI-005', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 4. QA-ARI-006: Ratio and Proportion
  result['QA-ARI-006'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const r1 = 2 + (idx % 5);
    const r2 = r1 + 1 + (idx % 4);
    const k = 15 + idx * 3;
    const total = (r1 + r2) * k;
    const ans = r2 * k;
    const opts = buildNumericOptions(ans, [r1 * k - ans, k, -k, 2 * k]);
    const qEn = `${f.en} a sum of ₹${total} is divided between two departments in the ratio ${r1}:${r2}. What is the larger share (in ₹)? ${t.en}`;
    const qHi = `${f.hi} ₹${total} की राशि को दो विभागों के बीच ${r1}:${r2} के अनुपात में बाँटा जाता है। बड़ा हिस्सा (₹ में) कितना है? ${t.hi}`;
    const expEn = `Total ratio parts = ${r1} + ${r2} = ${r1 + r2}. Value per part = ${total}/${r1 + r2} = ${k}. Larger share = ${r2} × ${k} = ₹${ans}.`;
    const expHi = `कुल अनुपात भाग = ${r1} + ${r2} = ${r1 + r2}। प्रति भाग मान = ${total}/${r1 + r2} = ${k}। बड़ा हिस्सा = ${r2} × ${k} = ₹${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-006', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 5. QA-ARI-007: Average
  result['QA-ARI-007'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const n = 5 + (idx % 8);
    const avg = 30 + idx * 2;
    const extra = 12 + (idx % 11);
    const ans = avg + extra;
    const newAvg = Number(((n * avg + ans) / (n + 1)).toFixed(2));
    const opts = buildNumericOptions(ans, [4, -4, 8, -6]);
    const qEn = `${f.en} the average weight of ${n} parcels is ${avg} kg. When one more parcel is added, the average weight becomes ${newAvg} kg. Find the weight (in kg) of the new parcel. ${t.en}`;
    const qHi = `${f.hi} ${n} पार्सलों का औसत भार ${avg} किग्रा है। जब एक और पार्सल जोड़ा जाता है, तो औसत भार ${newAvg} किग्रा हो जाता है। नए पार्सल का भार (किग्रा में) ज्ञात कीजिए। ${t.hi}`;
    const expEn = `Initial total = ${n} × ${avg} = ${n * avg} kg. New total = ${n + 1} × ${newAvg} = ${n * avg + ans} kg. Weight of new parcel = ${ans} kg.`;
    const expHi = `प्रारंभिक कुल भार = ${n} × ${avg} = ${n * avg} किग्रा। नया कुल भार = ${n + 1} × ${newAvg} = ${n * avg + ans} किग्रा। नए पार्सल का भार = ${ans} किग्रा।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-007', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 6. QA-ARI-008: Profit and Loss
  result['QA-ARI-008'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const item = ITEMS[idx % ITEMS.length];
    const cp = 400 + idx * 50;
    const profitPct = 10 + (idx % 8) * 5;
    const ans = (cp * (100 + profitPct)) / 100;
    const opts = buildNumericOptions(ans, [25, -30, 50, -45]);
    const qEn = `${f.en} a trader buys a batch of ${item[0]} for ₹${cp} and sells it at a profit of ${profitPct}%. What is the selling price (in ₹)? ${t.en}`;
    const qHi = `${f.hi} एक व्यापारी ${item[1]} का एक बैच ₹${cp} में खरीदता है और उसे ${profitPct}% के लाभ पर बेचता है। विक्रय मूल्य (₹ में) क्या है? ${t.hi}`;
    const expEn = `Selling Price = Cost Price × (1 + Profit%/100) = ${cp} × ${100 + profitPct}/100 = ₹${ans}.`;
    const expHi = `विक्रय मूल्य = क्रय मूल्य × (1 + लाभ%/100) = ${cp} × ${100 + profitPct}/100 = ₹${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-008', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 7. QA-ARI-009: Simple and Compound Interest
  result['QA-ARI-009'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const p = 2000 + idx * 200;
    const r = 5 + (idx % 6) * 2;
    const yrs = 2 + (idx % 4);
    const ans = (p * r * yrs) / 100;
    const opts = buildNumericOptions(ans, [60, -40, 120, -80]);
    const qEn = `${f.en} a principal of ₹${p} is invested at ${r}% per annum simple interest for ${yrs} years. Calculate the total simple interest earned (in ₹). ${t.en}`;
    const qHi = `${f.hi} ₹${p} का मूलधन ${r}% वार्षिक साधारण ब्याज की दर से ${yrs} वर्षों के लिए निवेश किया जाता है। अर्जित कुल साधारण ब्याज (₹ में) ज्ञात करें। ${t.hi}`;
    const expEn = `Simple Interest = (P × R × T)/100 = (${p} × ${r} × ${yrs})/100 = ₹${ans}.`;
    const expHi = `साधारण ब्याज = (मूलधन × दर × समय)/100 = (${p} × ${r} × ${yrs})/100 = ₹${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-009', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 8. QA-ARI-010: Time and Work
  result['QA-ARI-010'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const actor = ACTORS[idx % ACTORS.length];
    const m1 = 6 + (idx % 9);
    const d1 = 8 + (idx % 7) * 2;
    const m2 = 4 + (idx % 5);
    const totalWork = m1 * d1;
    const ans = Number((totalWork / m2).toFixed(2));
    const opts = buildNumericOptions(ans, [2, -2, 4, 6]);
    const qEn = `${f.en} ${m1} technicians led by ${actor[0]} can complete a wiring project in ${d1} days working at uniform efficiency. How many days will ${m2} technicians take to complete the same project? ${t.en}`;
    const qHi = `${f.hi} ${actor[1]} के नेतृत्व में ${m1} तकनीशियन समान दक्षता से कार्य करते हुए एक वायरिंग परियोजना को ${d1} दिनों में पूरा कर सकते हैं। उसी परियोजना को पूरा करने में ${m2} तकनीशियनों को कितने दिन लगेंगे? ${t.hi}`;
    const expEn = `By M₁D₁ = M₂D₂, required days D₂ = (${m1} × ${d1}) / ${m2} = ${ans} days.`;
    const expHi = `M₁D₁ = M₂D₂ सूत्र के अनुसार, अभीष्ट दिन D₂ = (${m1} × ${d1}) / ${m2} = ${ans} दिन।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-010', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 9. QA-ARI-011: Pipes and Cisterns
  result['QA-ARI-011'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const rateA = 10 + idx * 2;
    const rateB = 15 + idx * 3;
    const hrs = 3 + (idx % 5);
    const ans = (rateA + rateB) * hrs;
    const opts = buildNumericOptions(ans, [rateA, -rateB, 25, 40]);
    const qEn = `${f.en} inlet pipe P delivers ${rateA} litres per minute and inlet pipe Q delivers ${rateB} litres per minute into a reservoir. If both pipes run together for ${hrs} minutes to fill it completely, what is the capacity (in litres) of the reservoir? ${t.en}`;
    const qHi = `${f.hi} इनलेट पाइप P प्रति मिनट ${rateA} लीटर और इनलेट पाइप Q प्रति मिनट ${rateB} लीटर पानी एक जलाशय में भरता है। यदि दोनों पाइप एक साथ ${hrs} मिनट चलकर उसे पूरा भर देते हैं, तो जलाशय की धारिता (लीटर में) क्या है? ${t.hi}`;
    const expEn = `Combined inflow per minute = ${rateA} + ${rateB} = ${rateA + rateB} L/min. In ${hrs} minutes, total capacity = ${rateA + rateB} × ${hrs} = ${ans} litres.`;
    const expHi = `प्रति मिनट संयुक्त प्रवाह = ${rateA} + ${rateB} = ${rateA + rateB} लीटर/मिनट। ${hrs} मिनट में कुल धारिता = ${rateA + rateB} × ${hrs} = ${ans} लीटर।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-011', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 10. QA-ARI-012: Time, Speed and Distance
  result['QA-ARI-012'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const speed = 36 + (idx % 12) * 5;
    const timeHrs = 2 + (idx % 6);
    const ans = speed * timeHrs;
    const opts = buildNumericOptions(ans, [speed, -15, 25, 40]);
    const qEn = `${f.en} an express freight carrier travels at a constant speed of ${speed} km/h for ${timeHrs} hours without stopping. How much distance (in km) does it cover? ${t.en}`;
    const qHi = `${f.hi} एक एक्सप्रेस मालवाहक वाहन बिना रुके ${speed} किमी/घंटा की समान गति से ${timeHrs} घंटे तक चलता है। वह कितनी दूरी (किमी में) तय करता है? ${t.hi}`;
    const expEn = `Distance = Speed × Time = ${speed} × ${timeHrs} = ${ans} km.`;
    const expHi = `दूरी = चाल × समय = ${speed} × ${timeHrs} = ${ans} किमी।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-012', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 11. QA-ARI-013: Boats and Streams
  result['QA-ARI-013'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const u = 12 + idx;
    const v = 2 + (idx % 6);
    const hrs = 2 + (idx % 4);
    const downSpeed = u + v;
    const ans = downSpeed * hrs;
    const opts = buildNumericOptions(ans, [(u - v) * hrs - ans, u, v * 2, 10]);
    const qEn = `${f.en} a motorboat has a speed of ${u} km/h in still water and the river current flows at ${v} km/h. Find the downstream distance (in km) travelled in ${hrs} hours. ${t.en}`;
    const qHi = `${f.hi} शांत जल में एक मोटरबोट की चाल ${u} किमी/घंटा है और नदी की धारा की चाल ${v} किमी/घंटा है। ${hrs} घंटे में धारा के अनुकूल तय की गई दूरी (किमी में) ज्ञात कीजिए। ${t.hi}`;
    const expEn = `Downstream speed = ${u} + ${v} = ${downSpeed} km/h. Distance in ${hrs} hours = ${downSpeed} × ${hrs} = ${ans} km.`;
    const expHi = `धारा के अनुकूल चाल = ${u} + ${v} = ${downSpeed} किमी/घंटा। ${hrs} घंटे में दूरी = ${downSpeed} × ${hrs} = ${ans} किमी।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-013', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 12. QA-ARI-014: Mixture and Alligation
  result['QA-ARI-014'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const q1 = 10 + (idx % 6) * 2;
    const p1 = 40 + idx * 2;
    const q2 = 10 + ((idx + 2) % 6) * 2;
    const p2 = 60 + idx * 2;
    const ans = Number(((q1 * p1 + q2 * p2) / (q1 + q2)).toFixed(2));
    const opts = buildNumericOptions(ans, [3, -2.5, 5, -4]);
    const qEn = `${f.en} ${q1} kg of rice costing ₹${p1} per kg is mixed with ${q2} kg of rice costing ₹${p2} per kg. What is the average cost per kg (in ₹) of the resulting mixture? ${t.en}`;
    const qHi = `${f.hi} ₹${p1} प्रति किग्रा वाले ${q1} किग्रा चावल को ₹${p2} प्रति किग्रा वाले ${q2} किग्रा चावल के साथ मिलाया जाता है। परिणामी मिश्रण का प्रति किग्रा औसत मूल्य (₹ में) क्या है? ${t.hi}`;
    const expEn = `Mean price = (${q1}×${p1} + ${q2}×${p2}) / (${q1} + ${q2}) = ${q1 * p1 + q2 * p2} / ${q1 + q2} = ₹${ans}/kg.`;
    const expHi = `मिश्रण का औसत मूल्य = (${q1}×${p1} + ${q2}×${p2}) / (${q1} + ${q2}) = ${q1 * p1 + q2 * p2} / ${q1 + q2} = ₹${ans}/किग्रा।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-014', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 13. QA-ARI-015: Partnership
  result['QA-ARI-015'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const actorA = ACTORS[idx % ACTORS.length];
    const actorB = ACTORS[(idx + 5) % ACTORS.length];
    const c1 = 3 + (idx % 5);
    const c2 = c1 + 2;
    const unitProfit = 400 + idx * 30;
    const totalProfit = (c1 + c2) * unitProfit;
    const ans = c2 * unitProfit;
    const opts = buildNumericOptions(ans, [c1 * unitProfit - ans, unitProfit, -unitProfit, 250]);
    const qEn = `${f.en} ${actorA[0]} and ${actorB[0]} invest in a venture in the capital ratio ${c1}:${c2} for the same duration. Out of a total annual profit of ₹${totalProfit}, what is ${actorB[0]}'s profit share (in ₹)? ${t.en}`;
    const qHi = `${f.hi} ${actorA[1]} और ${actorB[1]} समान अवधि के लिए ${c1}:${c2} के पूंजी अनुपात में एक व्यवसाय में निवेश करते हैं। ₹${totalProfit} के कुल वार्षिक लाभ में ${actorB[1]} का लाभांश (₹ में) कितना है? ${t.hi}`;
    const expEn = `${actorB[0]}'s share = (${c2} / (${c1} + ${c2})) × ${totalProfit} = ${c2} × ${unitProfit} = ₹${ans}.`;
    const expHi = `${actorB[1]} का हिस्सा = (${c2} / (${c1} + ${c2})) × ${totalProfit} = ${c2} × ${unitProfit} = ₹${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-015', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 14. QA-ARI-016: Problems on Ages
  result['QA-ARI-016'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const actor = ACTORS[idx % ACTORS.length];
    const r1 = 2 + (idx % 4);
    const r2 = r1 + 3;
    const mult = 4 + Math.floor(idx / 5);
    const k = 3 + (idx % 6);
    const ageA = r1 * mult;
    const ageB = r2 * mult;
    const sumNow = ageA + ageB;
    const ans = ageB + k;
    const opts = buildNumericOptions(ans, [-k, ageA + k - ans, 4, -3]);
    const qEn = `${f.en} the present ages of ${actor[0]} and an elder mentor are in the ratio ${r1}:${r2}, and the sum of their present ages is ${sumNow} years. What will be the mentor's age (in years) after ${k} years? ${t.en}`;
    const qHi = `${f.hi} ${actor[1]} और एक वरिष्ठ मेंटर की वर्तमान आयु का अनुपात ${r1}:${r2} है, तथा उनकी वर्तमान आयु का योग ${sumNow} वर्ष है। ${k} वर्षों के बाद मेंटर की आयु (वर्षों में) क्या होगी? ${t.hi}`;
    const expEn = `Mentor's present age = (${r2}/${r1 + r2}) × ${sumNow} = ${ageB} years. After ${k} years, age = ${ageB} + ${k} = ${ans} years.`;
    const expHi = `मेंटर की वर्तमान आयु = (${r2}/${r1 + r2}) × ${sumNow} = ${ageB} वर्ष। ${k} वर्ष बाद आयु = ${ageB} + ${k} = ${ans} वर्ष।`;
    return assembleQuestion({
      topicCode: 'QA-ARI-016', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 15. QA-ALG-001: Algebraic Identities
  result['QA-ALG-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const variant = idx % 3;
    let qEn, qHi, ans, deltas, expEn, expHi;
    if (variant === 0) {
      const s = 5 + Math.floor(idx / 2);
      const p = 4 + idx;
      ans = s * s - 2 * p;
      deltas = [2 * p, -4, 6, 8];
      qEn = `${f.en} if x + y = ${s} and xy = ${p}, evaluate the algebraic expression x² + y². ${t.en}`;
      qHi = `${f.hi} यदि x + y = ${s} और xy = ${p} है, तो बीजीय व्यंजक x² + y² का मान ज्ञात कीजिए। ${t.hi}`;
      expEn = `Using x² + y² = (x + y)² - 2xy = ${s}² - 2(${p}) = ${s * s} - ${2 * p} = ${ans}.`;
      expHi = `x² + y² = (x + y)² - 2xy सूत्र से = ${s}² - 2(${p}) = ${s * s} - ${2 * p} = ${ans}।`;
    } else if (variant === 1) {
      const k = 3 + (idx % 12);
      ans = k * k - 2;
      deltas = [2, 4, -2, k];
      qEn = `${f.en} given that a + (1/a) = ${k} for a positive real number a, find the value of a² + (1/a²). ${t.en}`;
      qHi = `${f.hi} किसी धनात्मक वास्तविक संख्या a के लिए यदि a + (1/a) = ${k} है, तो a² + (1/a²) का मान ज्ञात कीजिए। ${t.hi}`;
      expEn = `Squaring both sides gives a² + (1/a²) = k² - 2 = ${k}² - 2 = ${ans}.`;
      expHi = `दोनों पक्षों का वर्ग करने पर a² + (1/a²) = k² - 2 = ${k}² - 2 = ${ans}।`;
    } else {
      const a = 20 + idx;
      const b = 10 + Math.floor(idx / 2);
      ans = a + b;
      deltas = [a - b, a * 2, b * 2, ans + 5];
      qEn = `${f.en} evaluate the quotient (${a}² - ${b}²) ÷ (${a} - ${b}) using standard algebraic identities. ${t.en}`;
      qHi = `${f.hi} मानक बीजीय सर्वसमिकाओं का उपयोग करके (${a}² - ${b}²) ÷ (${a} - ${b}) का मान निकालें। ${t.hi}`;
      expEn = `Since (a² - b²)/(a - b) = a + b, the value is ${a} + ${b} = ${ans}.`;
      expHi = `चूँकि (a² - b²)/(a - b) = a + b होता है, इसलिए मान ${a} + ${b} = ${ans} है।`;
    }
    const opts = buildNumericOptions(ans, deltas);
    return assembleQuestion({
      topicCode: 'QA-ALG-001', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 16. QA-ALG-002: Linear Equations
  result['QA-ALG-002'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const xVal = 3 + idx;
    const yVal = 2 + (idx % 9);
    const c1 = 2 + (idx % 4);
    const c2 = 1 + (idx % 3);
    const rhs1 = c1 * xVal + c2 * yVal;
    const rhs2 = xVal - yVal;
    const ans = xVal;
    const opts = buildNumericOptions(ans, [yVal - ans, 2, -2, 5]);
    const qEn = `${f.en} solve the linear system ${c1}x + ${c2}y = ${rhs1} and x - y = ${rhs2} to find the value of x. ${t.en}`;
    const qHi = `${f.hi} रैखिक समीकरण निकाय ${c1}x + ${c2}y = ${rhs1} और x - y = ${rhs2} को हल करके x का मान ज्ञात कीजिए। ${t.hi}`;
    const expEn = `From the second equation, y = x - ${rhs2}. Substituting into ${c1}x + ${c2}(x - ${rhs2}) = ${rhs1} gives (${c1 + c2})x = ${rhs1 + c2 * rhs2}, so x = ${ans}.`;
    const expHi = `दूसरे समीकरण से y = x - ${rhs2} रखने पर (${c1 + c2})x = ${rhs1 + c2 * rhs2}, अतः x = ${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ALG-002', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 17. QA-ALG-003: Quadratic Equations
  result['QA-ALG-003'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const r1 = 2 + (idx % 8);
    const r2 = r1 + 2 + Math.floor(idx / 10);
    const bCoeff = r1 + r2;
    const cCoeff = r1 * r2;
    const ans = idx % 2 === 0 ? cCoeff : bCoeff;
    const opts = buildNumericOptions(ans, [r2 - r1, 4, -3, 7]);
    const askProduct = idx % 2 === 0;
    const qEn = `${f.en} for the quadratic equation x² - ${bCoeff}x + ${cCoeff} = 0 with roots α and β, what is the ${askProduct ? 'product of the roots (αβ)' : 'sum of the roots (α + β)'}? ${t.en}`;
    const qHi = `${f.hi} द्विघात समीकरण x² - ${bCoeff}x + ${cCoeff} = 0 जिसके मूल α और β हैं, के लिए ${askProduct ? 'मूलों का गुणनफल (αβ)' : 'मूलों का योग (α + β)'} क्या है? ${t.hi}`;
    const expEn = askProduct
      ? `For ax² + bx + c = 0, product of roots αβ = c/a = ${cCoeff}/1 = ${ans}.`
      : `For ax² + bx + c = 0, sum of roots α + β = -b/a = ${bCoeff}/1 = ${ans}.`;
    const expHi = askProduct
      ? `ax² + bx + c = 0 के लिए मूलों का गुणनफल αβ = c/a = ${cCoeff}/1 = ${ans}।`
      : `ax² + bx + c = 0 के लिए मूलों का योग α + β = -b/a = ${bCoeff}/1 = ${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ALG-003', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 18. QA-ALG-004: Polynomials
  result['QA-ALG-004'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const a = 1 + (idx % 4);
    const c1 = 2 + (idx % 6);
    const c0 = 3 + idx;
    const ans = a * a * a + c1 * a + c0;
    const opts = buildNumericOptions(ans, [a, -c1, 5, -4]);
    const qEn = `${f.en} using the Remainder Theorem, find the remainder when the polynomial P(x) = x³ + ${c1}x + ${c0} is divided by (x - ${a}). ${t.en}`;
    const qHi = `${f.hi} शेषफल प्रमेय का उपयोग करते हुए, जब बहुपद P(x) = x³ + ${c1}x + ${c0} को (x - ${a}) से विभाजित किया जाता है, तो शेषफल ज्ञात करें। ${t.hi}`;
    const expEn = `By the Remainder Theorem, remainder = P(${a}) = ${a}³ + ${c1}(${a}) + ${c0} = ${a * a * a} + ${c1 * a} + ${c0} = ${ans}.`;
    const expHi = `शेषफल प्रमेय से, शेषफल = P(${a}) = ${a}³ + ${c1}(${a}) + ${c0} = ${ans}।`;
    return assembleQuestion({
      topicCode: 'QA-ALG-004', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 19. QA-GEO-001: Lines and Angles
  result['QA-GEO-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const angle = 25 + idx * 2;
    const isSupp = idx % 2 === 0;
    const total = isSupp ? 180 : 90;
    const baseAngle = isSupp ? angle : 15 + idx;
    const ans = total - baseAngle;
    const opts = buildNumericOptions(ans, [10, -10, 20, -15], '°', '°');
    const qEn = `${f.en} two angles are ${isSupp ? 'supplementary (forming a linear pair)' : 'complementary'}. If one of the angles measures ${baseAngle}°, what is the measure of the other angle? ${t.en}`;
    const qHi = `${f.hi} दो कोण ${isSupp ? 'संपूरक (रैखिक युग्म बनाने वाले)' : 'पूरक'} हैं। यदि एक कोण की माप ${baseAngle}° है, तो दूसरे कोण की माप क्या है? ${t.hi}`;
    const expEn = `${isSupp ? 'Supplementary angles sum to 180°' : 'Complementary angles sum to 90°'}, so the required angle is ${total}° - ${baseAngle}° = ${ans}°.`;
    const expHi = `${isSupp ? 'संपूरक कोणों का योग 180° होता है' : 'पूरक कोणों का योग 90° होता है'}, अतः अभीष्ट कोण = ${total}° - ${baseAngle}° = ${ans}°।`;
    return assembleQuestion({
      topicCode: 'QA-GEO-001', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 20. QA-GEO-002: Triangles
  result['QA-GEO-002'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const variant = idx % 2;
    let qEn, qHi, ans, expEn, expHi;
    if (variant === 0) {
      const a1 = 35 + idx;
      const a2 = 45 + (idx % 25);
      ans = a1 + a2;
      qEn = `${f.en} in triangle ABC, side BC is extended to point D. If the interior opposite angles ∠A = ${a1}° and ∠B = ${a2}°, find the exterior angle ∠ACD (in degrees). ${t.en}`;
      qHi = `${f.hi} त्रिभुज ABC में भुजा BC को बिंदु D तक बढ़ाया गया है। यदि अंतः अभिमुख कोण ∠A = ${a1}° और ∠B = ${a2}° हैं, तो बहिष्कोण ∠ACD का मान (डिग्री में) ज्ञात करें। ${t.hi}`;
      expEn = `By the Exterior Angle Theorem, ∠ACD = ∠A + ∠B = ${a1}° + ${a2}° = ${ans}°.`;
      expHi = `बहिष्कोण प्रमेय के अनुसार, ∠ACD = ∠A + ∠B = ${a1}° + ${a2}° = ${ans}°।`;
    } else {
      const base = 6 + idx;
      const height = 8 + (idx % 10) * 2;
      ans = (base * height) / 2;
      qEn = `${f.en} a triangular plot has a base length of ${base} m and a corresponding altitude of ${height} m. Calculate its area (in sq. m). ${t.en}`;
      qHi = `${f.hi} एक त्रिभुजाकार भूखंड का आधार ${base} मीटर और संगत ऊँचाई ${height} मीटर है। उसका क्षेत्रफल (वर्ग मीटर में) ज्ञात करें। ${t.hi}`;
      expEn = `Area of triangle = (1/2) × base × height = 0.5 × ${base} × ${height} = ${ans} sq. m.`;
      expHi = `त्रिभुज का क्षेत्रफल = (1/2) × आधार × ऊँचाई = 0.5 × ${base} × ${height} = ${ans} वर्ग मीटर।`;
    }
    const opts = buildNumericOptions(ans, [6, -4, 12, -8]);
    return assembleQuestion({
      topicCode: 'QA-GEO-002', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 21. QA-GEO-003: Circles
  result['QA-GEO-003'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const variant = idx % 2;
    let qEn, qHi, ans, expEn, expHi;
    if (variant === 0) {
      const inscribed = 22 + idx;
      ans = inscribed * 2;
      qEn = `${f.en} an arc of a circle subtends an inscribed angle of ${inscribed}° at a point on the remaining circumference. What angle (in degrees) does the same arc subtend at the centre of the circle? ${t.en}`;
      qHi = `${f.hi} किसी वृत्त का एक चाप शेष परिधि के एक बिंदु पर ${inscribed}° का कोण अंतरित करता है। वही चाप वृत्त के केंद्र पर कितने डिग्री का कोण अंतरित करेगा? ${t.hi}`;
      expEn = `The central angle is twice the inscribed angle subtended by the same arc: 2 × ${inscribed}° = ${ans}°.`;
      expHi = `केंद्र पर बना कोण परिधि पर बने कोण का दोगुना होता है: 2 × ${inscribed}° = ${ans}°।`;
    } else {
      const oppAngle = 65 + idx;
      ans = 180 - oppAngle;
      qEn = `${f.en} ABCD is a cyclic quadrilateral inscribed in a circle. If ∠A = ${oppAngle}°, find the measure of the opposite interior angle ∠C (in degrees). ${t.en}`;
      qHi = `${f.hi} ABCD एक वृत्त के अंतर्गत बना चक्रीय चतुर्भुज है। यदि ∠A = ${oppAngle}° है, तो सम्मुख अंतः कोण ∠C की माप (डिग्री में) ज्ञात कीजिए। ${t.hi}`;
      expEn = `Opposite angles of a cyclic quadrilateral are supplementary: ∠C = 180° - ${oppAngle}° = ${ans}°.`;
      expHi = `चक्रीय चतुर्भुज के सम्मुख कोण संपूरक होते हैं: ∠C = 180° - ${oppAngle}° = ${ans}°।`;
    }
    const opts = buildNumericOptions(ans, [8, -6, 14, -12]);
    return assembleQuestion({
      topicCode: 'QA-GEO-003', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 22. QA-GEO-004: Quadrilaterals
  result['QA-GEO-004'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const variant = idx % 2;
    let qEn, qHi, ans, expEn, expHi;
    if (variant === 0) {
      const d1 = 8 + idx;
      const d2 = 6 + (idx % 9) * 2;
      ans = (d1 * d2) / 2;
      qEn = `${f.en} a rhombus has diagonals of lengths ${d1} cm and ${d2} cm. Calculate the area of the rhombus (in sq. cm). ${t.en}`;
      qHi = `${f.hi} एक समचतुर्भुज के विकर्णों की लंबाई ${d1} सेमी और ${d2} सेमी है। समचतुर्भुज का क्षेत्रफल (वर्ग सेमी में) ज्ञात कीजिए। ${t.hi}`;
      expEn = `Area of a rhombus = (1/2) × d₁ × d₂ = 0.5 × ${d1} × ${d2} = ${ans} sq. cm.`;
      expHi = `समचतुर्भुज का क्षेत्रफल = (1/2) × d₁ × d₂ = 0.5 × ${d1} × ${d2} = ${ans} वर्ग सेमी।`;
    } else {
      const a1 = 65 + idx;
      const a2 = 85 + (idx % 30);
      const a3 = 95;
      ans = 360 - (a1 + a2 + a3);
      qEn = `${f.en} three interior angles of a convex quadrilateral measure ${a1}°, ${a2}°, and ${a3}°. Find the measure of the fourth interior angle (in degrees). ${t.en}`;
      qHi = `${f.hi} एक उत्तल चतुर्भुज के तीन अंतः कोणों की माप ${a1}°, ${a2}° और ${a3}° है। चौथे अंतः कोण की माप (डिग्री में) ज्ञात कीजिए। ${t.hi}`;
      expEn = `Interior angles of a quadrilateral sum to 360°. Fourth angle = 360° - (${a1}° + ${a2}° + ${a3}°) = ${ans}°.`;
      expHi = `चतुर्भुज के चारों अंतः कोणों का योग 360° होता है। चौथा कोण = 360° - (${a1}° + ${a2}° + ${a3}°) = ${ans}°।`;
    }
    const opts = buildNumericOptions(ans, [6, -5, 12, -10]);
    return assembleQuestion({
      topicCode: 'QA-GEO-004', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 23. QA-GEO-005: 2D Mensuration
  result['QA-GEO-005'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const len = 12 + idx;
    const wid = 8 + (idx % 10);
    const askArea = idx % 2 === 0;
    const ans = askArea ? len * wid : 2 * (len + wid);
    const opts = buildNumericOptions(ans, [8, -6, 14, 20]);
    const qEn = `${f.en} a rectangular courtyard has length ${len} m and breadth ${wid} m. Find its ${askArea ? 'area (in sq. m)' : 'perimeter (in m)'}. ${t.en}`;
    const qHi = `${f.hi} एक आयताकार आँगन की लंबाई ${len} मीटर और चौड़ाई ${wid} मीटर है। उसका ${askArea ? 'क्षेत्रफल (वर्ग मीटर में)' : 'परिमाप (मीटर में)'} ज्ञात कीजिए। ${t.hi}`;
    const expEn = askArea
      ? `Area of rectangle = length × breadth = ${len} × ${wid} = ${ans} sq. m.`
      : `Perimeter of rectangle = 2 × (length + breadth) = 2 × (${len} + ${wid}) = ${ans} m.`;
    const expHi = askArea
      ? `आयत का क्षेत्रफल = लंबाई × चौड़ाई = ${len} × ${wid} = ${ans} वर्ग मीटर।`
      : `आयत का परिमाप = 2 × (लंबाई + चौड़ाई) = 2 × (${len} + ${wid}) = ${ans} मीटर।`;
    return assembleQuestion({
      topicCode: 'QA-GEO-005', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 24. QA-GEO-006: 3D Mensuration
  result['QA-GEO-006'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const l = 5 + (idx % 8);
    const b = 4 + (idx % 6);
    const h = 3 + Math.floor(idx / 5);
    const askVol = idx % 2 === 0;
    const ans = askVol ? l * b * h : 2 * (l * b + b * h + h * l);
    const opts = buildNumericOptions(ans, [12, -10, 24, 30]);
    const qEn = `${f.en} a closed metallic cuboid has dimensions ${l} cm × ${b} cm × ${h} cm. Compute its ${askVol ? 'volume (in cubic cm)' : 'total surface area (in sq. cm)'}. ${t.en}`;
    const qHi = `${f.hi} एक बंद धातु के घनाभ की विमाएँ ${l} सेमी × ${b} सेमी × ${h} सेमी हैं। उसका ${askVol ? 'आयतन (घन सेमी में)' : 'संपूर्ण पृष्ठीय क्षेत्रफल (वर्ग सेमी में)'} ज्ञात कीजिए। ${t.hi}`;
    const expEn = askVol
      ? `Volume of cuboid = l × b × h = ${l} × ${b} × ${h} = ${ans} cm³.`
      : `Total surface area = 2(lb + bh + hl) = 2(${l * b} + ${b * h} + ${h * l}) = ${ans} cm².`;
    const expHi = askVol
      ? `घनाभ का आयतन = l × b × h = ${l} × ${b} × ${h} = ${ans} घन सेमी।`
      : `संपूर्ण पृष्ठीय क्षेत्रफल = 2(lb + bh + hl) = 2(${l * b} + ${b * h} + ${h * l}) = ${ans} वर्ग सेमी।`;
    return assembleQuestion({
      topicCode: 'QA-GEO-006', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 25. QA-TRI-001: Trigonometric Ratios
  const PYTH_TRIPLES = [
    [3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 40, 41],
    [6, 8, 10], [10, 24, 26], [12, 16, 20], [15, 20, 25], [16, 30, 34],
  ];
  result['QA-TRI-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const scale = 1 + Math.floor(idx / 10);
    const [p0, b0, h0] = PYTH_TRIPLES[idx % PYTH_TRIPLES.length];
    const p = p0 * scale, b = b0 * scale, h = h0 * scale;
    const mode = idx % 3;
    const g1 = gcd(p, h), g2 = gcd(b, h), g3 = gcd(p, b);
    const correctEn = mode === 0 ? `${p / g1}/${h / g1}` : mode === 1 ? `${b / g2}/${h / g2}` : `${p / g3}/${b / g3}`;
    const distractorsEn = [`${h / g1}/${p / g1}`, `${(p + 1)}/${h}`, `${b / g3}/${(p / g3) + 1}`];
    const ratioName = mode === 0 ? 'sin θ' : mode === 1 ? 'cos θ' : 'tan θ';
    const qEn = `${f.en} in a right-angled triangle, the side opposite to acute angle θ is ${p} cm, the adjacent base is ${b} cm, and the hypotenuse is ${h} cm. Find the exact simplified value of ${ratioName}. ${t.en}`;
    const qHi = `${f.hi} एक समकोण त्रिभुज में न्यून कोण θ के सम्मुख लंब ${p} सेमी, संलग्न आधार ${b} सेमी और कर्ण ${h} सेमी है। ${ratioName} का सरलतम मान ज्ञात कीजिए। ${t.hi}`;
    const expEn = `In a right triangle, ${ratioName} = ${mode === 0 ? `Opposite/Hypotenuse = ${p}/${h}` : mode === 1 ? `Adjacent/Hypotenuse = ${b}/${h}` : `Opposite/Adjacent = ${p}/${b}`} = ${correctEn}.`;
    const expHi = `समकोण त्रिभुज में ${ratioName} = ${correctEn}।`;
    return assembleQuestion({
      topicCode: 'QA-TRI-001', index: i, questionEn: qEn, questionHi: qHi,
      correctEn, correctHi: correctEn, distractorsEn, distractorsHi: distractorsEn,
      explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 26. QA-TRI-002: Trigonometric Identities
  result['QA-TRI-002'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const k = 3 + idx * 2;
    const m = 2 + (idx % 9);
    const variant = idx % 3;
    const identEn = variant === 0 ? `${k} sin²θ + ${k} cos²θ + ${m}` : variant === 1 ? `${k} sec²θ - ${k} tan²θ + ${m}` : `${k} cosec²θ - ${k} cot²θ + ${m}`;
    const ans = k + m;
    const opts = buildNumericOptions(ans, [k - m, k * m - ans, 3, -2]);
    const qEn = `${f.en} simplify and find the numerical value of the trigonometric expression ${identEn} for any acute angle θ. ${t.en}`;
    const qHi = `${f.hi} किसी भी न्यून कोण θ के लिए त्रिकोणमितीय व्यंजक ${identEn} को सरल करके उसका संख्यात्मक मान ज्ञात कीजिए। ${t.hi}`;
    const expEn = `Using the fundamental Pythagorean trigonometric identity (which equals 1), the expression simplifies to ${k}(1) + ${m} = ${ans}.`;
    const expHi = `मूलभूत पाइथागोरस त्रिकोणमितीय सर्वसमिका (जिसका मान 1 होता है) का उपयोग करने पर व्यंजक का मान ${k}(1) + ${m} = ${ans} होता है।`;
    return assembleQuestion({
      topicCode: 'QA-TRI-002', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 27. QA-TRI-003: Heights and Distances
  result['QA-TRI-003'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const dist = 15 + idx * 3;
    const ans = dist;
    const opts = buildNumericOptions(ans, [10, -5, 15, 25]);
    const qEn = `${f.en} from a point on level ground ${dist} m away from the foot of a vertical observation tower, the angle of elevation of the top of the tower is 45°. Find the height (in m) of the tower. ${t.en}`;
    const qHi = `${f.hi} एक ऊर्ध्वाधर प्रेक्षण टावर के पाद से समतल भूमि पर ${dist} मीटर दूर स्थित एक बिंदु से टावर के शिखर का उन्नयन कोण 45° है। टावर की ऊँचाई (मीटर में) ज्ञात कीजिए। ${t.hi}`;
    const expEn = `Since tan 45° = 1 = Height / Distance, Height = ${dist} × 1 = ${ans} m.`;
    const expHi = `चूँकि tan 45° = 1 = ऊँचाई / आधार दूरी, अतः टावर की ऊँचाई = ${dist} × 1 = ${ans} मीटर।`;
    return assembleQuestion({
      topicCode: 'QA-TRI-003', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  // 28. QA-DI-001: Tables, Bar Graphs, Line Charts & Pie Charts
  result['QA-DI-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx % QUESTION_TAILS.length];
    const q1 = 120 + idx * 5;
    const q2 = 150 + idx * 4;
    const q3 = 180 + idx * 6;
    const q4 = 150 + idx * 5;
    const sum = q1 + q2 + q3 + q4;
    const askAvg = idx % 2 === 0;
    const ans = askAvg ? sum / 4 : sum;
    const opts = buildNumericOptions(ans, [15, -10, 25, -20]);
    const qEn = `${f.en} a quarterly production table records outputs of Q1 = ${q1}, Q2 = ${q2}, Q3 = ${q3}, and Q4 = ${q4} tonnes. Calculate the ${askAvg ? 'average quarterly output' : 'total annual output'} (in tonnes). ${t.en}`;
    const qHi = `${f.hi} एक तिमाही उत्पादन तालिका में Q1 = ${q1}, Q2 = ${q2}, Q3 = ${q3} और Q4 = ${q4} टन उत्पादन दर्ज है। ${askAvg ? 'औसत तिमाही उत्पादन' : 'कुल वार्षिक उत्पादन'} (टन में) ज्ञात कीजिए। ${t.hi}`;
    const expEn = askAvg
      ? `Total = ${q1} + ${q2} + ${q3} + ${q4} = ${sum} tonnes. Average = ${sum} / 4 = ${ans} tonnes.`
      : `Total annual output = ${q1} + ${q2} + ${q3} + ${q4} = ${ans} tonnes.`;
    const expHi = askAvg
      ? `कुल = ${sum} टन। औसत तिमाही उत्पादन = ${sum} / 4 = ${ans} टन।`
      : `कुल वार्षिक उत्पादन = ${q1} + ${q2} + ${q3} + ${q4} = ${ans} टन।`;
    return assembleQuestion({
      topicCode: 'QA-DI-001', index: i, questionEn: qEn, questionHi: qHi,
      ...opts, explanationEn: expEn, explanationHi: expHi,
    });
  });

  return result;
}
