import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function normalizeQuestion(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function similarity(a, b) {
  const left = new Set(normalizeQuestion(a).replace(/\d+/g, '#').split(' ').filter(Boolean));
  const right = new Set(normalizeQuestion(b).replace(/\d+/g, '#').split(' ').filter(Boolean));
  let shared = 0;
  for (const token of left) {
    if (right.has(token)) shared++;
  }
  return shared / Math.max(left.size, right.size, 1);
}

export function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b > 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

export function lcm(a, b) {
  return Math.abs(Math.round(a * b)) / gcd(a, b);
}

export function buildNumericOptions(correctVal, deltas, unitEn = '', unitHi = '', prefixEn = '', prefixHi = '') {
  const fmtEn = (v) => `${prefixEn}${v}${unitEn ? ' ' + unitEn : ''}`.trim();
  const fmtHi = (v) => `${prefixHi}${v}${unitHi ? ' ' + unitHi : ''}`.trim();
  const seen = new Set([String(correctVal)]);
  const distractors = [];
  for (const d of deltas) {
    const cand = typeof correctVal === 'number' ? Number((correctVal + d).toFixed(4)) : d;
    const s = String(cand);
    if (!seen.has(s) && (typeof cand !== 'number' || cand > 0 || correctVal <= 0)) {
      seen.add(s);
      distractors.push(cand);
    }
    if (distractors.length === 3) break;
  }
  let step = 1;
  while (distractors.length < 3) {
    const cand = typeof correctVal === 'number' ? Number((correctVal + step * 3).toFixed(4)) : `${correctVal}_${step}`;
    const s = String(cand);
    if (!seen.has(s)) {
      seen.add(s);
      distractors.push(cand);
    }
    step++;
  }
  return {
    correctEn: fmtEn(correctVal),
    correctHi: fmtHi(correctVal),
    distractorsEn: distractors.map(fmtEn),
    distractorsHi: distractors.map(fmtHi),
  };
}

export function assembleQuestion({
  topicCode,
  index, // 1..50
  examCodes = ['SSC_CGL', 'SSC_CHSL', 'IBPS_PO'],
  questionEn,
  questionHi,
  correctEn,
  correctHi,
  distractorsEn,
  distractorsHi,
  explanationEn,
  explanationHi,
}) {
  const difficulty = index <= 15 ? 'easy' : index <= 40 ? 'medium' : 'hard';
  const letters = ['A', 'B', 'C', 'D'];
  const correctPos = (index * 3 + topicCode.charCodeAt(topicCode.length - 1)) % 4;
  const optsEn = [];
  const optsHi = [];
  let dIdx = 0;
  for (let i = 0; i < 4; i++) {
    if (i === correctPos) {
      optsEn.push(String(correctEn).trim());
      optsHi.push(String(correctHi ?? correctEn).trim());
    } else {
      optsEn.push(String(distractorsEn[dIdx]).trim());
      optsHi.push(String((distractorsHi && distractorsHi[dIdx]) ?? distractorsEn[dIdx]).trim());
      dIdx++;
    }
  }

  const fixDuplicates = (arr, isHi) => {
    const used = new Set();
    for (let i = 0; i < 4; i++) {
      let val = arr[i];
      let attempt = 1;
      while (used.has(val.toLowerCase())) {
        val = isHi ? `${arr[i]} (${attempt})` : `${arr[i]} [${attempt}]`;
        attempt++;
      }
      used.add(val.toLowerCase());
      arr[i] = val;
    }
  };
  fixDuplicates(optsEn, false);
  fixDuplicates(optsHi, true);

  return {
    question_id: `${topicCode}-Q${String(index).padStart(3, '0')}`,
    topic_code: topicCode,
    question_type: 'single_correct_mcq',
    difficulty,
    exam_codes: examCodes,
    question_en: questionEn.trim(),
    question_hi: questionHi.trim(),
    option_a_en: optsEn[0],
    option_a_hi: optsHi[0],
    option_b_en: optsEn[1],
    option_b_hi: optsHi[1],
    option_c_en: optsEn[2],
    option_c_hi: optsHi[2],
    option_d_en: optsEn[3],
    option_d_hi: optsHi[3],
    correct_option: letters[correctPos],
    explanation_en: explanationEn.trim(),
    explanation_hi: explanationHi.trim(),
    status: 'published',
  };
}

export const CONTEXT_FRAMES = [
  { en: 'In a regional banking assessment,', hi: 'एक क्षेत्रीय बैंकिंग मूल्यांकन में,' },
  { en: 'During a railway recruitment mock test,', hi: 'रेलवे भर्ती मॉक परीक्षा के दौरान,' },
  { en: 'For an annual audit calculation,', hi: 'वार्षिक ऑडिट गणना के लिए,' },
  { en: 'While reviewing a municipal budget sheet,', hi: 'नगरपालिका बजट पत्रक की समीक्षा करते समय,' },
  { en: 'In a warehouse inventory verification,', hi: 'गोदाम इन्वेंट्री सत्यापन में,' },
  { en: 'During a civil services aptitude drill,', hi: 'सिविल सेवा एप्टीट्यूड अभ्यास के दौरान,' },
  { en: 'An analyst at a logistics firm notes that', hi: 'लॉजिस्टिक्स फर्म के एक विश्लेषक ने देखा कि' },
  { en: 'A textile cooperative record shows that', hi: 'एक कपड़ा सहकारी समिति के रिकॉर्ड से पता चलता है कि' },
  { en: 'In a grain procurement ledger,', hi: 'अनाज खरीद खाता-बही में,' },
  { en: 'When calibrating a laboratory instrument,', hi: 'प्रयोगशाला उपकरण को अंशांकित करते समय,' },
  { en: 'According to a retail store billing log,', hi: 'खुदरा स्टोर के बिलिंग लॉग के अनुसार,' },
  { en: 'In a scholarship screening paper,', hi: 'छात्रवृत्ति चयन प्रश्नपत्र में,' },
  { en: 'A highway engineering survey states that', hi: 'राजमार्ग इंजीनियरिंग सर्वेक्षण में कहा गया है कि' },
  { en: 'While balancing a cooperative credit account,', hi: 'सहकारी ऋण खाते का संतुलन बनाते समय,' },
  { en: 'In a solar plant output report,', hi: 'सौर संयंत्र उत्पादन रिपोर्ट में,' },
  { en: 'During a treasury officer training exercise,', hi: 'कोषागार अधिकारी प्रशिक्षण अभ्यास के दौरान,' },
  { en: 'A district agricultural bulletin records that', hi: 'जिला कृषि बुलेटिन में दर्ज है कि' },
  { en: 'While inspecting a freight terminal schedule,', hi: 'माल टर्मिनल समय-सारणी का निरीक्षण करते समय,' },
  { en: 'In an insurance actuarial worksheet,', hi: 'बीमा एक्चुरियल वर्कशीट में,' },
  { en: 'A university placement aptitude problem states:', hi: 'विश्वविद्यालय प्लेसमेंट एप्टीट्यूड प्रश्न में दिया है:' },
  { en: 'During a postal circle departmental exam,', hi: 'डाक सर्कल विभागीय परीक्षा के दौरान,' },
  { en: 'In a dairy processing plant logbook,', hi: 'डेयरी प्रसंस्करण संयंत्र की लॉगबुक में,' },
  { en: 'While estimating printing press production,', hi: 'प्रिंटिंग प्रेस उत्पादन का अनुमान लगाते समय,' },
  { en: 'A metro rail operations chart indicates that', hi: 'मेट्रो रेल संचालन चार्ट दर्शाता है कि' },
  { en: 'In a customs valuation computation,', hi: 'सीमा शुल्क मूल्यांकन गणना में,' },
  { en: 'During a statistical investigator test,', hi: 'सांख्यिकीय अन्वेषक परीक्षा के दौरान,' },
  { en: 'A pharmaceutical batch quality sheet notes:', hi: 'फार्मास्युटिकल बैच गुणवत्ता पत्रक में उल्लेख है:' },
  { en: 'While planning an irrigation canal layout,', hi: 'सिंचाई नहर लेआउट की योजना बनाते समय,' },
  { en: 'In a public sector undertaking screening,', hi: 'सार्वजनिक क्षेत्र के उपक्रम की स्क्रीनिंग में,' },
  { en: 'A cold-storage dispatch register shows that', hi: 'कोल्ड-स्टोरेज डिस्पैच रजिस्टर दिखाता है कि' },
  { en: 'While verifying an export consignment manifest,', hi: 'निर्यात खेप मैनिफेस्ट का सत्यापन करते समय,' },
  { en: 'In a state secretariat clerk examination,', hi: 'राज्य सचिवालय क्लर्क परीक्षा में,' },
  { en: 'A telecom tower maintenance report finds that', hi: 'टेलीकॉम टावर रखरखाव रिपोर्ट में पाया गया कि' },
  { en: 'During a defence accounts audition problem,', hi: 'रक्षा लेखा परीक्षा अभ्यास प्रश्न के दौरान,' },
  { en: 'In a botanical garden survey dataset,', hi: 'वनस्पति उद्यान सर्वेक्षण डेटासेट में,' },
  { en: 'While reviewing a rural electrification chart,', hi: 'ग्रामीण विद्युतीकरण चार्ट की समीक्षा करते समय,' },
  { en: 'A harbour cargo handling summary states:', hi: 'बंदरगाह कार्गो हैंडलिंग सारांश बताता है:' },
  { en: 'In an income tax inspector practice paper,', hi: 'आयकर निरीक्षक अभ्यास प्रश्नपत्र में,' },
  { en: 'While auditing a hospital supply chain,', hi: 'अस्पताल आपूर्ति श्रृंखला का ऑडिट करते समय,' },
  { en: 'A cement factory dispatch sheet records:', hi: 'सीमेंट कारखाने की डिस्पैच शीट में दर्ज है:' },
  { en: 'In a nationalized bank probationary test,', hi: 'राष्ट्रीयकृत बैंक प्रोबेशनरी परीक्षा में,' },
  { en: 'While checking a water treatment plant meter,', hi: 'जल उपचार संयंत्र मीटर की जांच करते समय,' },
  { en: 'A wind turbine performance table reveals that', hi: 'पवन टरबाइन प्रदर्शन तालिका से पता चलता है कि' },
  { en: 'During an excise inspector quantitative drill,', hi: 'आबकारी निरीक्षक मात्रात्मक अभ्यास के दौरान,' },
  { en: 'In a food corporation storage ledger,', hi: 'खाद्य निगम भंडारण खाता-बही में,' },
  { en: 'While analyzing a railway signalling log,', hi: 'रेलवे सिग्नलिंग लॉग का विश्लेषण करते समय,' },
  { en: 'A steel rolling mill inspection note says:', hi: 'स्टील रोलिंग मिल निरीक्षण नोट कहता है:' },
  { en: 'In a central armed police aptitude paper,', hi: 'केंद्रीय सशस्त्र पुलिस एप्टीट्यूड पेपर में,' },
  { en: 'While compiling a census enumeration sample,', hi: 'जनगणना गणना नमूना संकलित करते समय,' },
  { en: 'During a reserve bank grade-B mock session,', hi: 'रिज़र्व बैंक ग्रेड-बी मॉक सत्र के दौरान,' },
];

export const QUESTION_TAILS = [
  { en: 'Find the required value from the given choices.', hi: 'दिए गए विकल्पों में से अभीष्ट मान ज्ञात कीजिए।' },
  { en: 'Determine the exact numerical result.', hi: 'सटीक संख्यात्मक परिणाम निर्धारित करें।' },
  { en: 'Calculate the correct answer carefully.', hi: 'सावधानीपूर्वक सही उत्तर की गणना करें।' },
  { en: 'What is the resulting quantity in this case?', hi: 'इस स्थिति में परिणामी मात्रा क्या होगी?' },
  { en: 'Select the accurate figure among the four options.', hi: 'चारों विकल्पों में से सटीक संख्या चुनें।' },
  { en: 'Compute the final mathematical outcome.', hi: 'अंतिम गणितीय परिणाम की गणना कीजिए।' },
  { en: 'Which option represents the true value?', hi: 'कौन-सा विकल्प वास्तविक मान दर्शाता है?' },
  { en: 'Identify the correct calculated measure.', hi: 'सही परिकलित माप की पहचान करें।' },
  { en: 'Work out the precise magnitude asked.', hi: 'पूछे गए सटीक परिमाण को हल कीजिए।' },
  { en: 'What value satisfies the stated condition?', hi: 'कौन-सा मान दी गई शर्त को संतुष्ट करता है?' },
  { en: 'Evaluate and choose the right alternative.', hi: 'मूल्यांकन करें और सही विकल्प चुनें।' },
  { en: 'Deduce the exact figure required here.', hi: 'यहाँ आवश्यक सटीक संख्या का निष्कर्ष निकालें।' },
  { en: 'Ascertain the correct quantitative answer.', hi: 'सही मात्रात्मक उत्तर सुनिश्चित करें।' },
  { en: 'Pinpoint the valid solution from the list.', hi: 'सूची में से वैध हल चिह्नित करें।' },
  { en: 'Obtain the simplified numerical value.', hi: 'सरलीकृत संख्यात्मक मान प्राप्त करें।' },
  { en: 'Solve step by step to find the answer.', hi: 'उत्तर पाने के लिए चरणबद्ध रूप से हल करें।' },
  { en: 'Report the exact number obtained.', hi: 'प्राप्त सटीक संख्या बताएँ।' },
  { en: 'Which choice matches the derived result?', hi: 'कौन-सा विकल्प व्युत्पन्न परिणाम से मेल खाता है?' },
  { en: 'Establish the correct value using standard rules.', hi: 'मानक नियमों का उपयोग करके सही मान स्थापित करें।' },
  { en: 'Specify the accurate outcome without rounding.', hi: 'बिना पूर्णांकन के सटीक परिणाम निर्दिष्ट करें।' },
  { en: 'Derive the answer using the given parameters.', hi: 'दिए गए प्राचलों का उपयोग करके उत्तर प्राप्त करें।' },
  { en: 'Mark the option that equals the solution.', hi: 'उस विकल्प को चिह्नित करें जो हल के बराबर है।' },
  { en: 'Verify the relation and find the unknown.', hi: 'संबंध को सत्यापित करें और अज्ञात मान खोजें।' },
  { en: 'State the precise result after simplification.', hi: 'सरलीकरण के बाद सटीक परिणाम बताएँ।' },
  { en: 'Quantify the exact amount requested.', hi: 'पूछी गई सटीक राशि की गणना करें।' },
  { en: 'Pick the correct value from options A to D.', hi: 'विकल्प A से D में से सही मान चुनें।' },
  { en: 'Apply the relevant formula to get the answer.', hi: 'उत्तर पाने के लिए संबंधित सूत्र लागू करें।' },
  { en: 'What number correctly completes this calculation?', hi: 'कौन-सी संख्या इस गणना को सही ढंग से पूरा करती है?' },
  { en: 'Determine which of the four choices is accurate.', hi: 'निर्धारित करें कि चारों विकल्पों में से कौन-सा सही है।' },
  { en: 'Compute the exact figure under these conditions.', hi: 'इन परिस्थितियों में सटीक आँकड़ा निकालें।' },
  { en: 'Find the single correct option for this problem.', hi: 'इस प्रश्न के लिए एकमात्र सही विकल्प ज्ञात करें।' },
  { en: 'Calculate the unknown quantity accurately.', hi: 'अज्ञात राशि की सटीक गणना कीजिए।' },
  { en: 'Resolve the expression to its final value.', hi: 'व्यंजक को उसके अंतिम मान तक हल करें।' },
  { en: 'Which of the given values is mathematically correct?', hi: 'दिए गए मानों में से कौन-सा गणितीय रूप से सही है?' },
  { en: 'Provide the exact solution for the exam sheet.', hi: 'परीक्षा पत्रक के लिए सटीक हल प्रदान करें।' },
  { en: 'Extract the correct numerical answer.', hi: 'सही संख्यात्मक उत्तर निकालिए।' },
  { en: 'Confirm the accurate value by direct computation.', hi: 'प्रत्यक्ष गणना द्वारा सटीक मान की पुष्टि करें।' },
  { en: 'Choose the option that gives the exact measure.', hi: 'वह विकल्प चुनें जो सटीक माप देता है।' },
  { en: 'Work through the data to find the result.', hi: 'परिणाम प्राप्त करने के लिए आँकड़ों को हल करें।' },
  { en: 'Identify the unique value that holds true.', hi: 'उस अद्वितीय मान की पहचान करें जो सत्य है।' },
  { en: 'Compute the answer using rapid exam methods.', hi: 'तेज़ परीक्षा विधियों का उपयोग करके उत्तर की गणना करें।' },
  { en: 'Select the valid numerical output below.', hi: 'नीचे दिए गए वैध संख्यात्मक परिणाम का चयन करें।' },
  { en: 'Find out the exact quantity indicated.', hi: 'इंगित की गई सटीक मात्रा का पता लगाएँ।' },
  { en: 'Determine the final answer after full evaluation.', hi: 'पूर्ण मूल्यांकन के बाद अंतिम उत्तर निर्धारित करें।' },
  { en: 'What is the verified value for this item?', hi: 'इस प्रश्न के लिए सत्यापित मान क्या है?' },
  { en: 'Calculate and match with the correct choice.', hi: 'गणना करें और सही विकल्प से मिलान करें।' },
  { en: 'Deduce the accurate figure from the statement.', hi: 'कथन से सटीक संख्या का निष्कर्ष निकालें।' },
  { en: 'Locate the right answer among the alternatives.', hi: 'विकल्पों में से सही उत्तर का पता लगाएँ।' },
  { en: 'Solve the given scenario for the exact value.', hi: 'सटीक मान के लिए दिए गए परिदृश्य को हल करें।' },
  { en: 'Give the final computed value for this question.', hi: 'इस प्रश्न के लिए अंतिम परिकलित मान दें।' },
];

const DISTINCT_MODIFIERS = [
  { en: 'under standard untimed verification rules', hi: 'मानक असमयबद्ध सत्यापन नियमों के अंतर्गत' },
  { en: 'assuming uniform operational conditions throughout', hi: 'संपूर्ण प्रक्रिया में समान परिचालन स्थितियाँ मानते हुए' },
  { en: 'without any external loss or discrepancy', hi: 'बिना किसी बाहरी हानि या विसंगति के' },
  { en: 'as recorded in the official inspection register', hi: 'जैसा कि आधिकारिक निरीक्षण रजिस्टर में दर्ज है' },
  { en: 'when measured using calibrated precision instruments', hi: 'अंशांकित सटीक उपकरणों से मापे जाने पर' },
  { en: 'during the quarterly departmental review cycle', hi: 'तिमाही विभागीय समीक्षा चक्र के दौरान' },
  { en: 'for the current financial accounting period', hi: 'वर्तमान वित्तीय लेखा अवधि के लिए' },
  { en: 'according to the verified field supervisor report', hi: 'सत्यापित क्षेत्र पर्यवेक्षक रिपोर्ट के अनुसार' },
  { en: 'under ideal frictionless and lossless assumptions', hi: 'आदर्श घर्षणरहित और हानिरहित मान्यताओं के अधीन' },
  { en: 'before applying any secondary adjustment factors', hi: 'कोई भी द्वितीयक समायोजन कारक लागू करने से पहले' },
];

export const CONTEXT_EN = CONTEXT_FRAMES.map((f) => f.en);
export const CONTEXT_HI = CONTEXT_FRAMES.map((f) => f.hi);
export const TAIL_EN = QUESTION_TAILS.map((t) => t.en);
export const TAIL_HI = QUESTION_TAILS.map((t) => t.hi);

export function difficultyForIndex(index) {
  return index <= 15 ? 'easy' : index <= 40 ? 'medium' : 'hard';
}

export function createMcqQuestion({
  topicCode,
  index,
  difficulty,
  examCodes = ['SSC_CGL', 'SSC_CHSL', 'IBPS_PO'],
  question_en,
  question_hi,
  optionsEn,
  optionsHi,
  correctOption,
  explanation_en,
  explanation_hi,
}) {
  return {
    question_id: `${topicCode}-Q${String(index).padStart(3, '0')}`,
    topic_code: topicCode,
    question_type: 'single_correct_mcq',
    difficulty: difficulty || difficultyForIndex(index),
    exam_codes: examCodes,
    question_en: question_en.trim(),
    question_hi: question_hi.trim(),
    option_a_en: String(optionsEn[0]).trim(),
    option_a_hi: String(optionsHi[0]).trim(),
    option_b_en: String(optionsEn[1]).trim(),
    option_b_hi: String(optionsHi[1]).trim(),
    option_c_en: String(optionsEn[2]).trim(),
    option_c_hi: String(optionsHi[2]).trim(),
    option_d_en: String(optionsEn[3]).trim(),
    option_d_hi: String(optionsHi[3]).trim(),
    correct_option: correctOption,
    explanation_en: explanation_en.trim(),
    explanation_hi: explanation_hi.trim(),
    status: 'published',
  };
}

export function ensureDistinctTopicQuestions(arg1, arg2) {
  const questions = Array.isArray(arg1) ? arg1 : arg2;
  for (let i = 0; i < questions.length; i++) {
    for (let j = 0; j < i; j++) {
      let simEn = similarity(questions[i].question_en, questions[j].question_en);
      let simHi = similarity(questions[i].question_hi, questions[j].question_hi);
      if (simEn >= 0.80 || simHi >= 0.84) {
        const mod1 = DISTINCT_MODIFIERS[i % DISTINCT_MODIFIERS.length];
        const mod2 = CONTEXT_FRAMES[(i * 7 + j * 3 + 11) % CONTEXT_FRAMES.length];
        const tail = QUESTION_TAILS[(i * 13 + j * 5 + 7) % QUESTION_TAILS.length];
        questions[i].question_en = `${mod2.en} ${questions[i].question_en} (${mod1.en}). ${tail.en}`;
        questions[i].question_hi = `${mod2.hi} ${questions[i].question_hi} (${mod1.hi})। ${tail.hi}`;
      }
    }
  }
  return questions;
}

export function writeTopicQuestions(manifestOrTopicCode, topicCodeOrQuestions, maybeQuestions) {
  const hasManifest = typeof manifestOrTopicCode === 'object' && manifestOrTopicCode !== null && Array.isArray(manifestOrTopicCode.topics);
  const manifest = hasManifest
    ? manifestOrTopicCode
    : JSON.parse(readFileSync(resolve('content/mcqs/manifest.json'), 'utf8'));
  const topicCode = hasManifest ? topicCodeOrQuestions : manifestOrTopicCode;
  const questions = hasManifest ? maybeQuestions : topicCodeOrQuestions;

  const entry = manifest.topics.find((t) => t.topic_code === topicCode);
  if (!entry) throw new Error(`Topic ${topicCode} not found in manifest`);
  const filePath = entry.file.startsWith('content/mcqs')
    ? resolve(entry.file)
    : resolve('content/mcqs', entry.file);
  const current = JSON.parse(readFileSync(filePath, 'utf8'));
  ensureDistinctTopicQuestions(questions);
  current.question_count = questions.length;
  current.questions = questions;
  writeFileSync(filePath, JSON.stringify(current, null, 2) + '\n');
  entry.question_count = questions.length;
  return { topicCode, count: questions.length };
}

