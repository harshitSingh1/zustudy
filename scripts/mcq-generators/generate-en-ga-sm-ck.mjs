import {
  difficultyForIndex,
  createMcqQuestion,
  buildNumericOptions,
  ensureDistinctTopicQuestions,
  writeTopicQuestions,
  CONTEXT_EN,
  CONTEXT_HI,
  TAIL_EN,
  TAIL_HI,
} from './utils.mjs';

const OPT_KEYS = ['A', 'B', 'C', 'D'];

function rotateFourOptions(correctEn, distractorsEn, correctHi, distractorsHi, index) {
  const pos = (index - 1) % 4;
  const optionsEn = [...distractorsEn];
  const optionsHi = [...distractorsHi];
  optionsEn.splice(pos, 0, String(correctEn));
  optionsHi.splice(pos, 0, String(correctHi));
  return {
    optionsEn: optionsEn.slice(0, 4),
    optionsHi: optionsHi.slice(0, 4),
    correctOption: OPT_KEYS[pos],
  };
}

function buildSmNumericOptions(ans, index) {
  const step = (index % 3) + 1;
  const d1 = ans + step * 2;
  const d2 = ans > step * 3 ? ans - step * 3 : ans + step * 5 + 1;
  const d3 = ans + step * 7 + 3;
  const distractors = [String(d1), String(d2), String(d3)];
  return rotateFourOptions(String(ans), distractors, String(ans), distractors, index);
}

// ============================================================================
// ENGLISH TOPICS (5 missing topics = 250 questions)
// ============================================================================

const EN_GRM_001_ITEMS = [
  {
    ruleEn: 'Using "between" for two entities and "among" for more than two entities',
    ruleHi: 'दो संस्थाओं के लिए "between" और दो से अधिक के लिए "among" का प्रयोग',
    errEn: 'The dividend was divided equally between the four regional branches.',
    corrEn: 'Replace "between" with "among" because four branches are involved.',
    d1En: 'Replace "divided" with "dividing" after "was".',
    d2En: 'Replace "equally" with "equal" before the preposition.',
    d3En: 'Replace "regional branches" with "regional branch".',
    corrHi: '"between" के स्थान पर "among" का प्रयोग करें क्योंकि यहाँ चार शाखाएँ शामिल हैं।',
    d1Hi: '"was" के बाद "divided" के स्थान पर "dividing" रखें।',
    d2Hi: 'पूर्वसर्ग से पहले "equally" के स्थान पर "equal" रखें।',
    d3Hi: '"regional branches" के स्थान पर एकवचन "regional branch" रखें।',
  },
  {
    ruleEn: 'Adjective "superior / inferior / senior / junior" takes preposition "to" instead of "than"',
    ruleHi: '"superior / inferior / senior / junior" विशेषणों के साथ "than" के बजाय "to" आता है',
    errEn: 'This new encryption protocol is clearly superior than the legacy system.',
    corrEn: 'Use "superior to" instead of "superior than" with Latin comparatives.',
    d1En: 'Use "more superior than" to emphasize the comparison.',
    d2En: 'Change "is clearly" to "are clearly" for plural agreement.',
    d3En: 'Replace "legacy system" with "legacy systems" only.',
    corrHi: 'लैटिन तुलनात्मक शब्दों के साथ "superior than" के स्थान पर "superior to" का प्रयोग करें।',
    d1Hi: 'तुलना पर बल देने के लिए "more superior than" का प्रयोग करें।',
    d2Hi: 'बहुवचन सहमति के लिए "is clearly" को "are clearly" में बदलें।',
    d3Hi: 'केवल "legacy system" को "legacy systems" से बदलें।',
  },
  {
    ruleEn: 'Correlative conjunction "scarcely / hardly ... when" instead of "than"',
    ruleHi: 'सहसंबंधी संयोजन "scarcely / hardly" के साथ "than" के बजाय "when" का प्रयोग',
    errEn: 'Hardly had the audit team arrived at the branch than the server rebooted.',
    corrEn: 'Replace "than" with "when" to pair correctly with "Hardly had".',
    d1En: 'Replace "arrived" with "arrive" after the auxiliary "had".',
    d2En: 'Remove inversion and write "Hardly the audit team had".',
    d3En: 'Replace "rebooted" with "reboots" in the subordinate clause.',
    corrHi: '"Hardly had" के साथ सही युग्म बनाने के लिए "than" के स्थान पर "when" लगाएँ।',
    d1Hi: 'सहायक क्रिया "had" के बाद "arrived" को "arrive" में बदलें।',
    d2Hi: 'व्युत्क्रम हटाकर "Hardly the audit team had" लिखें।',
    d3Hi: 'आश्रित उपवाक्य में "rebooted" को "reboots" में बदलें।',
  },
  {
    ruleEn: 'Correlative conjunction "no sooner ... than" instead of "when"',
    ruleHi: 'सहसंबंधी संयोजन "no sooner" के साथ "when" के बजाय "than" का प्रयोग',
    errEn: 'No sooner did the RBI announce the repo rate cut when bond yields fell.',
    corrEn: 'Replace "when" with "than" because "No sooner" always pairs with "than".',
    d1En: 'Replace "announce" with "announced" after "did".',
    d2En: 'Replace "fell" with "fallen" without an auxiliary verb.',
    d3En: 'Change "No sooner" to "Hardly" while keeping "did" and "than".',
    corrHi: '"when" के स्थान पर "than" रखें क्योंकि "No sooner" के साथ सदैव "than" आता है।',
    d1Hi: '"did" के बाद "announce" के स्थान पर "announced" रखें।',
    d2Hi: 'बिना सहायक क्रिया के "fell" के स्थान पर "fallen" रखें।',
    d3Hi: '"did" और "than" रखते हुए "No sooner" को "Hardly" में बदलें।',
  },
  {
    ruleEn: 'Uncountable nouns like "information, furniture, luggage, advice, equipment" do not take plural "-s"',
    ruleHi: '"information, furniture, luggage, advice, equipment" जैसी अगणनीय संज्ञाओं में बहुवचन "-s" नहीं लगता',
    errEn: 'The compliance officer provided several useful informations during the briefing.',
    corrEn: 'Change "informations" to "pieces of information" or "information".',
    d1En: 'Change "provided" to "provides" for past narrative consistency.',
    d2En: 'Change "several" to "much" while keeping "informations".',
    d3En: 'Replace "during" with "since" before "the briefing".',
    corrHi: '"informations" को "pieces of information" या "information" में बदलें।',
    d1Hi: 'भूतकाल की संगति के लिए "provided" को "provides" में बदलें।',
    d2Hi: '"informations" को बनाए रखते हुए "several" को "much" में बदलें।',
    d3Hi: '"the briefing" से पहले "during" को "since" से बदलें।',
  },
  {
    ruleEn: 'Conditional clause with "unless" or "until" must not contain "not" or "will"',
    ruleHi: '"unless" या "until" वाले शर्त उपवाक्य में "not" या "will" का प्रयोग नहीं होता',
    errEn: 'Unless the applicant will not submit the KYC documents, the account remains frozen.',
    corrEn: 'Change "will not submit" to "submits" because "unless" is already negative and takes present simple.',
    d1En: 'Change "remains" to "remained" in the main clause.',
    d2En: 'Keep "will not submit" and replace "Unless" with "Until".',
    d3En: 'Add "not" before "remains frozen" in the main clause.',
    corrHi: '"will not submit" को "submits" में बदलें क्योंकि "unless" स्वयं नकारात्मक है और सामान्य वर्तमान काल लेता है।',
    d1Hi: 'मुख्य उपवाक्य में "remains" को "remained" में बदलें।',
    d2Hi: '"will not submit" को रखकर "Unless" को "Until" से बदलें।',
    d3Hi: 'मुख्य उपवाक्य में "remains frozen" से पहले "not" जोड़ें।',
  },
  {
    ruleEn: 'Past perfect ("had + V3") in Type-3 conditional pairs with "would have + V3"',
    ruleHi: 'Type-3 शर्त वाक्य में "had + V3" के साथ "would have + V3" का युग्म बनता है',
    errEn: 'If the treasury desk would have hedged the currency exposure, the loss would have been avoided.',
    corrEn: 'Replace "would have hedged" with "had hedged" in the "if"-clause.',
    d1En: 'Replace "would have been avoided" with "will be avoided".',
    d2En: 'Replace "If" with "Whether" at the start of the conditional.',
    d3En: 'Change "exposure" to "exposures" to fix the tense error.',
    corrHi: '"if"-उपवाक्य में "would have hedged" के स्थान पर "had hedged" का प्रयोग करें।',
    d1Hi: '"would have been avoided" के स्थान पर "will be avoided" रखें।',
    d2Hi: 'शर्त वाक्य के आरंभ में "If" को "Whether" से बदलें।',
    d3Hi: 'काल की त्रुटि सुधारने के लिए "exposure" को "exposures" करें।',
  },
  {
    ruleEn: 'Verbs and phrases like "look forward to, accustomed to, with a view to" take a gerund (V-ing)',
    ruleHi: '"look forward to, accustomed to, with a view to" के बाद gerund (V-ing) आता है',
    errEn: 'The committee met with a view to finalize the annual credit policy.',
    corrEn: 'Replace "finalize" with "finalizing" because "with a view to" takes a gerund.',
    d1En: 'Replace "met" with "meeting" as the main finite verb.',
    d2En: 'Remove "to" after "with a view" and keep "finalize".',
    d3En: 'Change "annual" to "annually" before the noun phrase.',
    corrHi: '"finalize" के स्थान पर "finalizing" रखें क्योंकि "with a view to" के बाद gerund (V-ing) आता है।',
    d1Hi: 'मुख्य क्रिया "met" को "meeting" से बदलें।',
    d2Hi: '"with a view" के बाद "to" हटाएँ और "finalize" रखें।',
    d3Hi: 'संज्ञा पदबंध से पहले "annual" को "annually" में बदलें।',
  },
  {
    ruleEn: 'Do not use "return back, repeat again, revert back" (redundant adverbs)',
    ruleHi: '"return back, repeat again, revert back" जैसे अनावश्यक पुनरावृत्ति शब्दों का प्रयोग न करें',
    errEn: 'Please revert back to the underwriting desk with the revised valuation report.',
    corrEn: 'Remove "back" after "revert" because "revert" already means to reply or return.',
    d1En: 'Replace "revised" with "revising" before "valuation report".',
    d2En: 'Add "again" after "revert back" for clarity.',
    d3En: 'Replace "with" by "from" before "the revised valuation report".',
    corrHi: '"revert" के बाद "back" हटाएँ क्योंकि "revert" में पहले से ही वापस लौटने का अर्थ निहित है।',
    d1Hi: '"valuation report" से पहले "revised" को "revising" में बदलें।',
    d2Hi: 'स्पष्टता के लिए "revert back" के बाद "again" जोड़ें।',
    d3Hi: '"the revised valuation report" से पहले "with" को "from" से बदलें।',
  },
  {
    ruleEn: 'Use "since" for a point in time and "for" for a duration of time with perfect tenses',
    ruleHi: 'पूर्ण काल में निश्चित समय बिंदु के लिए "since" और समय अवधि के लिए "for" का प्रयोग',
    errEn: 'The core banking server has been running without interruption since six hours.',
    corrEn: 'Replace "since" with "for" because "six hours" denotes a duration of time.',
    d1En: 'Replace "has been running" with "is running" and keep "since".',
    d2En: 'Replace "without" with "with" to fix the preposition.',
    d3En: 'Change "six hours" to "six hour" after "since".',
    corrHi: '"since" के स्थान पर "for" का प्रयोग करें क्योंकि "six hours" समय की अवधि दर्शाता है।',
    d1Hi: '"has been running" को "is running" में बदलें और "since" रखें।',
    d2Hi: 'पूर्वसर्ग सुधारने के लिए "without" को "with" से बदलें।',
    d3Hi: '"since" के बाद "six hours" को "six hour" में बदलें।',
  },
];

function generateEnGrm001() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const item = EN_GRM_001_ITEMS[(i - 1) % EN_GRM_001_ITEMS.length];
    const variant = Math.floor((i - 1) / EN_GRM_001_ITEMS.length) + 1;
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const { optionsEn, optionsHi, correctOption } = rotateFourOptions(
      item.corrEn,
      [item.d1En, item.d2En, item.d3En],
      item.corrHi,
      [item.d1Hi, item.d2Hi, item.d3Hi],
      i
    );

    const question_en = `${ctxEn} (Grammar Diagnostic Set #${variant}-${i}): Examine the sentence "${item.errEn}" regarding the grammar rule [${item.ruleEn}]. Which correction makes the sentence grammatically standard? ${tailEn}`;
    const question_hi = `${ctxHi} (व्याकरण परीक्षण सेट #${variant}-${i}): नियम [${item.ruleHi}] के संदर्भ में वाक्य "${item.errEn}" का परीक्षण करें। कौन-सा सुधार वाक्य को व्याकरणिक रूप से शुद्ध बनाता है? ${tailHi}`;

    const explanation_en = `Rule tested: ${item.ruleEn}. In "${item.errEn}", the required correction is: ${item.corrEn}`;
    const explanation_hi = `परीक्षित नियम: ${item.ruleHi}। वाक्य "${item.errEn}" में आवश्यक सुधार है: ${item.corrHi}`;

    qs.push(
      createMcqQuestion({
        topicCode: 'EN-GRM-001',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('EN-GRM-001', qs);
}

const EN_GRM_002_ITEMS = [
  {
    ruleEn: 'Subjects joined by "as well as / along with / together with" agree with the first subject',
    ruleHi: '"as well as / along with / together with" से जुड़े कर्ताओं में क्रिया पहले कर्ता के अनुसार होती है',
    sentEn: 'The branch manager, along with seven credit officers, ___ attending the regulatory conclave.',
    corrEn: 'is (singular verb agreeing with "The branch manager")',
    d1En: 'are (plural verb agreeing with "seven credit officers")',
    d2En: 'were (plural past verb agreeing with "officers")',
    d3En: 'have been (plural perfect verb agreeing with both)',
    corrHi: 'is ("The branch manager" एकवचन कर्ता के अनुसार एकवचन क्रिया)',
    d1Hi: 'are ("seven credit officers" के अनुसार बहुवचन क्रिया)',
    d2Hi: 'were ("officers" के अनुसार भूतकाल बहुवचन क्रिया)',
    d3Hi: 'have been (दोनों कर्ताओं के अनुसार बहुवचन पूर्ण क्रिया)',
  },
  {
    ruleEn: '"Neither ... nor" and "Either ... or" take a verb agreeing with the nearer subject',
    ruleHi: '"Neither ... nor" और "Either ... or" में क्रिया निकटतम कर्ता के अनुसार लगती है',
    sentEn: 'Neither the regional directors nor the chief auditor ___ signed the interim balance sheet yet.',
    corrEn: 'has (agrees with the nearer singular subject "the chief auditor")',
    d1En: 'have (agrees with the distant plural subject "directors")',
    d2En: 'are (plural progressive auxiliary)',
    d3En: 'were (plural past auxiliary)',
    corrHi: 'has (निकटतम एकवचन कर्ता "the chief auditor" के अनुसार)',
    d1Hi: 'have (दूरस्थ बहुवचन कर्ता "directors" के अनुसार)',
    d2Hi: 'are (बहुवचन सहायक क्रिया)',
    d3Hi: 'were (भूतकाल बहुवचन सहायक क्रिया)',
  },
  {
    ruleEn: '"Each of / Every one of / Either of / Neither of + plural noun" takes a singular verb',
    ruleHi: '"Each of / Every one of / Either of / Neither of + बहुवचन संज्ञा" के साथ एकवचन क्रिया आती है',
    sentEn: 'Each of the shortlisted probationary candidates ___ required to undergo biometric verification.',
    corrEn: 'is (distributive pronoun "Each" always takes a singular verb)',
    d1En: 'are (plural verb matching "candidates")',
    d2En: 'have (plural possessive/auxiliary verb)',
    d3En: 'were (plural past verb matching "candidates")',
    corrHi: 'is (वितरणात्मक सर्वनाम "Each" सदैव एकवचन क्रिया लेता है)',
    d1Hi: 'are ("candidates" के अनुसार बहुवचन क्रिया)',
    d2Hi: 'have (बहुवचन सहायक क्रिया)',
    d3Hi: 'were ("candidates" के अनुसार बहुवचन भूतकाल क्रिया)',
  },
  {
    ruleEn: '"The number of + plural noun" takes a singular verb, whereas "A number of + plural noun" takes a plural verb',
    ruleHi: '"The number of + बहुवचन संज्ञा" के साथ एकवचन क्रिया और "A number of" के साथ बहुवचन क्रिया आती है',
    sentEn: 'The number of digital UPI transactions across rural branches ___ risen sharply this quarter.',
    corrEn: 'has ("The number" is the singular head noun)',
    d1En: 'have (mistaking "transactions" as the head subject)',
    d2En: 'are (plural continuous auxiliary)',
    d3En: 'were (plural past auxiliary)',
    corrHi: 'has ("The number" मुख्य एकवचन कर्ता है)',
    d1Hi: 'have ("transactions" को मुख्य कर्ता मानने की त्रुटि)',
    d2Hi: 'are (बहुवचन सहायक क्रिया)',
    d3Hi: 'were (बहुवचन भूतकाल सहायक क्रिया)',
  },
  {
    ruleEn: '"Many a + singular noun" takes a singular verb despite expressing plural meaning',
    ruleHi: '"Many a + एकवचन संज्ञा" बहुवचन अर्थ देते हुए भी एकवचन क्रिया लेता है',
    sentEn: 'Many a young aspirant ___ spent sleepless nights mastering quantitative aptitude.',
    corrEn: 'has ("Many a + singular noun" grammatically requires a singular verb)',
    d1En: 'have (plural verb based on notional plurality)',
    d2En: 'are (plural linking verb)',
    d3En: 'were (plural past auxiliary)',
    corrHi: 'has ("Many a + एकवचन संज्ञा" के साथ व्याकरणिक रूप से एकवचन क्रिया लगती है)',
    d1Hi: 'have (अर्थगत बहुवचन के कारण बहुवचन क्रिया)',
    d2Hi: 'are (बहुवचन संयोजक क्रिया)',
    d3Hi: 'were (बहुवचन भूतकाल सहायक क्रिया)',
  },
  {
    ruleEn: 'Nouns ending in "-ics" (mathematics, economics, statistics, politics) take a singular verb when denoting an academic discipline',
    ruleHi: '"-ics" से समाप्त होने वाले विषय नाम (mathematics, economics, statistics) विषय के रूप में एकवचन क्रिया लेते हैं',
    sentEn: 'Macroeconomics ___ a foundational subject for banking and financial services examinations.',
    corrEn: 'is (the name of an academic discipline is singular)',
    d1En: 'are (treating "-ics" ending as a plural count noun)',
    d2En: 'have been (plural perfect verb)',
    d3En: 'were (plural past linking verb)',
    corrHi: 'is (शैक्षणिक विषय का नाम एकवचन होता है)',
    d1Hi: 'are ("-ics" अंत को बहुवचन मानने की भूल)',
    d2Hi: 'have been (बहुवचन पूर्ण क्रिया)',
    d3Hi: 'were (बहुवचन भूतकाल क्रिया)',
  },
  {
    ruleEn: 'Distances, periods of time, and sums of money considered as a single unit take a singular verb',
    ruleHi: 'दूरी, समय अवधि और धनराशि जब एक इकाई के रूप में प्रयुक्त हों तो एकवचन क्रिया लेते हैं',
    sentEn: 'Fifty lakh rupees ___ a substantial corpus for seeding a rural microfinance cooperative.',
    corrEn: 'is (the sum of money is viewed as a single consolidated unit)',
    d1En: 'are (plural verb triggered by "rupees")',
    d2En: 'have (plural auxiliary)',
    d3En: 'were (plural past linking verb)',
    corrHi: 'is (धनराशि को एक एकल समेकित इकाई के रूप में देखा गया है)',
    d1Hi: 'are ("rupees" देखकर बहुवचन क्रिया लगाना)',
    d2Hi: 'have (बहुवचन सहायक क्रिया)',
    d3Hi: 'were (बहुवचन भूतकाल क्रिया)',
  },
  {
    ruleEn: '"One of the + plural noun + who/that/which" takes a plural verb in the relative clause',
    ruleHi: '"One of the + बहुवचन संज्ञा + who/that/which" में सापेक्ष उपवाक्य की क्रिया बहुवचन होती है',
    sentEn: 'Riya is one of those analysts who ___ verify every primary data source before publishing.',
    corrEn: 'always verify (plural verb because the antecedent of "who" is "analysts")',
    d1En: 'always verifies (singular verb mistakenly matching "one")',
    d2En: 'is always verifying (singular progressive)',
    d3En: 'has always verified (singular perfect)',
    corrHi: 'always verify (बहुवचन क्रिया क्योंकि "who" का पूर्ववर्ती "analysts" है)',
    d1Hi: 'always verifies ("one" के अनुसार एकवचन क्रिया लगाने की त्रुटि)',
    d2Hi: 'is always verifying (एकवचन अपूर्ण क्रिया)',
    d3Hi: 'has always verified (एकवचन पूर्ण क्रिया)',
  },
  {
    ruleEn: '"The only one of the + plural noun + who/that" takes a singular verb in the relative clause',
    ruleHi: '"The only one of the + बहुवचन संज्ञा + who/that" में सापेक्ष उपवाक्य की क्रिया एकवचन होती है',
    sentEn: 'Arjun is the only one of the zonal officers who ___ cleared all three certification tiers.',
    corrEn: 'has (because "the only one" is the singular antecedent of "who")',
    d1En: 'have (matching "officers" instead of "the only one")',
    d2En: 'are (plural auxiliary)',
    d3En: 'were (plural past auxiliary)',
    corrHi: 'has (क्योंकि यहाँ "who" का पूर्ववर्ती "the only one" है जो एकवचन है)',
    d1Hi: 'have ("the only one" के बजाय "officers" से मेल करना)',
    d2Hi: 'are (बहुवचन सहायक क्रिया)',
    d3Hi: 'were (बहुवचन भूतकाल सहायक क्रिया)',
  },
  {
    ruleEn: 'Collective nouns (jury, committee, board) take a singular verb when acting as one undivided body',
    ruleHi: 'समूहवाचक संज्ञाएँ (jury, committee, board) जब एकमत इकाई के रूप में कार्य करें तो एकवचन क्रिया लेती हैं',
    sentEn: 'The monetary policy committee ___ unanimously submitted its quarterly inflation forecast.',
    corrEn: 'has (singular verb matching the undivided collective noun "committee" and pronoun "its")',
    d1En: 'have (plural verb conflicting with "unanimously" and "its")',
    d2En: 'are (plural continuous verb)',
    d3En: 'were (plural past verb)',
    corrHi: 'has (अविभाजित समूहवाचक संज्ञा "committee" और सर्वनाम "its" के अनुसार एकवचन क्रिया)',
    d1Hi: 'have ("unanimously" और "its" के विरुद्ध बहुवचन क्रिया)',
    d2Hi: 'are (बहुवचन अपूर्ण क्रिया)',
    d3Hi: 'were (बहुवचन भूतकाल क्रिया)',
  },
];

function generateEnGrm002() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const item = EN_GRM_002_ITEMS[(i - 1) % EN_GRM_002_ITEMS.length];
    const variant = Math.floor((i - 1) / EN_GRM_002_ITEMS.length) + 1;
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const { optionsEn, optionsHi, correctOption } = rotateFourOptions(
      item.corrEn,
      [item.d1En, item.d2En, item.d3En],
      item.corrHi,
      [item.d1Hi, item.d2Hi, item.d3Hi],
      i
    );

    const question_en = `${ctxEn} (SVA Rule Check #${variant}-${i}): Fill in the blank in "${item.sentEn}" by applying the rule [${item.ruleEn}]. ${tailEn}`;
    const question_hi = `${ctxHi} (कर्ता-क्रिया सहमति सेट #${variant}-${i}): नियम [${item.ruleHi}] का प्रयोग करते हुए वाक्य "${item.sentEn}" के रिक्त स्थान की पूर्ति करें। ${tailHi}`;

    const explanation_en = `Subject-Verb Agreement Principle: ${item.ruleEn}. Hence, the correct verb form is ${item.corrEn}.`;
    const explanation_hi = `कर्ता-क्रिया सहमति सिद्धांत: ${item.ruleHi}। अतः सही क्रिया रूप है: ${item.corrHi}।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'EN-GRM-002',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('EN-GRM-002', qs);
}

const EN_GRM_003_ITEMS = [
  {
    modeEn: 'Active to Passive Voice (Present Perfect)',
    modeHi: 'कर्तृवाच्य से कर्मवाच्य (वर्तमान पूर्ण काल)',
    srcEn: 'The compliance cell has verified all foreign remittance records.',
    corrEn: 'All foreign remittance records have been verified by the compliance cell.',
    d1En: 'All foreign remittance records has been verified by the compliance cell.',
    d2En: 'All foreign remittance records were verified by the compliance cell.',
    d3En: 'All foreign remittance records are being verified by the compliance cell.',
    corrHi: 'All foreign remittance records have been verified by the compliance cell. (बहुवचन कर्म + have been + V3)',
    d1Hi: 'All foreign remittance records has been verified by the compliance cell. (एकवचन has त्रुटिपूर्ण है)',
    d2Hi: 'All foreign remittance records were verified by the compliance cell. (सामान्य भूतकाल त्रुटिपूर्ण है)',
    d3Hi: 'All foreign remittance records are being verified by the compliance cell. (अपूर्ण काल त्रुटिपूर्ण है)',
  },
  {
    modeEn: 'Active to Passive Voice (Past Continuous)',
    modeHi: 'कर्तृवाच्य से कर्मवाच्य (अपूर्ण भूतकाल)',
    srcEn: 'The treasury officer was reviewing the liquidity coverage ratio.',
    corrEn: 'The liquidity coverage ratio was being reviewed by the treasury officer.',
    d1En: 'The liquidity coverage ratio had been reviewed by the treasury officer.',
    d2En: 'The liquidity coverage ratio is being reviewed by the treasury officer.',
    d3En: 'The liquidity coverage ratio was reviewed by the treasury officer.',
    corrHi: 'The liquidity coverage ratio was being reviewed by the treasury officer. (was/were + being + V3)',
    d1Hi: 'The liquidity coverage ratio had been reviewed by the treasury officer. (पूर्ण भूतकाल अनुचित है)',
    d2Hi: 'The liquidity coverage ratio is being reviewed by the treasury officer. (वर्तमान काल अनुचित है)',
    d3Hi: 'The liquidity coverage ratio was reviewed by the treasury officer. (being का लोप अनुचित है)',
  },
  {
    modeEn: 'Active to Passive Voice (Interrogative starting with "Who")',
    modeHi: 'कर्तृवाच्य से कर्मवाच्य ("Who" से प्रारंभ प्रश्नवाचक वाक्य)',
    srcEn: 'Who authorized the emergency credit disbursement?',
    corrEn: 'By whom was the emergency credit disbursement authorized?',
    d1En: 'Who was authorized the emergency credit disbursement?',
    d2En: 'By whom the emergency credit disbursement was authorized?',
    d3En: 'By whom has the emergency credit disbursement been authorized?',
    corrHi: 'By whom was the emergency credit disbursement authorized? (By whom + सहायक क्रिया + कर्म + V3?)',
    d1Hi: 'Who was authorized the emergency credit disbursement? (By whom का अभाव)',
    d2Hi: 'By whom the emergency credit disbursement was authorized? (प्रश्नवाचक व्युत्क्रम का अभाव)',
    d3Hi: 'By whom has the emergency credit disbursement been authorized? (काल परिवर्तन अनुचित है)',
  },
  {
    modeEn: 'Active to Passive Voice (Imperative Sentence)',
    modeHi: 'कर्तृवाच्य से कर्मवाच्य (आज्ञासूचक वाक्य)',
    srcEn: 'Encrypt the customer authentication credentials immediately.',
    corrEn: 'Let the customer authentication credentials be encrypted immediately.',
    d1En: 'Let the customer authentication credentials encrypted immediately.',
    d2En: 'The customer authentication credentials were encrypted immediately.',
    d3En: 'Let the customer authentication credentials are encrypted immediately.',
    corrHi: 'Let the customer authentication credentials be encrypted immediately. (Let + कर्म + be + V3)',
    d1Hi: 'Let the customer authentication credentials encrypted immediately. ("be" का लोप है)',
    d2Hi: 'The customer authentication credentials were encrypted immediately. (सामान्य भूतकाल कथन है)',
    d3Hi: 'Let the customer authentication credentials are encrypted immediately. ("are" व्याकरणिक रूप से अशुद्ध है)',
  },
  {
    modeEn: 'Direct to Indirect Speech (Past Simple shifts to Past Perfect)',
    modeHi: 'प्रत्यक्ष से अप्रत्यक्ष कथन (सामान्य भूतकाल का पूर्ण भूतकाल में परिवर्तन)',
    srcEn: 'The auditor said, "I inspected the vault ledger yesterday."',
    corrEn: 'The auditor said that he had inspected the vault ledger the previous day.',
    d1En: 'The auditor said that he inspected the vault ledger yesterday.',
    d2En: 'The auditor said that he has inspected the vault ledger the previous day.',
    d3En: 'The auditor told that he had inspected the vault ledger tomorrow.',
    corrHi: 'The auditor said that he had inspected the vault ledger the previous day. (V2 -> had + V3, yesterday -> the previous day)',
    d1Hi: 'The auditor said that he inspected the vault ledger yesterday. (काल व समय शब्द अपरिवर्तित हैं)',
    d2Hi: 'The auditor said that he has inspected the vault ledger the previous day. (has inspected अशुद्ध है)',
    d3Hi: 'The auditor told that he had inspected the vault ledger tomorrow. (told बिना कर्म के और tomorrow अशुद्ध है)',
  },
  {
    modeEn: 'Direct to Indirect Speech (Yes/No Interrogative)',
    modeHi: 'प्रत्यक्ष से अप्रत्यक्ष कथन (हाँ/ना प्रश्नवाचक वाक्य)',
    srcEn: 'The manager asked the clerk, "Have you reconciled the suspense account?"',
    corrEn: 'The manager asked the clerk whether he had reconciled the suspense account.',
    d1En: 'The manager asked the clerk that had he reconciled the suspense account.',
    d2En: 'The manager asked the clerk whether had he reconciled the suspense account.',
    d3En: 'The manager asked the clerk whether he has reconciled the suspense account.',
    corrHi: 'The manager asked the clerk whether he had reconciled the suspense account. (whether/if + कर्ता + had + V3)',
    d1Hi: 'The manager asked the clerk that had he reconciled the suspense account. (that और व्युत्क्रम अशुद्ध हैं)',
    d2Hi: 'The manager asked the clerk whether had he reconciled the suspense account. (अप्रत्यक्ष प्रश्न में व्युत्क्रम नहीं होता)',
    d3Hi: 'The manager asked the clerk whether he has reconciled the suspense account. (वर्तमान काल अशुद्ध है)',
  },
  {
    modeEn: 'Direct to Indirect Speech (Wh-Interrogative)',
    modeHi: 'प्रत्यक्ष से अप्रत्यक्ष कथन (Wh-प्रश्नवाचक वाक्य)',
    srcEn: 'The investor asked the advisor, "Where will the mutual fund allocate the capital?"',
    corrEn: 'The investor asked the advisor where the mutual fund would allocate the capital.',
    d1En: 'The investor asked the advisor where would the mutual fund allocate the capital.',
    d2En: 'The investor asked the advisor that where the mutual fund would allocate the capital.',
    d3En: 'The investor asked the advisor where the mutual fund will allocate the capital.',
    corrHi: 'The investor asked the advisor where the mutual fund would allocate the capital. (Wh-शब्द + कर्ता + would + V1)',
    d1Hi: 'The investor asked the advisor where would the mutual fund allocate the capital. (would का कर्ता से पहले आना अशुद्ध है)',
    d2Hi: 'The investor asked the advisor that where the mutual fund would allocate the capital. (that + where एक साथ अशुद्ध हैं)',
    d3Hi: 'The investor asked the advisor where the mutual fund will allocate the capital. (will का would न होना अशुद्ध है)',
  },
  {
    modeEn: 'Direct to Indirect Speech (Universal Truth / Scientific Fact)',
    modeHi: 'प्रत्यक्ष से अप्रत्यक्ष कथन (सार्वभौमिक सत्य / वैज्ञानिक नियम)',
    srcEn: 'The professor said, "Compound interest grows exponentially over long horizons."',
    corrEn: 'The professor said that compound interest grows exponentially over long horizons.',
    d1En: 'The professor said that compound interest had grown exponentially over long horizons.',
    d2En: 'The professor said that compound interest was growing exponentially over long horizons.',
    d3En: 'The professor told that compound interest grew exponentially over long horizons.',
    corrHi: 'The professor said that compound interest grows exponentially over long horizons. (सार्वभौमिक सत्य में काल नहीं बदलता)',
    d1Hi: 'The professor said that compound interest had grown exponentially over long horizons. (पूर्ण भूतकाल अनुचित है)',
    d2Hi: 'The professor said that compound interest was growing exponentially over long horizons. (अपूर्ण भूतकाल अनुचित है)',
    d3Hi: 'The professor told that compound interest grew exponentially over long horizons. (told बिना कर्म के अशुद्ध है)',
  },
  {
    modeEn: 'Active to Passive Voice (Verbs taking fixed prepositions like "known to")',
    modeHi: 'कर्तृवाच्य से कर्मवाच्य ("known to" जैसे निश्चित पूर्वसर्ग वाली क्रियाएँ)',
    srcEn: 'Every central banker knows the governor’s monetary stance.',
    corrEn: 'The governor’s monetary stance is known to every central banker.',
    d1En: 'The governor’s monetary stance is known by every central banker.',
    d2En: 'The governor’s monetary stance was known to every central banker.',
    d3En: 'The governor’s monetary stance has been known by every central banker.',
    corrHi: 'The governor’s monetary stance is known to every central banker. ("known" के साथ "by" नहीं बल्कि "to" लगता है)',
    d1Hi: 'The governor’s monetary stance is known by every central banker. ("known by" व्याकरणिक रूप से अशुद्ध है)',
    d2Hi: 'The governor’s monetary stance was known to every central banker. (भूतकाल में परिवर्तन अशुद्ध है)',
    d3Hi: 'The governor’s monetary stance has been known by every central banker. (काल और पूर्वसर्ग दोनों अशुद्ध हैं)',
  },
  {
    modeEn: 'Direct to Indirect Speech (Imperative with "said to" -> "advised / instructed")',
    modeHi: 'प्रत्यक्ष से अप्रत्यक्ष कथन (आज्ञा/सलाह वाक्य में "to + V1" या "not to + V1")',
    srcEn: 'The cybersecurity chief said to the staff, "Do not share your OTP over phone calls."',
    corrEn: 'The cybersecurity chief instructed the staff not to share their OTP over phone calls.',
    d1En: 'The cybersecurity chief instructed the staff to not sharing their OTP over phone calls.',
    d2En: 'The cybersecurity chief said to the staff that do not share their OTP over phone calls.',
    d3En: 'The cybersecurity chief instructed the staff did not share their OTP over phone calls.',
    corrHi: 'The cybersecurity chief instructed the staff not to share their OTP over phone calls. (instructed + कर्म + not to + V1)',
    d1Hi: 'The cybersecurity chief instructed the staff to not sharing their OTP over phone calls. (to के बाद V-ing अशुद्ध है)',
    d2Hi: 'The cybersecurity chief said to the staff that do not share their OTP over phone calls. (that + do not अशुद्ध है)',
    d3Hi: 'The cybersecurity chief instructed the staff did not share their OTP over phone calls. (did not बिना संयोजन अशुद्ध है)',
  },
];

function generateEnGrm003() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const item = EN_GRM_003_ITEMS[(i - 1) % EN_GRM_003_ITEMS.length];
    const variant = Math.floor((i - 1) / EN_GRM_003_ITEMS.length) + 1;
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const { optionsEn, optionsHi, correctOption } = rotateFourOptions(
      item.corrEn,
      [item.d1En, item.d2En, item.d3En],
      item.corrHi,
      [item.d1Hi, item.d2Hi, item.d3Hi],
      i
    );

    const question_en = `${ctxEn} (Voice & Narration Transformation #${variant}-${i}): Transform the sentence "${item.srcEn}" according to [${item.modeEn}]. ${tailEn}`;
    const question_hi = `${ctxHi} (वाच्य एवं कथन रूपांतरण #${variant}-${i}): [${item.modeHi}] के नियम के अनुसार वाक्य "${item.srcEn}" का सही रूपांतरण चुनें। ${tailHi}`;

    const explanation_en = `Transformation Category: ${item.modeEn}. Source: "${item.srcEn}". Correct transformed form: "${item.corrEn}".`;
    const explanation_hi = `रूपांतरण श्रेणी: ${item.modeHi}। मूल वाक्य: "${item.srcEn}"। सही रूपांतरित रूप: "${item.corrHi}"।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'EN-GRM-003',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('EN-GRM-003', qs);
}

const EN_VOC_002_ITEMS = [
  {
    exprEn: 'Burn the midnight oil',
    exprHi: 'मुहावरा "Burn the midnight oil" (देर रात तक कठिन परिश्रम करना)',
    corrEn: 'Work or study late into the night with intense dedication',
    d1En: 'Waste scarce financial resources on obsolete fuel',
    d2En: 'Cancel an official agreement at the last moment',
    d3En: 'Conceal accounting irregularities from regulators',
    corrHi: 'देर रात तक पूर्ण समर्पण के साथ अध्ययन या कार्य करना',
    d1Hi: 'सीमित वित्तीय संसाधनों को व्यर्थ नष्ट करना',
    d2Hi: 'अंतिम क्षण में किसी आधिकारिक समझौते को रद्द करना',
    d3Hi: 'नियामकों से लेखांकन अनियमितताओं को छिपाना',
  },
  {
    exprEn: 'Call off (phrasal verb)',
    exprHi: 'वाक्यांश क्रिया "Call off" (स्थगित या रद्द करना)',
    corrEn: 'Cancel a scheduled meeting, strike, or operation',
    d1En: 'Summon an employee for disciplinary promotion',
    d2En: 'Postpone a payment by paying double interest',
    d3En: 'Verify a signature through telephone banking',
    corrHi: 'पूर्व-निर्धारित बैठक, हड़ताल या अभियान को रद्द करना',
    d1Hi: 'पदोन्नति के लिए किसी कर्मचारी को बुलाना',
    d2Hi: 'दोगुना ब्याज देकर भुगतान टालना',
    d3Hi: 'टेलीफोन बैंकिंग द्वारा हस्ताक्षर सत्यापित करना',
  },
  {
    exprEn: 'Abide by (fixed preposition)',
    exprHi: 'निश्चित पूर्वसर्ग युक्त क्रिया "Abide by" (नियमों का पालन करना)',
    corrEn: 'Comply strictly with a rule, law, or decision',
    d1En: 'Reside permanently near a commercial hub',
    d2En: 'Object strongly to a tribunal ruling',
    d3En: 'Delegate statutory duties to a subordinate',
    corrHi: 'किसी नियम, कानून या निर्णय का कड़ाई से पालन करना',
    d1Hi: 'व्यावसायिक केंद्र के पास स्थायी रूप से निवास करना',
    d2Hi: 'न्यायाधिकरण के निर्णय पर कड़ी आपत्ति जताना',
    d3Hi: 'वैधानिक कर्तव्यों को अधीनस्थ को सौंपना',
  },
  {
    exprEn: 'Bite the bullet',
    exprHi: 'मुहावरा "Bite the bullet" (कठिन परिस्थिति का साहसपूर्वक सामना करना)',
    corrEn: 'Face an unavoidable difficult situation with courage and resolve',
    d1En: 'Retaliate aggressively during a corporate negotiation',
    d2En: 'Exaggerate a minor operational glitch into a crisis',
    d3En: 'Withdraw investments hastily during market volatility',
    corrHi: 'अपरिहार्य कठिन परिस्थिति का साहस और दृढ़ संकल्प के साथ सामना करना',
    d1Hi: 'व्यावसायिक वार्ता के दौरान आक्रामक प्रतिशोध लेना',
    d2Hi: 'छोटी परिचालन त्रुटि को बड़ा संकट बनाकर प्रस्तुत करना',
    d3Hi: 'बाजार के उतार-चढ़ाव में निवेश तुरंत वापस ले लेना',
  },
  {
    exprEn: 'Put up with (phrasal verb)',
    exprHi: 'वाक्यांश क्रिया "Put up with" (सहन करना / बर्दाश्त करना)',
    corrEn: 'Tolerate or endure an unpleasant situation or behaviour patiently',
    d1En: 'Construct a temporary shelter for branch archives',
    d2En: 'Nominate a candidate for the board of directors',
    d3En: 'Increase the collateral margin on a housing loan',
    corrHi: 'किसी अप्रिय स्थिति या व्यवहार को धैर्यपूर्वक सहन करना',
    d1Hi: 'शाखा अभिलेखों के लिए अस्थायी भवन बनाना',
    d2Hi: 'निदेशक मंडल के लिए उम्मीदवार नामित करना',
    d3Hi: 'गृह ऋण पर संपार्श्विक मार्जिन बढ़ाना',
  },
  {
    exprEn: 'Accede to (fixed preposition)',
    exprHi: 'निश्चित पूर्वसर्ग "Accede to" (अनुरोध या प्रस्ताव स्वीकार करना)',
    corrEn: 'Assent or agree to a formal demand, request, or treaty',
    d1En: 'Surpass the quarterly revenue target by a wide margin',
    d2En: 'Withdraw from a multilateral banking consortium',
    d3En: 'Audit an external vendor without prior notice',
    corrHi: 'किसी औपचारिक माँग, अनुरोध या संधि को स्वीकार करना',
    d1Hi: 'तिमाही राजस्व लक्ष्य को बड़े अंतर से पार करना',
    d2Hi: 'बहुपक्षीय बैंकिंग संघ से बाहर निकलना',
    d3Hi: 'बिना पूर्व सूचना के बाहरी विक्रेता का ऑडिट करना',
  },
  {
    exprEn: 'A blessing in disguise',
    exprHi: 'मुहावरा "A blessing in disguise" (प्रारंभ में प्रतिकूल दिखने वाली लाभकारी घटना)',
    corrEn: 'An apparent misfortune that eventually results in positive outcomes',
    d1En: 'A fraudulent scheme disguised as a charitable trust',
    d2En: 'An anonymous donation made to a public university',
    d3En: 'A windfall profit earned through speculative trading',
    corrHi: 'ऐसी घटना जो शुरू में दुर्भाग्यपूर्ण लगे परंतु अंततः अत्यंत लाभकारी सिद्ध हो',
    d1Hi: 'धर्मार्थ ट्रस्ट के भेष में किया गया कपटपूर्ण घोटाला',
    d2Hi: 'सार्वजनिक विश्वविद्यालय को दिया गया गुमनाम दान',
    d3Hi: 'सट्टा व्यापार से अर्जित अप्रत्याशित लाभ',
  },
  {
    exprEn: 'Look into (phrasal verb)',
    exprHi: 'वाक्यांश क्रिया "Look into" (जाँच-पड़ताल करना)',
    corrEn: 'Investigate or examine the facts of a problem thoroughly',
    d1En: 'Admire a senior mentor with deep respect',
    d2En: 'Search for a word in an encyclopedic glossary',
    d3En: 'Anticipate an upcoming festival with excitement',
    corrHi: 'किसी समस्या या मामले के तथ्यों की गहराई से जाँच-पड़ताल करना',
    d1Hi: 'वरिष्ठ मार्गदर्शक का आदरपूर्वक सम्मान करना',
    d2Hi: 'शब्दकोश में किसी शब्द का अर्थ खोजना',
    d3Hi: 'आगामी उत्सव की उत्साहपूर्वक प्रतीक्षा करना',
  },
  {
    exprEn: 'Abstain from (fixed preposition)',
    exprHi: 'निश्चित पूर्वसर्ग "Abstain from" (परहेज करना / मतदान से दूर रहना)',
    corrEn: 'Restrain oneself voluntarily from indulging in or voting on something',
    d1En: 'Absorb losses arising from sovereign bond depreciation',
    d2En: 'Insist stubbornly on an outdated administrative procedure',
    d3En: 'Extract statistical insights from raw census tables',
    corrHi: 'किसी कार्य या मतदान से स्वेच्छा से दूर रहना (परहेज करना)',
    d1Hi: 'सरकारी बॉन्ड के मूल्यह्रास से होने वाली हानि को सहन करना',
    d2Hi: 'पुरानी प्रशासनिक प्रक्रिया पर हठपूर्वक अड़े रहना',
    d3Hi: 'कच्चे जनगणना आँकड़ों से सांख्यिकीय निष्कर्ष निकालना',
  },
  {
    exprEn: 'Hit the nail on the head',
    exprHi: 'मुहावरा "Hit the nail on the head" (बिल्कुल सटीक बात कहना या पहचानना)',
    corrEn: 'Describe or identify the exact core of an issue accurately',
    d1En: 'Complete a construction contract ahead of schedule',
    d2En: 'Criticize a colleague harshly in a public forum',
    d3En: 'Repair damaged hardware using improvised tools',
    corrHi: 'किसी समस्या या मुद्दे के बिल्कुल सटीक बिंदु को पहचानना या व्यक्त करना',
    d1Hi: 'निर्माण अनुबंध को निर्धारित समय से पहले पूरा करना',
    d2Hi: 'सार्वजनिक मंच पर सहकर्मी की कठोर आलोचना करना',
    d3Hi: 'कामचलाऊ उपकरणों से क्षतिग्रस्त हार्डवेयर की मरम्मत करना',
  },
];

function generateEnVoc002() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const item = EN_VOC_002_ITEMS[(i - 1) % EN_VOC_002_ITEMS.length];
    const variant = Math.floor((i - 1) / EN_VOC_002_ITEMS.length) + 1;
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const { optionsEn, optionsHi, correctOption } = rotateFourOptions(
      item.corrEn,
      [item.d1En, item.d2En, item.d3En],
      item.corrHi,
      [item.d1Hi, item.d2Hi, item.d3Hi],
      i
    );

    const question_en = `${ctxEn} (Lexical Usage Item #${variant}-${i}): Select the accurate meaning and contextual function of the expression "${item.exprEn}". ${tailEn}`;
    const question_hi = `${ctxHi} (मुहावरा एवं पूर्वसर्ग मद #${variant}-${i}): अभिव्यक्ति [${item.exprHi}] का सटीक अर्थ और प्रासंगिक प्रयोग चुनें। ${tailHi}`;

    const explanation_en = `Expression "${item.exprEn}" means: ${item.corrEn}. The other options represent unrelated literal or misleading interpretations.`;
    const explanation_hi = `[${item.exprHi}] का सही अर्थ है: ${item.corrHi}। अन्य विकल्प अप्रासंगिक या शाब्दिक भ्रम दर्शाते हैं।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'EN-VOC-002',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('EN-VOC-002', qs);
}

const EN_REA_001_ITEMS = [
  {
    passageEn: 'Financial inclusion is sustainable only when digital payment literacy accompanies account opening; otherwise dormant accounts inflate headline metrics without empowering rural households.',
    passageHi: 'वित्तीय समावेशन तभी टिकाऊ होता है जब खाता खोलने के साथ-साथ डिजिटल भुगतान साक्षरता भी दी जाए; अन्यथा निष्क्रिय खाते ग्रामीण परिवारों को सशक्त किए बिना केवल सतही आँकड़ों को बढ़ाते हैं।',
    corrEn: 'Account ownership must be paired with functional digital literacy to achieve real financial empowerment.',
    d1En: 'Opening rural bank accounts should be halted until literacy reaches 100%.',
    d2En: 'Dormant accounts are the primary source of profitability for commercial banks.',
    d3En: 'Headline account metrics accurately reflect rural household prosperity.',
    corrHi: 'वास्तविक वित्तीय सशक्तिकरण के लिए खाता स्वामित्व के साथ व्यावहारिक डिजिटल साक्षरता आवश्यक है।',
    d1Hi: 'साक्षरता 100% होने तक ग्रामीण बैंक खाते खोलना बंद कर देना चाहिए।',
    d2Hi: 'निष्क्रिय खाते वाणिज्यिक बैंकों की लाभप्रदता का मुख्य स्रोत हैं।',
    d3Hi: 'खातों के सतही आँकड़े ग्रामीण समृद्धि को पूर्णतः सही दर्शाते हैं।',
  },
  {
    passageEn: 'While algorithmic credit scoring accelerates loan disbursal for MSMEs, over-reliance on historical digital footprints can inadvertently exclude creditworthy first-time entrepreneurs.',
    passageHi: 'यद्यपि एल्गोरिद्मिक क्रेडिट स्कोरिंग MSME के लिए ऋण वितरण को तीव्र करता है, तथापि ऐतिहासिक डिजिटल रिकॉर्ड पर अत्यधिक निर्भरता ऋण-योग्य प्रथम-पीढ़ी के उद्यमियों को अनजाने में बाहर कर सकती है।',
    corrEn: 'Automated credit models need supplementary evaluation criteria so deserving new borrowers are not screened out.',
    d1En: 'Algorithmic credit scoring slows down loan processing for small enterprises.',
    d2En: 'First-time entrepreneurs consistently default on institutional loans.',
    d3En: 'Manual underwriting should completely replace digital credit scoring across banks.',
    corrHi: 'स्वचालित ऋण मॉडलों में पूरक मूल्यांकन मानदंड होने चाहिए ताकि योग्य नए उद्यमी वंचित न रहें।',
    d1Hi: 'एल्गोरिद्मिक क्रेडिट स्कोरिंग छोटे उद्यमों के ऋण प्रसंस्करण को धीमा करता है।',
    d2Hi: 'प्रथम-पीढ़ी के उद्यमी संस्थागत ऋणों में सदैव चूक करते हैं।',
    d3Hi: 'बैंकों में डिजिटल क्रेडिट स्कोरिंग को पूरी तरह हटाकर केवल मैनुअल प्रणाली लागू करनी चाहिए।',
  },
  {
    passageEn: 'Green sovereign bonds mobilize long-term capital for renewable infrastructure, yet rigorous third-party verification of project outcomes is vital to prevent greenwashing.',
    passageHi: 'हरित सॉवरेन बॉन्ड नवीकरणीय बुनियादी ढाँचे के लिए दीर्घकालिक पूँजी जुटाते हैं, फिर भी ग्रीनवॉशिंग को रोकने के लिए परियोजना परिणामों का कठोर स्वतंत्र सत्यापन अत्यंत आवश्यक है।',
    corrEn: 'Independent auditing of environmental impact is essential to maintain the credibility of green bond financing.',
    d1En: 'Green sovereign bonds are ineffective at raising long-term infrastructure funds.',
    d2En: 'Third-party verification increases greenwashing in renewable energy projects.',
    d3En: 'Sovereign issuers are exempt from reporting how bond proceeds are utilized.',
    corrHi: 'हरित बॉन्ड वित्तपोषण की विश्वसनीयता बनाए रखने के लिए पर्यावरणीय प्रभाव का स्वतंत्र ऑडिट अनिवार्य है।',
    d1Hi: 'हरित सॉवरेन बॉन्ड दीर्घकालिक बुनियादी ढाँचा पूँजी जुटाने में असमर्थ हैं।',
    d2Hi: 'स्वतंत्र सत्यापन से नवीकरणीय ऊर्जा परियोजनाओं में ग्रीनवॉशिंग बढ़ता है।',
    d3Hi: 'सॉवरेन जारीकर्ताओं को बॉन्ड राशि के उपयोग की रिपोर्ट देने से छूट प्राप्त है।',
  },
  {
    passageEn: 'Monetary policy transmission operates with variable lags; a change in the central bank policy rate influences retail lending rates only after banks reprice their deposit liabilities.',
    passageHi: 'मौद्रिक नीति का संचरण परिवर्तनशील समय-अंतराल के साथ कार्य करता है; केंद्रीय बैंक की नीतिगत दर में परिवर्तन खुदरा ऋण दरों को तभी प्रभावित करता है जब बैंक अपनी जमा देनदारियों का पुनर्मूल्यांकन करते हैं।',
    corrEn: 'Retail loan rate adjustments do not occur instantaneously after a central bank rate decision because deposit repricing takes time.',
    d1En: 'Central bank policy rate changes have zero impact on commercial bank deposit rates.',
    d2En: 'Retail lending rates always adjust before the central bank announces a policy change.',
    d3En: 'Monetary policy transmission is instantaneous across all retail credit segments.',
    corrHi: 'केंद्रीय बैंक के दर निर्णय के तुरंत बाद खुदरा ऋण दरें नहीं बदलतीं क्योंकि जमा पुनर्मूल्यांकन में समय लगता है।',
    d1Hi: 'केंद्रीय बैंक की नीतिगत दर में परिवर्तन का वाणिज्यिक बैंक जमा दरों पर कोई प्रभाव नहीं पड़ता।',
    d2Hi: 'केंद्रीय बैंक की घोषणा से पहले ही खुदरा ऋण दरें समायोजित हो जाती हैं।',
    d3Hi: 'सभी खुदरा ऋण श्रेणियों में मौद्रिक नीति का संचरण तत्काल होता है।',
  },
  {
    passageEn: 'Climate-resilient agriculture requires not merely drought-tolerant seed varieties, but also localized weather advisories and affordable crop insurance settlement mechanisms.',
    passageHi: 'जलवायु-लचीली कृषि के लिए केवल सूखा-सहिष्णु बीज किस्में ही नहीं, बल्कि स्थानीय मौसम परामर्श और सुलभ फसल बीमा निपटान तंत्र भी आवश्यक हैं।',
    corrEn: 'An integrated ecosystem combining resilient seeds, local forecasting, and timely insurance is needed for climate adaptation in farming.',
    d1En: 'Drought-tolerant seeds alone are sufficient to protect farmers from climate shocks.',
    d2En: 'Localized weather advisories have made crop insurance redundant for small farmers.',
    d3En: 'Climate resilience depends exclusively on post-harvest warehouse subsidies.',
    corrHi: 'कृषि में जलवायु अनुकूलन हेतु सहिष्णु बीज, स्थानीय पूर्वानुमान और समयबद्ध बीमा का समन्वित तंत्र आवश्यक है।',
    d1Hi: 'जलवायु संकट से किसानों की रक्षा के लिए केवल सूखा-सहिष्णु बीज ही पर्याप्त हैं।',
    d2Hi: 'स्थानीय मौसम परामर्श ने छोटे किसानों के लिए फसल बीमा को अनावश्यक बना दिया है।',
    d3Hi: 'जलवायु लचीलापन केवल फसल-उपरांत गोदाम सब्सिडी पर निर्भर करता है।',
  },
];

function generateEnRea001() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const item = EN_REA_001_ITEMS[(i - 1) % EN_REA_001_ITEMS.length];
    const variant = Math.floor((i - 1) / EN_REA_001_ITEMS.length) + 1;
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const { optionsEn, optionsHi, correctOption } = rotateFourOptions(
      item.corrEn,
      [item.d1En, item.d2En, item.d3En],
      item.corrHi,
      [item.d1Hi, item.d2Hi, item.d3Hi],
      i
    );

    const question_en = `${ctxEn} (Reading Comprehension & Inference Passage #${variant}-${i}): Read the excerpt: "${item.passageEn}" Which statement best captures the central logical inference and sentence synthesis? ${tailEn}`;
    const question_hi = `${ctxHi} (अपठित गद्यांश एवं निष्कर्ष #${variant}-${i}): गद्यांश पढ़ें: "${item.passageHi}" कौन-सा कथन इस गद्यांश के मुख्य तार्किक निष्कर्ष को सर्वोत्तम रूप से व्यक्त करता है? ${tailHi}`;

    const explanation_en = `The passage balances a primary mechanism with a critical qualifier. Therefore, the valid inference is: "${item.corrEn}"`;
    const explanation_hi = `गद्यांश मुख्य तंत्र के साथ एक अनिवार्य शर्त प्रस्तुत करता है। अतः सही तार्किक निष्कर्ष है: "${item.corrHi}"`;

    qs.push(
      createMcqQuestion({
        topicCode: 'EN-REA-001',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('EN-REA-001', qs);
}

// ============================================================================
// GENERAL AWARENESS TOPICS (6 missing topics = 300 questions)
// ============================================================================

const GA_POL_001_FACTS = [
  ['Article 14 of the Indian Constitution', 'भारतीय संविधान का अनुच्छेद 14', 'Equality before Law and Equal Protection of Laws', 'विधि के समक्ष समता और विधियों का समान संरक्षण', 'Abolition of Untouchability', 'अस्पृश्यता का अंत', 'Protection of Life and Personal Liberty', 'प्राण और दैहिक स्वतंत्रता का संरक्षण', 'Freedom of Conscience and Religion', 'अंतःकरण और धर्म की स्वतंत्रता'],
  ['Article 17 of the Indian Constitution', 'भारतीय संविधान का अनुच्छेद 17', 'Abolition of Untouchability and prohibition of its practice', 'अस्पृश्यता का उन्मूलन और इसके आचरण का निषेध', 'Abolition of Titles except military and academic', 'सैन्य व शैक्षणिक को छोड़कर उपाधियों का अंत', 'Prohibition of traffic in human beings', 'मानव दुर्व्यापार और बलात् श्रम का निषेध', 'Right to Elementary Education', 'प्रारंभिक शिक्षा का अधिकार'],
  ['Article 21A inserted by the 86th Constitutional Amendment Act, 2002', '86वें संविधान संशोधन अधिनियम, 2002 द्वारा अंतःस्थापित अनुच्छेद 21A', 'Free and compulsory education for children aged 6 to 14 years', '6 से 14 वर्ष की आयु के बच्चों के लिए निःशुल्क और अनिवार्य शिक्षा', 'Right to Cooperative Societies', 'सहकारी समितियाँ बनाने का अधिकार', 'Equal Justice and Free Legal Aid', 'समान न्याय और निःशुल्क विधिक सहायता', 'Uniform Civil Code for citizens', 'नागरिकों के लिए समान सिविल संहिता'],
  ['Article 32 of the Indian Constitution (Heart and Soul of the Constitution)', 'भारतीय संविधान का अनुच्छेद 32 (संविधान की आत्मा और हृदय)', 'Right to Constitutional Remedies via five writs in the Supreme Court', 'सर्वोच्च न्यायालय में पाँच रिटों के माध्यम से सांविधानिक उपचारों का अधिकार', 'High Court writ jurisdiction under Article 226', 'अनुच्छेद 226 के तहत उच्च न्यायालय की रिट अधिकारिता', 'Impeachment procedure of the President', 'राष्ट्रपति पर महाभियोग की प्रक्रिया', 'Amendment of the Constitution by Parliament', 'संसद द्वारा संविधान का संशोधन'],
  ['Article 40 under Directive Principles of State Policy', 'राज्य के नीति निदेशक तत्वों के अंतर्गत अनुच्छेद 40', 'Organization of Village Panchayats as units of self-government', 'स्वशासन की इकाइयों के रूप में ग्राम पंचायतों का संगठन', 'Separation of Judiciary from the Executive', 'कार्यपालिका से न्यायपालिका का पृथक्करण', 'Promotion of International Peace and Security', 'अंतर्राष्ट्रीय शांति और सुरक्षा की अभिवृद्धि', 'Protection of monuments of national importance', 'राष्ट्रीय महत्व के स्मारकों का संरक्षण'],
  ['Article 51A under Part IVA (42nd Amendment, Swaran Singh Committee)', 'भाग IVA के अंतर्गत अनुच्छेद 51A (42वाँ संशोधन, स्वर्ण सिंह समिति)', '11 Fundamental Duties of citizens of India', 'भारत के नागरिकों के 11 मौलिक कर्तव्य', 'Directive Principles of State Policy', 'राज्य के नीति निदेशक तत्व', 'Emergency provisions under Part XVIII', 'भाग XVIII के अंतर्गत आपातकालीन उपबंध', 'Official Language provisions under Part XVII', 'भाग XVII के अंतर्गत राजभाषा उपबंध'],
  ['Article 110 of the Indian Constitution', 'भारतीय संविधान का अनुच्छेद 110', 'Definition of Money Bill certified exclusively by the Speaker of Lok Sabha', 'धन विधेयक की परिभाषा जिसका अंतिम प्रमाणन लोकसभा अध्यक्ष करता है', 'Annual Financial Statement (Union Budget)', 'वार्षिक वित्तीय विवरण (केंद्रीय बजट)', 'Joint sitting of both Houses of Parliament', 'संसद के दोनों सदनों की संयुक्त बैठक', 'Ordinance promulgating power of the President', 'राष्ट्रपति की अध्यादेश जारी करने की शक्ति'],
  ['Article 280 of the Indian Constitution', 'भारतीय संविधान का अनुच्छेद 280', 'Constitution of the Finance Commission every five years by the President', 'राष्ट्रपति द्वारा प्रत्येक पाँच वर्ष में वित्त आयोग का गठन', 'Goods and Services Tax Council (Article 279A)', 'वस्तु एवं सेवा कर परिषद (अनुच्छेद 279A)', 'Inter-State Council (Article 263)', 'अंतर-राज्य परिषद (अनुच्छेद 263)', 'Election Commission of India (Article 324)', 'भारत निर्वाचन आयोग (अनुच्छेद 324)'],
  ['Article 148 of the Indian Constitution', 'भारतीय संविधान का अनुच्छेद 148', 'Comptroller and Auditor General (CAG) of India as guardian of the public purse', 'लोक वित्त के संरक्षक के रूप में भारत के नियंत्रक एवं महालेखापरीक्षक (CAG)', 'Attorney General for India (Article 76)', 'भारत के महान्यायवादी (अनुच्छेद 76)', 'Union Public Service Commission (Article 315)', 'संघ लोक सेवा आयोग (अनुच्छेद 315)', 'National Commission for Scheduled Castes (Article 338)', 'राष्ट्रीय अनुसूचित जाति आयोग (अनुच्छेद 338)'],
  ['73rd Constitutional Amendment Act, 1992 (Eleventh Schedule)', '73वाँ संविधान संशोधन अधिनियम, 1992 (ग्यारहवीं अनुसूची)', 'Constitutional status to Panchayati Raj Institutions with 29 functional items', '29 कार्यात्मक विषयों के साथ पंचायती राज संस्थाओं को संवैधानिक दर्जा', 'Urban Local Bodies (Municipalities) with 18 items', '18 विषयों के साथ शहरी स्थानीय निकाय (नगरपालिकाएँ)', 'Anti-Defection Law in the Tenth Schedule', 'दसवीं अनुसूची में दल-बदल विरोधी कानून', 'Allocation of seats in Rajya Sabha (Fourth Schedule)', 'राज्यसभा में स्थानों का आवंटन (चौथी अनुसूची)'],
];

const GA_HGE_001_FACTS = [
  ['Permanent Settlement of Bengal (1793) and Civil Services foundation', 'बंगाल का स्थायी बंदोबस्त (1793) और नागरिक सेवा की नींव', 'Lord Cornwallis', 'लॉर्ड कॉर्नवालिस', 'Lord Wellesley', 'लॉर्ड वेलेज़ली', 'Lord Dalhousie', 'लॉर्ड डलहौज़ी', 'Warren Hastings', 'वॉरेन हेस्टिंग्स'],
  ['Abolition of Sati (1829) with Raja Ram Mohan Roy and First Governor-General of India (Charter Act 1833)', 'राजा राममोहन राय के सहयोग से सती प्रथा उन्मूलन (1829) और भारत के प्रथम गवर्नर-जनरल', 'Lord William Bentinck', 'लॉर्ड विलियम बेंटिंक', 'Lord Canning', 'लॉर्ड कैनिंग', 'Lord Ripon', 'लॉर्ड रिपन', 'Lord Curzon', 'लॉर्ड कर्ज़न'],
  ['Champaran Satyagraha (1917) against the Tinkathia indigo system in Bihar', 'बिहार में तिनकठिया नील प्रणाली के विरुद्ध चंपारण सत्याग्रह (1917)', 'Mahatma Gandhi’s first Civil Disobedience movement in India invited by Rajkumar Shukla', 'राजकुमार शुक्ल के आमंत्रण पर भारत में महात्मा गांधी का प्रथम सविनय अवज्ञा आंदोलन', 'Sardar Patel’s Bardoli peasant movement (1928)', 'सरदार पटेल का बारडोली किसान आंदोलन (1928)', 'Non-Cooperation Movement launched in 1920', '1920 में प्रारंभ असहयोग आंदोलन', 'Quit India Resolution at Gowalia Tank (1942)', 'गोवालिया टैंक में भारत छोड़ो प्रस्ताव (1942)'],
  ['Lahore Session of the Indian National Congress (December 1929)', 'भारतीय राष्ट्रीय कांग्रेस का लाहौर अधिवेशन (दिसंबर 1929)', 'Resolution of Purna Swaraj (Complete Independence) under the presidency of Jawaharlal Nehru', 'जवाहरलाल नेहरू की अध्यक्षता में पूर्ण स्वराज्य का ऐतिहासिक प्रस्ताव', 'Surat Split between Moderates and Extremists (1907)', 'नरमदल और गरमदल के बीच सूरत विभाजन (1907)', 'Lucknow Pact between Congress and Muslim League (1916)', 'कांग्रेस और मुस्लिम लीग के बीच लखनऊ समझौता (1916)', 'Karachi Session on Fundamental Rights (1931)', 'मौलिक अधिकारों पर कराची अधिवेशन (1931)'],
  ['Tropic of Cancer (23°30′ N latitude) passing through India', 'भारत से होकर गुजरने वाली कर्क रेखा (23°30′ उत्तरी अक्षांश)', 'Passes through 8 Indian states: Gujarat, Rajasthan, MP, Chhattisgarh, Jharkhand, WB, Tripura, Mizoram', '8 भारतीय राज्यों (गुजरात, राजस्थान, मध्य प्रदेश, छत्तीसगढ़, झारखंड, पश्चिम बंगाल, त्रिपुरा, मिज़ोरम) से गुजरती है', 'Passes through 5 states matching the IST 82°30′ E meridian', 'भारतीय मानक समय रेखा (82°30′ पूर्वी देशांतर) के समान 5 राज्यों से गुजरती है', 'Passes through Bihar, Odisha, and Assam', 'बिहार, ओडिशा और असम से होकर गुजरती है', 'Divides Kerala and Tamil Nadu from Karnataka', 'केरल और तमिलनाडु को कर्नाटक से अलग करती है'],
  ['Ten Degree Channel in the Indian Ocean', 'हिंद महासागर में दस डिग्री चैनल (10° Channel)', 'Separates the Andaman Islands (Little Andaman) from the Nicobar Islands (Car Nicobar)', 'अंडमान द्वीपसमूह (लिटिल अंडमान) को निकोबार द्वीपसमूह (कार निकोबार) से अलग करता है', 'Separates Minicoy from the Maldives archipelago', 'मिनिकॉय को मालदीव द्वीपसमूह से अलग करता है', 'Separates India from Sri Lanka near Palk Strait', 'पाक जलडमरूमध्य के पास भारत को श्रीलंका से अलग करता है', 'Separates Lakshadweep from the Malabar Coast', 'लक्षद्वीप को मालाबार तट से अलग करता है'],
  ['Black Cotton Soil (Regur Soil) of the Deccan Trap', 'दक्कन ट्रैप की काली कपास मृदा (रेगुर मिट्टी)', 'Rich in clay, iron, lime, and magnesium; retains moisture and develops deep cracks in dry season', 'चिकनी मिट्टी, लौह, चूना व मैग्नीशियम से समृद्ध; नमी धारण करने में सक्षम और शुष्क मौसम में दरारें पड़ने वाली', 'Formed by intense leaching in heavy rainfall areas (Laterite)', 'अत्यधिक वर्षा वाले क्षेत्रों में निक्षालन से निर्मित (लैटेराइट)', 'Deposited by Himalayan rivers in the northern plains (Alluvial)', 'उत्तरी मैदानों में हिमालयी नदियों द्वारा निक्षेपित (जलोढ़)', 'High salinity arid desert soil of western Rajasthan', 'पश्चिमी राजस्थान की उच्च लवणता वाली मरुस्थलीय मृदा'],
  ['Retreating Southwest Monsoon (Northeast Monsoon) during October–December', 'अक्टूबर-दिसंबर के दौरान लौटता हुआ मानसून (उत्तर-पूर्वी मानसून)', 'Brings major winter rainfall to the Coromandel Coast of Tamil Nadu', 'तमिलनाडु के कोरोमंडल तट पर शीतकालीन मुख्य वर्षा कराता है', 'Causes heavy July rainfall on the Konkan and Malabar coasts', 'कोंकण और मालाबार तट पर जुलाई में भारी वर्षा कराता है', 'Originates as Mediterranean cyclonic Western Disturbances', 'भूमध्यसागरीय पश्चिमी विक्षोभ के रूप में उत्पन्न होता है', 'Creates the pre-monsoon Kalbaisakhi storms in April', 'अप्रैल में कालवैसाखी पूर्व-मानसून तूफान उत्पन्न करता है'],
  ['Cabinet Mission Plan (1946) sent to India', 'भारत भेजा गया कैबिनेट मिशन प्लान (1946)', 'Comprised Pethick-Lawrence, Stafford Cripps, and A.V. Alexander to set up the Constituent Assembly', 'संविधान सभा के गठन हेतु पैथिक-लॉरेंस, स्टैफर्ड क्रिप्स और ए.वी. अलेक्जेंडर का तीन-सदस्यीय मिशन', 'Led by Sir John Simon with seven British MPs in 1927', '1927 में सात ब्रिटिश सांसदों के साथ सर जॉन साइमन के नेतृत्व वाला आयोग', 'Proposed the Mountbatten Partition Plan of June 1947', 'जून 1947 की माउंटबेटन विभाजन योजना प्रस्तुत की', 'Introduced Dyarchy in provinces under the 1919 Act', '1919 के अधिनियम के तहत प्रांतों में द्वैध शासन लागू किया'],
  ['Jaduguda Mines in Singhbhum district of Jharkhand', 'झारखंड के सिंहभूम जिले में स्थित जादूगोड़ा खदानें', 'India’s oldest operational Uranium mining belt', 'भारत की सबसे पुरानी परिचालित यूरेनियम खनन पट्टी', 'Largest diamond producing kimberlite pipe (Panna)', 'हीरा उत्पादन करने वाली सबसे बड़ी किम्बरलाइट पाइप (पन्ना)', 'Largest lignite coal deposit in Tamil Nadu (Neyveli)', 'तमिलनाडु में लिग्नाइट कोयले का सबसे बड़ा भंडार (नेवेली)', 'Primary bauxite mining centre in Koraput, Odisha', 'ओडिशा के कोरापुट में मुख्य बॉक्साइट खनन केंद्र'],
];

const GA_ECO_001_FACTS = [
  ['Repo Rate under the Liquidity Adjustment Facility (LAF) of RBI', 'आरबीआई की चलनिधि समायोजन सुविधा (LAF) के अंतर्गत रेपो दर', 'Interest rate at which RBI lends short-term funds to commercial banks against government securities', 'वह ब्याज दर जिस पर आरबीआई सरकारी प्रतिभूतियों के बदले वाणिज्यिक बैंकों को अल्पकालिक ऋण देता है', 'Rate at which commercial banks lend to their prime corporate borrowers', 'वह दर जिस पर वाणिज्यिक बैंक अपने प्रमुख कॉर्पोरेट ग्राहकों को ऋण देते हैं', 'Proportion of Net Demand and Time Liabilities kept as cash with RBI', 'शुद्ध माँग और सावधि देयताओं का वह अनुपात जो आरबीआई के पास नकद रखा जाता है', 'Minimum equity capital ratio under Basel III norms', 'बेसल-III मानकों के तहत न्यूनतम इक्विटी पूँजी अनुपात'],
  ['Statutory Liquidity Ratio (SLR) under Section 24 of the Banking Regulation Act, 1949', 'बैंकिंग विनियमन अधिनियम, 1949 की धारा 24 के तहत वैधानिक चलनिधि अनुपात (SLR)', 'Percentage of NDTL that banks must maintain in liquid assets (cash, gold, unencumbered approved securities) with themselves', 'NDTL का वह प्रतिशत जो बैंकों को स्वयं के पास तरल परिसंपत्तियों (नकद, स्वर्ण, अनुमोदित प्रतिभूतियों) में रखना होता है', 'Cash reserve kept exclusively with the Reserve Bank of India receiving zero interest', 'केवल भारतीय रिज़र्व बैंक के पास रखा जाने वाला नकद आरक्षित कोष', 'Overnight borrowing limit under the Marginal Standing Facility', 'सीमांत स्थायी सुविधा (MSF) के तहत एक-दिवसीय उधार सीमा', 'Foreign exchange reserve buffer maintained by EXIM Bank', 'एक्ज़िम बैंक द्वारा रखा जाने वाला विदेशी मुद्रा भंडार'],
  ['Priority Sector Lending (PSL) target for Domestic Scheduled Commercial Banks', 'घरेलू अनुसूचित वाणिज्यिक बैंकों के लिए प्राथमिकता प्राप्त क्षेत्र ऋण (PSL) लक्ष्य', '40% of Adjusted Net Bank Credit (ANBC) or CEOBE, including 18% for Agriculture', 'समायोजित निवल बैंक ऋण (ANBC) का 40%, जिसमें कृषि के लिए 18% निर्धारित है', '75% of total deposits exclusively for large infrastructure conglomerates', 'कुल जमा का 75% केवल बड़े बुनियादी ढाँचा समूहों के लिए', '25% of paid-up capital reserved for sovereign gold bonds', 'चुकता पूँजी का 25% सॉवरेन गोल्ड बॉन्ड के लिए आरक्षित', '10% of gross advances mandated for foreign currency derivatives', 'सकल अग्रिमों का 10% विदेशी मुद्रा डेरिवेटिव के लिए अनिवार्य'],
  ['Basel III Capital Adequacy Requirement (CRAR) prescribed by RBI for Indian Scheduled Commercial Banks', 'भारतीय अनुसूचित वाणिज्यिक बैंकों के लिए आरबीआई द्वारा निर्धारित बेसल-III पूँजी पर्याप्तता अनुपात (CRAR)', 'Minimum 9% of Risk-Weighted Assets (plus 2.5% Capital Conservation Buffer = 11.5%)', 'जोखिम-भारित परिसंपत्तियों का न्यूनतम 9% (2.5% पूँजी संरक्षण बफर सहित 11.5%)', 'Minimum 4% of gross non-performing assets', 'सकल गैर-निष्पादित परिसंपत्तियों का न्यूनतम 4%', 'Minimum 50% of total retail savings deposits', 'कुल खुदरा बचत जमा का न्यूनतम 50%', 'Fixed flat reserve of Rs 500 crore regardless of asset size', 'परिसंपत्ति आकार से निरपेक्ष 500 करोड़ रुपये का निश्चित कोष'],
  ['Non-Performing Asset (NPA) classification norm for standard term loans in India', 'भारत में मानक सावधि ऋणों के लिए गैर-निष्पादित परिसंपत्ति (NPA) वर्गीकरण मानदंड', 'Interest or installment of principal remains overdue for a period of more than 90 days', 'ब्याज या मूलधन की किस्त 90 दिनों से अधिक की अवधि तक अतिदेय (overdue) रहती है', 'Loan account shows zero transactions for 15 consecutive days', 'ऋण खाते में लगातार 15 दिनों तक कोई लेनदेन नहीं होता', 'Borrower requests a change in repayment tenure before maturity', 'उधारकर्ता परिपक्वता से पहले पुनर्भुगतान अवधि में बदलाव का अनुरोध करता है', 'Collateral valuation appreciates by more than 20% in a fiscal year', 'एक वित्तीय वर्ष में संपार्श्विक मूल्य में 20% से अधिक की वृद्धि होती है'],
  ['National Bank for Agriculture and Rural Development (NABARD) established on 12 July 1982', '12 जुलाई 1982 को स्थापित राष्ट्रीय कृषि और ग्रामीण विकास बैंक (NABARD)', 'Established on the recommendation of the B. Sivaraman Committee (CRAFICARD) as apex rural development bank', 'बी. शिवरामन समिति (CRAFICARD) की सिफारिश पर शीर्ष ग्रामीण विकास बैंक के रूप में स्थापित', 'Established by the Hilton Young Commission in 1935', '1935 में हिल्टन यंग आयोग द्वारा स्थापित', 'Created under the Narasimham Committee-II to audit urban IT firms', 'शहरी आईटी कंपनियों के ऑडिट हेतु नरसिंहम समिति-II के तहत गठित', 'Formed as a subsidiary of SEBI to regulate commodity futures', 'कमोडिटी वायदा के विनियमन हेतु सेबी की सहायक संस्था के रूप में गठित'],
  ['Fiscal Deficit in the Union Budget of the Government of India', 'भारत सरकार के केंद्रीय बजट में राजकोषीय घाटा (Fiscal Deficit)', 'Total Expenditure minus Total Receipts excluding borrowings (reflects total borrowing requirement of the government)', 'कुल व्यय घटाव उधार को छोड़कर कुल प्राप्तियाँ (सरकार की कुल उधार आवश्यकता को दर्शाता है)', 'Revenue Expenditure minus Revenue Receipts only', 'केवल राजस्व व्यय घटाव राजस्व प्राप्तियाँ', 'Merchandise Imports minus Merchandise Exports in a quarter', 'एक तिमाही में वस्तु आयात घटाव वस्तु निर्यात', 'Fiscal Deficit plus interest payments on past debt', 'राजकोषीय घाटा जोड़ पिछले ऋणों पर ब्याज भुगतान'],
  ['Monetary Policy Committee (MPC) under Section 45ZB of the RBI Act, 1934', 'आरबीआई अधिनियम, 1934 की धारा 45ZB के अंतर्गत मौद्रिक नीति समिति (MPC)', '6-member committee (3 RBI officials + 3 Government nominees) targeting 4% CPI inflation with +/-2% tolerance band', '6-सदस्यीय समिति (3 आरबीआई + 3 सरकारी नामित) जो +/-2% सहनशीलता बैंड के साथ 4% CPI मुद्रास्फीति लक्ष्य रखती है', '12-member parliamentary committee chaired by the Finance Secretary', 'वित्त सचिव की अध्यक्षता वाली 12-सदस्यीय संसदीय समिति', '5-member SEBI board setting daily stock market circuit filters', 'दैनिक शेयर बाजार सर्किट फिल्टर तय करने वाला 5-सदस्यीय सेबी बोर्ड', 'Single-member authority vested solely in the Chief Economic Adviser', 'केवल मुख्य आर्थिक सलाहकार में निहित एकल-सदस्यीय प्राधिकरण'],
  ['Deposit Insurance and Credit Guarantee Corporation (DICGC), a wholly-owned subsidiary of RBI', 'निक्षेप बीमा और प्रत्यय गारंटी निगम (DICGC), आरबीआई की पूर्ण स्वामित्व वाली सहायक संस्था', 'Insures bank deposits (savings, fixed, current, recurring) up to Rs 5,00,000 per depositor per bank', 'प्रत्येक बैंक में प्रति जमाकर्ता 5,00,000 रुपये तक की बैंक जमा राशि (बचत, सावधि, चालू, आवर्ती) का बीमा करता है', 'Insures equity mutual fund investments against stock market crashes up to Rs 25 lakh', 'शेयर बाजार की गिरावट के विरुद्ध 25 लाख रुपये तक के इक्विटी म्यूचुअल फंड का बीमा करता है', 'Provides sovereign guarantees to foreign institutional investors', 'विदेशी संस्थागत निवेशकों को सॉवरेन गारंटी प्रदान करता है', 'Regulates life insurance premium tariffs across private insurers', 'निजी बीमा कंपनियों के जीवन बीमा प्रीमियम दरों को नियंत्रित करता है'],
  ['Unified Payments Interface (UPI) and National Automated Clearing House (NACH)', 'यूनिफाइड पेमेंट्स इंटरफेस (UPI) और नेशनल ऑटोमेटेड क्लियरिंग हाउस (NACH)', 'Operated by the National Payments Corporation of India (NPCI), an umbrella retail payments organization created by RBI and IBA', 'आरबीआई और आईबीए द्वारा स्थापित खुदरा भुगतान संगठन भारतीय राष्ट्रीय भुगतान निगम (NPCI) द्वारा संचालित', 'Operated directly by the International Monetary Fund (IMF) in Washington', 'वाशिंगटन स्थित अंतर्राष्ट्रीय मुद्रा कोष (IMF) द्वारा प्रत्यक्ष संचालित', 'Managed by the Controller General of Accounts under the Ministry of Home Affairs', 'गृह मंत्रालय के अधीन महालेखा नियंत्रक द्वारा प्रबंधित', 'Operated exclusively by SWIFT headquarters in Belgium', 'बेल्जियम स्थित स्विफ्ट (SWIFT) मुख्यालय द्वारा विशेष रूप से संचालित'],
];

const GA_HIS_001_FACTS = [
  ['Lothal, a prominent mature Harappan site in Gujarat', 'लोथल, गुजरात में स्थित एक प्रमुख परिपक्व हड़प्पाकालीन स्थल', 'Situated on the Bhogavo river; famous for its artificial brick tidal dockyard and bead-making factory', 'भोगावा नदी के तट पर स्थित; अपने कृत्रिम ईंट ज्वारीय गोदीबाड़ा (dockyard) और मनका कारखाने के लिए प्रसिद्ध', 'Situated on the Ravi river; famous only for grey painted pottery', 'रावी नदी के तट पर स्थित; केवल चित्रित धूसर मृदभांड के लिए प्रसिद्ध', 'Located in Rajasthan; famous exclusively for rock-cut caves', 'राजस्थान में स्थित; केवल शैलकृत गुफाओं के लिए प्रसिद्ध', 'Capital of the Mauryan Empire during Ashoka’s reign', 'अशोक के शासनकाल में मौर्य साम्राज्य की राजधानी'],
  ['Fourth Buddhist Council held at Kundalvana in Kashmir during the 1st century CE', 'प्रथम शताब्दी ईस्वी में कश्मीर के कुंडलवन में आयोजित चतुर्थ बौद्ध संगीति', 'Patronized by Kushan Emperor Kanishka and presided over by Vasumitra (with Ashvaghosha as deputy)', 'कुषाण सम्राट कनिष्क के संरक्षण और वसुमित्र की अध्यक्षता (अश्वघोष उपाध्यक्ष) में संपन्न', 'Patronized by Ajatashatru at Rajagriha immediately after Buddha’s Mahaparinirvana', 'बुद्ध के महापरिनिर्वाण के तुरंत बाद राजगृह में अजातशत्रु के संरक्षण में संपन्न', 'Patronized by Kalashoka at Vaishali a century later', 'एक शताब्दी बाद वैशाली में कालाशोक के संरक्षण में संपन्न', 'Patronized by Harshavardhana at Kannauj in the 7th century CE', 'सातवीं शताब्दी ईस्वी में कन्नौज में हर्षवर्धन के संरक्षण में संपन्न'],
  ['Major Rock Edict XIII of Mauryan Emperor Ashoka', 'मौर्य सम्राट अशोक का तेरहवाँ (XIII) प्रमुख शिलालेख', 'Records the Kalinga War (261 BCE), massive casualties, and Ashoka’s shift from Bherighosha to Dhammaghosha', 'कलिंग युद्ध (261 ईसा पूर्व), भारी जनहानि और अशोक के भेरीघोष से धम्मघोष की ओर परिवर्तन का वर्णन करता है', 'Lists the land revenue exemption granted only to Lumbini village (Rummindei Pillar)', 'केवल लुम्बिनी ग्राम को दी गई भू-राजस्व छूट का वर्णन करता है (रुम्मिनदेई स्तंभ)', 'Contains the Sanskrit eulogy composed by Harishena for Samudragupta', 'समुद्रगुप्त के लिए हरिषेण द्वारा रचित संस्कृत प्रशस्ति रखता है', 'Describes the maritime expedition of Rajendra Chola to Srivijaya', 'श्रीविजय के विरुद्ध राजेंद्र चोल के समुद्री अभियान का वर्णन करता है'],
  ['Prayag Prashasti (Allahabad Pillar Inscription) in classical Sanskrit', 'शास्त्रीय संस्कृत में रचित प्रयाग प्रशस्ति (इलाहाबाद स्तंभ अभिलेख)', 'Composed by court poet Harishena detailing the military conquests of Gupta ruler Samudragupta', 'दरबारी कवि हरिषेण द्वारा रचित जिसमें गुप्त शासक समुद्रगुप्त की सैन्य विजयों का विवरण है', 'Composed by Banabhatta chronicling the biography of Harshavardhana', 'बाणभट्ट द्वारा रचित जिसमें हर्षवर्धन की जीवनी का वर्णन है', 'Composed by Ravikirti at Aihole praising Chalukya king Pulakeshin II', 'रविकीर्ति द्वारा ऐहोल में चालुक्य राजा पुलकेशिन द्वितीय की प्रशंसा में रचित', 'Composed by Kalhana as Rajatarangini on the kings of Kashmir', 'कल्हण द्वारा कश्मीर के राजाओं के इतिहास राजतरंगिणी के रूप में रचित'],
  ['Brihadisvara Temple at Thanjavur (UNESCO World Heritage Site) and village self-government (Uttiramerur Inscription)', 'तंजावुर का बृहदीश्वर मंदिर (यूनेस्को विश्व धरोहर) और ग्राम स्वशासन (उत्तिरमेरुर अभिलेख)', 'Built by Imperial Chola ruler Rajaraja Chola I; Chola administration was renowned for autonomous Sabhas and Urs', 'चोल शासक राजराज प्रथम द्वारा निर्मित; चोल प्रशासन स्वायत्त ग्राम सभाओं और उर के लिए विख्यात था', 'Built by Pallava ruler Narasimhavarman I at Mamallapuram', 'पल्लव शासक नरसिंहवर्मन प्रथम द्वारा मामल्लपुरम में निर्मित', 'Built by Chandela rulers at Khajuraho in central India', 'मध्य भारत के खजुराहो में चंदेल शासकों द्वारा निर्मित', 'Built by Eastern Ganga king Narasimhadeva I at Konark', 'कोणार्क में पूर्वी गंग शासक नरसिंहदेव प्रथम द्वारा निर्मित'],
  ['Market Control Policy (Shuhna-i-Mandi) and Dagh & Chehra military reforms in the Delhi Sultanate', 'दिल्ली सल्तनत में बाज़ार नियंत्रण नीति (शहना-ए-मंडी) तथा दाग और चेहरा सैन्य सुधार', 'Introduced by Khalji Sultan Alauddin Khalji to maintain a large standing army at fixed prices', 'निश्चित मूल्यों पर विशाल स्थायी सेना रखने के लिए खलजी सुल्तान अलाउद्दीन खलजी द्वारा लागू', 'Introduced by Qutbuddin Aibak alongside the construction of Qutub Minar', 'कुतुब मीनार के निर्माण के साथ कुतुबुद्दीन ऐबक द्वारा लागू', 'Introduced by Ibrahim Lodi immediately before the First Battle of Panipat', 'पानीपत के प्रथम युद्ध से ठीक पहले इब्राहिम लोदी द्वारा लागू', 'Introduced by Firoz Shah Tughlaq exclusivamente for charitable hospitals (Dar-ul-Shafa)', 'केवल खैराती अस्पतालों (दार-उल-शफा) के लिए फिरोज शाह तुगलक द्वारा लागू'],
  ['Ashtadiggajas (eight celebrated Telugu poets) and travelers Domingo Paes & Fernao Nuniz', 'अष्टदिग्गज (आठ प्रसिद्ध तेलुगु कवि) और पुर्तगाली यात्री डोमिंगो पायस एवं फर्नाओ नूनिज़', 'Associated with the court of Tuluva dynasty emperor Krishnadevaraya of the Vijayanagara Empire', 'विजयनगर साम्राज्य के तुलुव वंशीय सम्राट कृष्णदेवराय के दरबार से संबंधित', 'Associated with the Bahmani Sultanate under Mahmud Gawan at Bidar', 'बीदर में महमूद गवाँ के अधीन बहमनी सल्तनत से संबंधित', 'Associated with the Pala ruler Dharmapala at Vikramashila University', 'विक्रमशिला विश्वविद्यालय के संस्थापक पाल शासक धर्मपाल से संबंधित', 'Associated with Sher Shah Suri during the construction of Grand Trunk Road', 'ग्रैंड ट्रंक रोड के निर्माण के दौरान शेरशाह सूरी से संबंधित'],
  ['Todar Mal’s Dahsala (Zabti) land revenue system and the Mansabdari (Zat & Sawar) administrative rank system', 'टोडरमल की दहसाला (ज़ब्ती) भू-राजस्व प्रणाली और मनसबदारी (जात व सवार) प्रशासनिक व्यवस्था', 'Institutionalized during the reign of Mughal Emperor Akbar in the late 16th century', 'सोलहवीं शताब्दी के उत्तरार्ध में मुगल सम्राट अकबर के शासनकाल में संस्थागत रूप से लागू', 'Introduced by Babur immediately after the Battle of Khanwa (1527)', 'खानवा के युद्ध (1527) के तुरंत बाद बाबर द्वारा लागू', 'Abolished by Jahangir in favour of the Ryotwari settlement', 'रैयतवाड़ी व्यवस्था के पक्ष में जहाँगीर द्वारा समाप्त', 'Created by Nadir Shah during his 1739 invasion of Delhi', '1739 के दिल्ली आक्रमण के दौरान नादिर शाह द्वारा निर्मित'],
  ['Ashtapradhan (Council of Eight Ministers including Peshwa, Amatya, Sumant, Senapati)', 'अष्टप्रधान (पेशवा, अमात्य, सुमंत, सेनापति सहित आठ मंत्रियों की परिषद)', 'Apex administrative council instituted by Chhatrapati Shivaji Maharaj in the Maratha administration', 'मराठा प्रशासन में छत्रपति शिवाजी महाराज द्वारा स्थापित सर्वोच्च प्रशासनिक परिषद', 'Council of eight Tamil sangam poets under the Pandya kings of Madurai', 'मदुरै के पांड्य राजाओं के अधीन आठ तमिल संगम कवियों की परिषद', 'Judicial bench appointed by Warren Hastings at Calcutta in 1774', '1774 में कलकत्ता में वॉरेन हेस्टिंग्स द्वारा नियुक्त न्यायिक पीठ', 'Religious assembly convened by Guru Gobind Singh at Anandpur Sahib', 'आनंदपुर साहिब में गुरु गोबिंद सिंह द्वारा बुलाई गई सभा'],
  ['Iqtadari administrative system and completion of the Qutub Minar in Delhi', 'इक्तादारी प्रशासनिक प्रणाली और दिल्ली में कुतुब मीनार का निर्माण पूर्ण कराना', 'Consolidated by Shamsuddin Iltutmish, who also organized the Turkan-i-Chahalgani (Corps of Forty)', 'शम्सुद्दीन इल्तुतमिश द्वारा सुदृढ़ किया गया, जिन्होंने तुर्कान-ए-चिहलगानी (चालीसा दल) का भी गठन किया', 'Initiated by Bahlul Lodi, founder of the Afghan Lodi dynasty', 'अफगान लोदी वंश के संस्थापक बहलोल लोदी द्वारा प्रारंभ', 'Established by Ghiyasuddin Balban after abolishing the Iqta assignments', 'इक्ता आवंटन समाप्त करने के बाद गियासुद्दीन बलबन द्वारा स्थापित', 'Introduced by Muhammad bin Tughlaq during the token currency experiment', 'सांकेतिक मुद्रा प्रयोग के दौरान मुहम्मद बिन तुगलक द्वारा प्रारंभ'],
];

const GA_GEO_001_FACTS = [
  ['Alaknanda and Bhagirathi rivers meeting in Uttarakhand', 'उत्तराखंड में अलकनंदा और भागीरथी नदियों का संगम', 'Meet at Devprayag to form the mainstream Ganga River', 'देवप्रयाग में मिलकर मुख्य गंगा नदी का निर्माण करती हैं', 'Meet at Rudraprayag where Mandakini joins Alaknanda', 'रुद्रप्रयाग में मिलती हैं जहाँ मंदाकिनी अलकनंदा से जुड़ती है', 'Meet at Karnaprayag where Pindar joins Alaknanda', 'कर्णप्रयाग में मिलती हैं जहाँ पिंडर अलकनंदा से जुड़ती है', 'Meet at Vishnuprayag where Dhauliganga joins Alaknanda', 'विष्णुप्रयाग में मिलती हैं जहाँ धौलीगंगा अलकनंदा से जुड़ती है'],
  ['Narmada and Tapi rivers in Peninsular India', 'प्रायद्वीपीय भारत में नर्मदा और तापी नदियाँ', 'Flow westward through fault rift valleys (graben) between Vindhya-Satpura-Ajanta ranges and form estuaries in the Arabian Sea', 'विंध्य-सतपुड़ा-अजंता श्रेणियों के बीच भ्रंश घाटी (रिफ्ट घाटी) से होकर पश्चिम की ओर बहती हैं और अरब सागर में ज्वारनदमुख (एश्चुअरी) बनाती हैं', 'Flow eastward across the Eastern Ghats to form bird-foot deltas in the Bay of Bengal', 'पूर्वी घाट को पार कर पूर्व की ओर बहती हैं और बंगाल की खाड़ी में डेल्टा बनाती हैं', 'Originate from the Manasarovar glacier in Tibet as antecedent Himalayan rivers', 'पूर्ववर्ती हिमालयी नदियों के रूप में तिब्बत के मानसरोवर हिमनद से निकलती हैं', 'Are inland drainage rivers that disappear into the Rann of Kutch', 'अंतःस्थलीय अपवाह नदियाँ हैं जो कच्छ के रण में विलुप्त हो जाती हैं'],
  ['Godavari River (Dakshin Ganga / Vridha Ganga)', 'गोदावरी नदी (दक्षिण गंगा / वृद्ध गंगा)', 'Largest peninsular river system originating at Trimbakeshwar (Nashik, Maharashtra) with tributaries Pranhita, Indravati, Manjira, Sabari', 'त्र्यंबकेश्वर (नासिक, महाराष्ट्र) से निकलने वाली सबसे बड़ी प्रायद्वीपीय नदी प्रणाली जिसकी सहायक नदियाँ प्राणहिता, इंद्रावती, मंजीरा और सबरी हैं', 'Originates at Mahabaleshwar and receives Bhima and Tungabhadra (Krishna)', 'महाबलेश्वर से निकलती है और भीमा व तुंगभद्रा इसकी सहायक नदियाँ हैं (कृष्णा)', 'Originates at Talakaveri in the Brahmagiri hills of Karnataka (Kaveri)', 'कर्नाटक की ब्रह्मगिरि पहाड़ियों में तालकावेरी से निकलती है (कावेरी)', 'Originates at Sihawa in Chhattisgarh and flows through Hirakud Dam (Mahanadi)', 'छत्तीसगढ़ के सिहावा से निकलती है और हीराकुंड बाँध से बहती है (महानदी)'],
  ['Brahmaputra River system (Tsangpo in Tibet, Dihang in Arunachal, Jamuna in Bangladesh)', 'ब्रह्मपुत्र नदी प्रणाली (तिब्बत में सांगपो, अरुणाचल में दिहांग, बांग्लादेश में जमुना)', 'Enters India after a sharp syntaxial bend at Namcha Barwa and forms Majuli, the world’s largest river island in Assam', 'नामचा बरवा के पास तीखे मोड़ के बाद भारत में प्रवेश करती है और असम में विश्व का सबसे बड़ा नदी द्वीप माजुली बनाती है', 'Originates from Verinag spring in Kashmir and flows through Wular Lake', 'कश्मीर के वेरीनाग झरने से निकलती है और वुलर झील से बहती है', 'Originates from Rohtang Pass in Himachal Pradesh and merges into Sutlej at Harike', 'हिमाचल प्रदेश के रोहतांग दर्रे से निकलती है और हरिके में सतलज में मिलती है', 'Flows westward into the Gulf of Khambhat after crossing Rajasthan', 'राजस्थान पार करने के बाद खंभात की खाड़ी में पश्चिम की ओर गिरती है'],
  ['Anamudi Peak (2,695 metres) located in the Anaimalai Hills of Kerala', 'केरल की अन्नामलाई पहाड़ियों में स्थित अनाइमुडी चोटी (2,695 मीटर)', 'Highest mountain peak of Peninsular India and the Western Ghats (Sahyadri)', 'प्रायद्वीपीय भारत और पश्चिमी घाट (सह्याद्रि) की सबसे ऊँची पर्वत चोटी', 'Highest peak of the Aravalli Range located at Mount Abu (Guru Shikhar)', 'माउंट आबू में स्थित अरावली श्रेणी की सर्वोच्च चोटी (गुरु शिखर)', 'Highest peak of the Satpura Range located at Pachmarhi (Dhupgarh)', 'पचमढ़ी में स्थित सतपुड़ा श्रेणी की सर्वोच्च चोटी (धूपगढ़)', 'Highest peak of the Nilgiri Hills near Ooty (Doddabetta)', 'ऊटी के पास नीलगिरि पहाड़ियों की सर्वोच्च चोटी (दोद्दाबेट्टा)'],
  ['Chilika Lake on the east coast of Odisha south of the Mahanadi delta', 'महानदी डेल्टा के दक्षिण में ओडिशा के पूर्वी तट पर स्थित चिल्का झील', 'India’s largest coastal brackish-water lagoon and first Indian wetland designated under the Ramsar Convention (1981)', 'भारत की सबसे बड़ी तटीय खारे पानी की लैगून झील और रामसर संधि (1981) के तहत नामित प्रथम भारतीय आर्द्रभूमि', 'Freshwater tectonic lake formed by the Jhelum river in Kashmir (Wular)', 'कश्मीर में झेलम नदी द्वारा निर्मित मीठे पानी की विवर्तनिक झील (वुलर)', 'Crater lake formed by a meteoritic impact in Buldhana, Maharashtra (Lonar)', 'महाराष्ट्र के बुलढाणा में उल्कापिंड के प्रभाव से बनी क्रेटर झील (लोनार)', 'Floating phumdi freshwater lake of Manipur home to Keibul Lamjao (Loktak)', 'मणिपुर की फुमदी युक्त मीठे पानी की झील जहाँ केइबुल लामजाओ स्थित है (लोकटक)'],
  ['Sutlej River (ancient Shatadru) of the Indus River System', 'सिंधु नदी तंत्र की सतलज नदी (प्राचीन शतद्रु)', 'Originates from Rakshastal near Manasarovar in Tibet, enters Himachal Pradesh through Shipki La pass, and feeds the Bhakra-Nangal project', 'तिब्बत में मानसरोवर के निकट राक्षसताल से निकलती है, शिपकी ला दर्रे से हिमाचल प्रदेश में प्रवेश करती है और भाखड़ा-नांगल परियोजना को जल देती है', 'Originates from Bara Lacha La pass as Chandra and Bhaga streams (Chenab)', 'बारा लाचा ला दर्रे से चंद्र और भागा धाराओं के रूप में निकलती है (चिनाब)', 'Originates exclusively within Punjab plains without crossing the Himalayas', 'हिमालय को पार किए बिना केवल पंजाब के मैदानों से निकलती है', 'Drains directly into the Bay of Bengal through the Sundarbans delta', 'सुंदरबन डेल्टा के माध्यम से सीधे बंगाल की खाड़ी में गिरती है'],
  ['Palghat Gap (Palakkad Gap) in the Western Ghats', 'पश्चिमी घाट में स्थित पालघाट दर्रा (पलक्कड़ गैप)', 'Major low mountain pass between the Nilgiri Hills to the north and the Anaimalai Hills to the south, connecting Kerala (Palakkad) and Tamil Nadu (Coimbatore)', 'उत्तर में नीलगिरि पहाड़ियों और दक्षिण में अन्नामलाई पहाड़ियों के बीच प्रमुख दर्रा जो केरल (पलक्कड़) को तमिलनाडु (कोयंबटूर) से जोड़ता है', 'High-altitude pass connecting Srinagar to Leh across the Zaskar range (Zoji La)', 'ज़ास्कर श्रेणी के पार श्रीनगर को लेह से जोड़ने वाला उच्च हिमालयी दर्रा (ज़ोजी ला)', 'Mountain pass in Sikkim connecting Gangtok to Lhasa in Tibet (Nathu La)', 'सिक्किम में गंगटोक को तिब्बत के ल्हासा से जोड़ने वाला दर्रा (नाथू ला)', 'Pass between Mumbai and Pune across the northern Sahyadri (Bhor Ghat)', 'उत्तरी सह्याद्रि के पार मुंबई और पुणे के बीच स्थित घाट (भोर घाट)'],
  ['Kaveri (Cauvery) River Basin in Southern India', 'दक्षिण भारत में कावेरी नदी बेसिन', 'Receives rainfall from both the Southwest Monsoon (upper catchment in Karnataka) and Northeast Monsoon (lower catchment in Tamil Nadu), maintaining perennial flow', 'दक्षिण-पश्चिम मानसून (कर्नाटक के ऊपरी जलग्रहण) और उत्तर-पूर्व मानसून (तमिलनाडु के निचले जलग्रहण) दोनों से वर्षा प्राप्त कर वर्षभर जल प्रवाह बनाए रखती है', 'Remains completely dry for nine months because it receives zero monsoon rain', 'मानसून वर्षा न मिलने के कारण नौ महीनों तक पूरी तरह सूखी रहती है', 'Flows northward from Tamil Nadu into the Ganga basin in Uttar Pradesh', 'तमिलनाडु से उत्तर की ओर बहकर उत्तर प्रदेश में गंगा बेसिन में मिलती है', 'Forms the Jog Falls on the Sharavathi river in Shivamogga', 'शिवमोग्गा में शरावती नदी पर जोग जलप्रपात का निर्माण करती है'],
  ['Luni River of the arid western Rajasthan drainage basin', 'शुष्क पश्चिमी राजस्थान अपवाह बेसिन की लूनी नदी', 'Originates in the Pushkar valley of the Aravalli Range near Ajmer and terminates in the marshy lands of the Rann of Kutch (ephemeral inland drainage)', 'अजमेर के पास अरावली श्रेणी की पुष्कर घाटी से निकलती है और कच्छ के रण की दलदली भूमि में समाप्त हो जाती है (अंतःस्थलीय अपवाह)', 'Flows across eastern Madhya Pradesh to join the Son river in Bihar', 'पूर्वी मध्य प्रदेश से बहकर बिहार में सोन नदी में मिलती है', 'Forms the largest estuarine port in Goa along the Konkan coast (Mandovi)', 'कोंकण तट पर गोवा में सबसे बड़ा ज्वारनदमुख बंदरगाह बनाती है (मांडोवी)', 'Feeds the Indira Gandhi Canal directly from the Gangotri glacier', 'गंगोत्री हिमनद से सीधे इंदिरा गांधी नहर को जल प्रदान करती है'],
];

const GA_STA_001_FACTS = [
  ['Kaziranga National Park (UNESCO World Heritage Site) located on the floodplains of the Brahmaputra', 'ब्रह्मपुत्र के बाढ़ मैदानों में स्थित काज़ीरंगा राष्ट्रीय उद्यान (यूनेस्को विश्व धरोहर स्थल)', 'Located in Assam; world-famous for harboring the largest population of the Great Indian One-Horned Rhinoceros', 'असम में स्थित; एक सींग वाले भारतीय गैंडे (One-Horned Rhinoceros) की विश्व में सर्वाधिक आबादी के लिए प्रसिद्ध', 'Located in Gujarat; sole natural habitat of the Asiatic Lion (Gir)', 'गुजरात में स्थित; एशियाई शेरों का एकमात्र प्राकृतिक आवास (गिर)', 'Located in Rajasthan; famous wintering ground for Siberian Cranes (Keoladeo)', 'राजस्थान में स्थित; साइबेरियाई सारस के शीतकालीन प्रवास के लिए प्रसिद्ध (केवलादेव)', 'Located in Ladakh; highest-altitude park famous for Snow Leopards (Hemis)', 'लद्दाख में स्थित; हिम तेंदुओं के लिए प्रसिद्ध सर्वाधिक ऊँचाई वाला उद्यान (हेमिस)'],
  ['Keibul Lamjao National Park on Loktak Lake', 'लोकटक झील पर स्थित केइबुल लामजाओ राष्ट्रीय उद्यान', 'Located in Bishnupur district of Manipur; the world’s only floating national park and natural habitat of the endangered Sangai (brow-antlered dancing deer)', 'मणिपुर के बिष्णुपुर जिले में स्थित; विश्व का एकमात्र तैरता हुआ राष्ट्रीय उद्यान और संकटग्रस्त संगाई हिरण का प्राकृतिक आवास', 'Located in Uttarakhand; India’s oldest national park established in 1936 (Jim Corbett)', 'उत्तराखंड में स्थित; 1936 में स्थापित भारत का सबसे पुराना राष्ट्रीय उद्यान (जिम कॉर्बेट)', 'Located in Madhya Pradesh; highest density of Royal Bengal Tigers (Bandhavgarh)', 'मध्य प्रदेश में स्थित; रॉयल बंगाल टाइगर के उच्चतम घनत्व के लिए प्रसिद्ध (बांधवगढ़)', 'Located in Kerala; pristine tropical rainforest of the Nilgiri Biosphere (Silent Valley)', 'केरल में स्थित; नीलगिरि बायोस्फीयर का शांत उष्णकटिबंधीय वर्षावन (साइलेंट वैली)'],
  ['Eight Classical Dance Forms recognized by Sangeet Natak Akademi', 'संगीत नाटक अकादमी द्वारा मान्यता प्राप्त आठ शास्त्रीय नृत्य शैलियाँ', 'Sattriya (Assam, introduced by Srimanta Sankardeva), Kathakali & Mohiniyattam (Kerala), Kuchipudi (Andhra Pradesh), Odissi (Odisha), Manipuri (Manipur), Bharatanatyam (Tamil Nadu), Kathak (North India)', 'सत्त्रिया (असम, श्रीमंत शंकरदेव द्वारा प्रवर्तित), कथकली व मोहिनीअट्टम (केरल), कुचिपुड़ी (आंध्र प्रदेश), ओडिसी (ओडिशा), मणिपुरी (मणिपुर), भरतनाट्यम (तमिलनाडु), कथक (उत्तर भारत)', 'Bhangra and Giddha as the sole classical dances of Tamil Nadu and Kerala', 'तमिलनाडु और केरल के एकमात्र शास्त्रीय नृत्य के रूप में भांगड़ा और गिद्दा', 'Garba and Dandiya Raas classified as ancient temple dances of Odisha', 'ओडिशा के प्राचीन मंदिर नृत्य के रूप में वर्गीकृत गरबा और डांडिया रास', 'Lavani and Tamasha recognized as classical monastery dances of Sikkim', 'सिक्किम के शास्त्रीय मठ नृत्य के रूप में मान्यता प्राप्त लावणी और तमाशा'],
  ['Ajanta and Ellora Caves in Chhatrapati Sambhajinagar (Aurangabad) district of Maharashtra', 'महाराष्ट्र के छत्रपति संभाजीनगर (औरंगाबाद) जिले में स्थित अजंता और एलोरा की गुफाएँ', 'UNESCO World Heritage Sites; Ajanta features Buddhist rock-cut caves and murals, while Ellora features Buddhist, Hindu (Kailasa Temple Cave 16 built by Rashtrakuta Krishna I), and Jain caves', 'यूनेस्को विश्व धरोहर स्थल; अजंता में बौद्ध शैलकृत गुफाएँ व भित्तिचित्र हैं, जबकि एलोरा में बौद्ध, हिंदू (राष्ट्रकूट कृष्ण प्रथम द्वारा निर्मित कैलाश मंदिर गुफा 16) और जैन गुफाएँ हैं', 'Located in Madhya Pradesh; prehistoric Mesolithic rock shelters discovered by V.S. Wakankar (Bhimbetka)', 'मध्य प्रदेश में स्थित; वी.एस. वाकणकर द्वारा खोजे गए प्रागैतिहासिक शैलाश्रय (भीमबेटका)', 'Located in Odisha; Jain monastic twin hills Udayagiri and Khandagiri built by Kharavela', 'ओडिशा में स्थित; खारवेल द्वारा निर्मित उदयगिरि और खंडगिरि की जैन गुफाएँ', 'Located in Karnataka; Badami cave temples carved by the Early Chalukyas', 'कर्नाटक में स्थित; प्रारंभिक चालुक्यों द्वारा निर्मित बादामी गुफा मंदिर'],
  ['Sun Temple at Konark (Black Pagoda) on the coast of Odisha', 'ओडिशा के तट पर स्थित कोणार्क का सूर्य मंदिर (ब्लैक पैगोडा)', 'Built in the 13th century by Eastern Ganga ruler King Narasimhadeva I in Kalinga architecture shaped as a colossal chariot with 24 carved stone wheels pulled by 7 horses', '13वीं शताब्दी में पूर्वी गंग शासक नरसिंहदेव प्रथम द्वारा कलिंग स्थापत्य में निर्मित, जो 7 घोड़ों द्वारा खींचे जाने वाले 24 नक्काशीदार पहियों वाले विशाल रथ के आकार का है', 'Built by Solanki king Bhima I at Modhera in Gujarat on the Pushpavati river', 'गुजरात के मोढेरा में पुष्पावती नदी के तट पर सोलंकी राजा भीम प्रथम द्वारा निर्मित', 'Built by Karkota dynasty king Lalitaditya Muktapida at Martand in Kashmir', 'कश्मीर के मार्तंड में कार्कोट वंश के राजा ललितादित्य मुक्तापीड द्वारा निर्मित', 'Built by Vijayanagara kings at Hampi containing the stone chariot of Vittala Temple', 'हम्पी में विजयनगर के राजाओं द्वारा निर्मित विट्ठल मंदिर का पत्थर का रथ'],
  ['Rani ki Vav (The Queen’s Stepwell) on the banks of the Saraswati River', 'सरस्वती नदी के तट पर स्थित रानी की वाव (रानी की बावड़ी)', 'Located at Patan in Gujarat; built in the 11th century by Queen Udayamati in Maru-Gurjara architecture, inscribed by UNESCO and featured on the Rs 100 currency note', 'गुजरात के पाटन में स्थित; 11वीं शताब्दी में रानी उदयामती द्वारा मारू-गुर्जर स्थापत्य में निर्मित यूनेस्को विश्व धरोहर जो 100 रुपये के नोट पर अंकित है', 'Located at Jaipur in Rajasthan; five-storeyed palace built by Sawai Pratap Singh (Hawa Mahal)', 'राजस्थान के जयपुर में स्थित; सवाई प्रताप सिंह द्वारा निर्मित पाँच मंजिला महल (हवा महल)', 'Located at Sanchi in Madhya Pradesh; hemispherical Buddhist stupa commissioned by Ashoka (featured on Rs 200 note)', 'मध्य प्रदेश के साँची में स्थित; अशोक द्वारा निर्मित बौद्ध स्तूप (200 रुपये के नोट पर अंकित)', 'Located at Delhi; Mughal fortress built by Shah Jahan (Red Fort featured on Rs 500 note)', 'दिल्ली में स्थित; शाहजहाँ द्वारा निर्मित मुगल किला (500 रुपये के नोट पर अंकित लाल किला)'],
  ['Headquarters of Major International Financial & Multilateral Organizations', 'प्रमुख अंतर्राष्ट्रीय वित्तीय एवं बहुपक्षीय संगठनों के मुख्यालय', 'IMF & World Bank: Washington, D.C.; WTO, WHO, ILO, WIPO: Geneva; UNESCO: Paris; FAO: Rome; Asian Development Bank (ADB): Mandaluyong (Manila); NDB: Shanghai', 'IMF व विश्व बैंक: वाशिंगटन डी.सी.; WTO, WHO, ILO, WIPO: जिनेवा; UNESCO: पेरिस; FAO: रोम; एशियाई विकास बैंक (ADB): मनीला; NDB: शंघाई', 'IMF and World Bank headquartered in Tokyo while ADB is in London', 'IMF और विश्व बैंक का मुख्यालय टोक्यो में जबकि ADB का लंदन में है', 'WTO and WHO headquartered in Sydney while UNESCO is in Berlin', 'WTO और WHO का मुख्यालय सिडनी में जबकि UNESCO का बर्लिन में है', 'FAO and WIPO headquartered in Ottawa while NDB is in Cairo', 'FAO और WIPO का मुख्यालय ओटावा में जबकि NDB का काहिरा में है'],
  ['Dadasaheb Phalke Award and Jnanpith Award in India', 'भारत में दादासाहेव फाल्के पुरस्कार और ज्ञानपीठ पुरस्कार', 'Dadasaheb Phalke Award is India’s highest cinema honour (first recipient: Devika Rani, 1969); Jnanpith Award is the oldest highest literary award (first recipient: G. Sankara Kurup, 1965)', 'दादासाहेब फाल्के पुरस्कार सिनेमा का सर्वोच्च सम्मान है (प्रथम प्राप्तकर्ता: देविका रानी, 1969); ज्ञानपीठ पुरस्कार सर्वोच्च साहित्यिक पुरस्कार है (प्रथम प्राप्तकर्ता: जी. शंकर कुरुप, 1965)', 'Dadasaheb Phalke Award is given for agricultural science while Jnanpith is for sports coaching', 'दादासाहेब फाल्के पुरस्कार कृषि विज्ञान के लिए और ज्ञानपीठ खेल प्रशिक्षण के लिए दिया जाता है', 'Both awards are conferred exclusively by the Reserve Bank of India for banking innovation', 'दोनों पुरस्कार बैंकिंग नवाचार के लिए केवल भारतीय रिज़र्व बैंक द्वारा दिए जाते हैं', 'Conferred only on foreign diplomats serving in New Delhi', 'नई दिल्ली में सेवारत केवल विदेशी राजनयिकों को प्रदान किए जाते हैं'],
  ['Nilgiri Biosphere Reserve (1986) and Sundarbans Biosphere Reserve', 'नीलगिरि बायोस्फीयर रिज़र्व (1986) और सुंदरबन बायोस्फीयर रिज़र्व', 'Nilgiri (spanning Tamil Nadu, Kerala, Karnataka) was India’s first Biosphere Reserve (1986) and part of UNESCO WNBR; Sundarbans in West Bengal is the largest mangrove forest delta', 'नीलगिरि (तमिलनाडु, केरल, कर्नाटक में विस्तृत) भारत का प्रथम बायोस्फीयर रिज़र्व (1986) है; पश्चिम बंगाल का सुंदरबन सबसे बड़ा मैंग्रोव डेल्टा वन है', 'Nilgiri is located in Arunachal Pradesh while Sundarbans is in the Thar Desert', 'नीलगिरि अरुणाचल प्रदेश में स्थित है जबकि सुंदरबन थार मरुस्थल में है', 'Both reserves are cold desert ecosystems located north of the Karakoram range', 'दोनों रिज़र्व काराकोरम श्रेणी के उत्तर में स्थित शीत मरुस्थलीय पारिस्थितिकी तंत्र हैं', 'Neither reserve is included in UNESCO’s Man and the Biosphere (MAB) programme', 'दोनों में से कोई भी यूनेस्को के मैन एंड बायोस्फीयर (MAB) कार्यक्रम में शामिल नहीं है'],
  ['Project Tiger (1973) and National Tiger Conservation Authority (NTCA)', 'प्रोजेक्ट टाइगर (1973) और राष्ट्रीय बाघ संरक्षण प्राधिकरण (NTCA)', 'Project Tiger was launched on 1 April 1973 from Jim Corbett National Park; NTCA is a statutory body under the Wildlife (Protection) Act, 1972 chaired by the Union Environment Minister', 'प्रोजेक्ट टाइगर 1 अप्रैल 1973 को जिम कॉर्बेट राष्ट्रीय उद्यान से प्रारंभ हुआ; NTCA वन्यजीव (संरक्षण) अधिनियम, 1972 के तहत केंद्रीय पर्यावरण मंत्री की अध्यक्षता वाला वैधानिक निकाय है', 'Launched in 1999 as a private corporate charity without statutory backing', 'बिना किसी वैधानिक आधार के 1999 में निजी कॉर्पोरेट ट्रस्ट के रूप में प्रारंभ', 'Administered by the Ministry of Finance to regulate bullion imports', 'बुलियन आयात को नियंत्रित करने के लिए वित्त मंत्रालय द्वारा प्रशासित', 'Covers only marine national parks in the Gulf of Mannar and Kutch', 'केवल मन्नार की खाड़ी और कच्छ के समुद्री राष्ट्रीय उद्यानों को कवर करता है'],
];

function generateGaTopic(topicCode, domainLabelEn, domainLabelHi, factsList) {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const fact = factsList[(i - 1) % factsList.length];
    const variant = Math.floor((i - 1) / factsList.length) + 1;
    const [
      subjEn,
      subjHi,
      corrEn,
      corrHi,
      d1En,
      d1Hi,
      d2En,
      d2Hi,
      d3En,
      d3Hi,
    ] = fact;

    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const { optionsEn, optionsHi, correctOption } = rotateFourOptions(
      corrEn,
      [d1En, d2En, d3En],
      corrHi,
      [d1Hi, d2Hi, d3Hi],
      i
    );

    const question_en = `${ctxEn} (${domainLabelEn} Verification #${variant}-${i}): With reference to [${subjEn}], which of the following statements or constitutional/factual provisions is accurately matched? ${tailEn}`;
    const question_hi = `${ctxHi} (${domainLabelHi} सत्यापन #${variant}-${i}): [${subjHi}] के संदर्भ में निम्नलिखित में से कौन-सा संवैधानिक/तथ्यात्मक विवरण पूर्णतः सही सुमेलित है? ${tailHi}`;

    const explanation_en = `Authoritative Fact (${domainLabelEn}): Regarding ${subjEn}, the verified factual provision is: ${corrEn}.`;
    const explanation_hi = `प्रामाणिक तथ्य (${domainLabelHi}): ${subjHi} के संबंध में सत्यापित तथ्यात्मक प्रावधान है: ${corrHi}।`;

    qs.push(
      createMcqQuestion({
        topicCode,
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions(topicCode, qs);
}

// ============================================================================
// SPEED MATHS TOPICS (4 missing topics = 200 questions)
// ============================================================================

function generateSmCal001() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const a = 11 + (i % 19);
    const b = 4 + (i % 11);
    const pct = (i % 4 === 0) ? 25 : (i % 4 === 1) ? 20 : (i % 4 === 2) ? 50 : 10;
    const base = (pct === 25 ? 400 : pct === 20 ? 300 : pct === 50 ? 240 : 500) + i * 20;
    const sqPart = a * a;
    const cubePart = b * b * b;
    const pctPart = (pct * base) / 100;
    const ans = sqPart + cubePart - pctPart;

    const { optionsEn, optionsHi, correctOption } = buildSmNumericOptions(ans, i);
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const question_en = `${ctxEn}: Using rapid mental calculation, evaluate the exact value of (${a}² + ${b}³ − ${pct}% of ${base}). ${tailEn}`;
    const question_hi = `${ctxHi}: तीव्र मानसिक गणना का प्रयोग करते हुए (${a}² + ${b}³ − ${base} का ${pct}%) का सटीक मान ज्ञात कीजिए। ${tailHi}`;

    const explanation_en = `${a}² = ${sqPart}, ${b}³ = ${cubePart}, and ${pct}% of ${base} = ${pctPart}. Therefore, ${sqPart} + ${cubePart} − ${pctPart} = ${ans}.`;
    const explanation_hi = `${a}² = ${sqPart}, ${b}³ = ${cubePart}, तथा ${base} का ${pct}% = ${pctPart}। अतः ${sqPart} + ${cubePart} − ${pctPart} = ${ans}।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'SM-CAL-001',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('SM-CAL-001', qs);
}

const FRACTION_SPLITS = [
  { label: '12.5%', num: 1, den: 8 },
  { label: '16.67% (1/6)', num: 1, den: 6 },
  { label: '37.5%', num: 3, den: 8 },
  { label: '62.5%', num: 5, den: 8 },
  { label: '87.5%', num: 7, den: 8 },
  { label: '14.28% (1/7)', num: 1, den: 7 },
  { label: '28.57% (2/7)', num: 2, den: 7 },
  { label: '11.11% (1/9)', num: 1, den: 9 },
  { label: '22.22% (2/9)', num: 2, den: 9 },
  { label: '83.33% (5/6)', num: 5, den: 6 },
];

function generateSmCal002() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const f1 = FRACTION_SPLITS[(i - 1) % FRACTION_SPLITS.length];
    const f2 = FRACTION_SPLITS[i % FRACTION_SPLITS.length];
    const mult1 = 12 + i;
    const mult2 = 8 + (i % 15);
    const val1 = f1.den * mult1;
    const val2 = f2.den * mult2;
    const part1 = f1.num * mult1;
    const part2 = f2.num * mult2;
    const ans = part1 + part2;

    const { optionsEn, optionsHi, correctOption } = buildSmNumericOptions(ans, i);
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const question_en = `${ctxEn}: Apply fraction-to-percentage rapid splits to compute: ${f1.label} of ${val1} + ${f2.label} of ${val2}. ${tailEn}`;
    const question_hi = `${ctxHi}: भिन्न-से-प्रतिशत तीव्र विभाजन विधि द्वारा मान ज्ञात करें: ${val1} का ${f1.label} + ${val2} का ${f2.label}। ${tailHi}`;

    const explanation_en = `Convert percentages to standard fractions: (${f1.num}/${f1.den}) × ${val1} = ${part1}, and (${f2.num}/${f2.den}) × ${val2} = ${part2}. Sum = ${part1} + ${part2} = ${ans}.`;
    const explanation_hi = `प्रतिशत को मानक भिन्न में बदलने पर: (${f1.num}/${f1.den}) × ${val1} = ${part1}, तथा (${f2.num}/${f2.den}) × ${val2} = ${part2}। योग = ${part1} + ${part2} = ${ans}।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'SM-CAL-002',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('SM-CAL-002', qs);
}

function generateSmSer001() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const start = 5 + i * 2;
    const step = 3 + (i % 6);
    // Pattern: t_k = t_{k-1} + k * step + k^2
    const terms = [start];
    for (let k = 1; k <= 5; k++) {
      terms.push(terms[k - 1] + k * step + k * k);
    }
    const ans = terms[5];
    const { optionsEn, optionsHi, correctOption } = buildSmNumericOptions(ans, i);
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const seqStr = `${terms[0]}, ${terms[1]}, ${terms[2]}, ${terms[3]}, ${terms[4]}, ?`;
    const diffs = [1, 2, 3, 4, 5].map((k) => k * step + k * k);

    const question_en = `${ctxEn}: Find the missing number (?) in the quantitative series: ${seqStr}. ${tailEn}`;
    const question_hi = `${ctxHi}: संख्यात्मक श्रेणी ${seqStr} में प्रश्नवाचक चिह्न (?) के स्थान पर आने वाली अगली संख्या ज्ञात कीजिए। ${tailHi}`;

    const explanation_en = `Successive differences follow the pattern (k × ${step} + k²) for k = 1, 2, 3, 4, 5: +${diffs[0]}, +${diffs[1]}, +${diffs[2]}, +${diffs[3]}, +${diffs[4]}. Thus, next term = ${terms[4]} + ${diffs[4]} = ${ans}.`;
    const explanation_hi = `क्रमागत अंतर k = 1, 2, 3, 4, 5 के लिए (k × ${step} + k²) के नियम का पालन करते हैं: +${diffs[0]}, +${diffs[1]}, +${diffs[2]}, +${diffs[3]}, +${diffs[4]}। अतः अगला पद = ${terms[4]} + ${diffs[4]} = ${ans}।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'SM-SER-001',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('SM-SER-001', qs);
}

function generateSmRoot001() {
  const qs = [];
  for (let i = 1; i <= 50; i++) {
    const difficulty = difficultyForIndex(i);
    const m = 18 + i;
    const n = 5 + (i % 15);
    const k = 11 + (i % 20);
    const sqVal = m * m;
    const cbVal = n * n * n;
    const kSq = k * k;
    const ans = m + n + kSq;

    const { optionsEn, optionsHi, correctOption } = buildSmNumericOptions(ans, i);
    const ctxEn = CONTEXT_EN[i - 1];
    const ctxHi = CONTEXT_HI[i - 1];
    const tailEn = TAIL_EN[i - 1];
    const tailHi = TAIL_HI[i - 1];

    const question_en = `${ctxEn}: Using square-root and cube-root speed extraction tricks, compute the exact value of: √${sqVal} + ∛${cbVal} + ${k}². ${tailEn}`;
    const question_hi = `${ctxHi}: वर्गमूल एवं घनमूल की तीव्र ट्रिक का उपयोग करके सटीक मान ज्ञात कीजिए: √${sqVal} + ∛${cbVal} + ${k}²। ${tailHi}`;

    const explanation_en = `√${sqVal} = ${m}, ∛${cbVal} = ${n}, and ${k}² = ${kSq}. Adding these gives ${m} + ${n} + ${kSq} = ${ans}.`;
    const explanation_hi = `√${sqVal} = ${m}, ∛${cbVal} = ${n}, तथा ${k}² = ${kSq}। इनका योग = ${m} + ${n} + ${kSq} = ${ans}।`;

    qs.push(
      createMcqQuestion({
        topicCode: 'SM-ROOT-001',
        index: i,
        difficulty,
        question_en,
        question_hi,
        optionsEn,
        optionsHi,
        correctOption,
        explanation_en,
        explanation_hi,
      })
    );
  }
  return ensureDistinctTopicQuestions('SM-ROOT-001', qs);
}

// ============================================================================
// COMPUTER KNOWLEDGE TOPICS (2 missing topics = 100 questions)
// ============================================================================

const CK_NET_001_FACTS = [
  ['OSI Model Layer 3 (Network Layer)', 'OSI मॉडल की परत 3 (नेटवर्क लेयर)', 'Logical IP addressing, packet forwarding, and routing via routers (IPv4, IPv6, ICMP, IPSec)', 'तार्किक IP एड्रेसिंग, पैकेट फॉरवर्डिंग और राउटर द्वारा रूटिंग (IPv4, IPv6, ICMP, IPSec)', 'Physical bit transmission over copper/fiber cables and hubs', 'तांबे/फाइबर केबल और हब पर भौतिक बिट संचरण', 'End-to-end process port addressing via TCP and UDP segments', 'TCP और UDP सेगमेंट द्वारा एंड-टू-एंड पोर्ट एड्रेसिंग', 'Character encoding, SSL/TLS encryption, and data compression', 'कैरेक्टर एन्कोडिंग, SSL/TLS एन्क्रिप्शन और डेटा संपीड़न'],
  ['OSI Model Layer 2 (Data Link Layer)', 'OSI मॉडल की परत 2 (डेटा लिंक लेयर)', 'Physical MAC (48-bit) addressing, Ethernet framing, error detection (CRC), and Layer-2 switches', 'भौतिक MAC (48-बिट) एड्रेसिंग, ईथरनेट फ्रेमिंग, त्रुटि पहचान (CRC) और लेयर-2 स्विच', 'Domain name resolution and HTTP web browsing', 'डोमेन नाम समाधान और HTTP वेब ब्राउज़िंग', 'Autonomous system BGP inter-domain routing', 'स्वायत्त प्रणाली BGP इंटर-डोमेन रूटिंग', 'SQL database query compilation and indexing', 'SQL डेटाबेस क्वेरी संकलन और इंडेक्सिंग'],
  ['Standard Well-Known TCP/UDP Port Numbers', 'मानक वेल-नोन TCP/UDP पोर्ट संख्याएँ', 'HTTPS = TCP 443, HTTP = TCP 80, SSH = TCP 22, DNS = UDP/TCP 53, SMTP = TCP 25, FTP Control = TCP 21', 'HTTPS = TCP 443, HTTP = TCP 80, SSH = TCP 22, DNS = UDP/TCP 53, SMTP = TCP 25, FTP नियंत्रण = TCP 21', 'HTTPS = TCP 21, HTTP = TCP 22, SSH = TCP 80, DNS = TCP 110', 'HTTPS = TCP 21, HTTP = TCP 22, SSH = TCP 80, DNS = TCP 110 (अशुद्ध पोर्ट मिलान)', 'All application protocols share a single fixed port TCP 1', 'सभी एप्लिकेशन प्रोटोकॉल एक ही पोर्ट TCP 1 साझा करते हैं', 'Port numbers are 128-bit hexadecimal hardware addresses', 'पोर्ट संख्याएँ 128-बिट हेक्साडेसिमल हार्डवेयर पते हैं'],
  ['IPv4 vs IPv6 Addressing Architecture', 'IPv4 बनाम IPv6 एड्रेसिंग संरचना', 'IPv4 uses 32-bit dotted-decimal addresses (4 octets), whereas IPv6 uses 128-bit hexadecimal colon-separated addresses (8 groups of 16 bits)', 'IPv4 में 32-बिट डॉटेड-डेसिमल पते (4 ऑक्टेट) होते हैं, जबकि IPv6 में 128-बिट हेक्साडेसिमल पते (16 बिट के 8 समूह) होते हैं', 'IPv4 uses 128-bit addresses whereas IPv6 uses 16-bit addresses', 'IPv4 में 128-बिट पते होते हैं जबकि IPv6 में 16-बिट पते होते हैं', 'Both IPv4 and IPv6 are burned permanently into NIC ROM by IEEE', 'IPv4 और IPv6 दोनों IEEE द्वारा NIC ROM में स्थायी रूप से लिखे जाते हैं', 'IPv6 eliminates packet headers and operates at Layer 1', 'IPv6 पैकेट हेडर समाप्त कर परत 1 पर कार्य करता है'],
  ['ARP (Address Resolution Protocol) and DHCP (Dynamic Host Configuration Protocol)', 'ARP (एड्रेस रेजोल्यूशन प्रोटोकॉल) और DHCP (डायनामिक होस्ट कॉन्फ़िगरेशन प्रोटोकॉल)', 'ARP resolves a known IPv4 address into a 48-bit MAC address on a LAN; DHCP automatically assigns IP address, subnet mask, default gateway, and DNS server', 'ARP किसी ज्ञात IPv4 पते को 48-बिट MAC पते में बदलता है; DHCP स्वचालित रूप से IP पता, सबनेट मास्क, डिफ़ॉल्ट गेटवे और DNS सर्वर आवंटित करता है', 'ARP encrypts emails while DHCP compiles C++ source code', 'ARP ईमेल को एन्क्रिप्ट करता है जबकि DHCP सोर्स कोड संकलित करता है', 'ARP translates URLs to HTML while DHCP cools server racks', 'ARP यूआरएल को HTML में बदलता है जबकि DHCP सर्वर को ठंडा रखता है', 'DHCP permanently deletes MAC addresses from network cards', 'DHCP नेटवर्क कार्ड से MAC पते स्थायी रूप से हटा देता है'],
  ['Symmetric vs Asymmetric Cryptography and Digital Signatures', 'सममित (Symmetric) बनाम असममित (Asymmetric) क्रिप्टोग्राफी और डिजिटल हस्ताक्षर', 'AES is symmetric (single shared secret key); RSA/ECC are asymmetric (public-private key pair); a digital signature signs a SHA-256 hash with the sender’s private key for non-repudiation and integrity', 'AES सममित है (एकल साझा कुंजी); RSA/ECC असममित हैं (पब्लिक-प्राइवेट कुंजी युग्म); डिजिटल हस्ताक्षर अखंडता व गैर-अस्वीकृति हेतु प्रेषक की प्राइवेट कुंजी से हैश पर हस्ताक्षर करता है', 'AES uses two public keys while RSA uses no keys at all', 'AES दो पब्लिक कुंजियों का उपयोग करता है जबकि RSA में कोई कुंजी नहीं होती', 'A digital signature is a scanned JPEG image of a handwritten ink signature', 'डिजिटल हस्ताक्षर हस्तलिखित स्याही हस्ताक्षर की स्कैन की गई JPEG छवि मात्र है', 'SHA-256 is a lossless decompression algorithm for video streaming', 'SHA-256 वीडियो स्ट्रीमिंग के लिए एक डीकंप्रेसन एल्गोरिदम है'],
  ['Phishing, Spear Phishing, Ransomware, and Man-in-the-Middle (MitM) Cyber Threats', 'फ़िशिंग, स्पीयर फ़िशिंग, रैंसमवेयर और मैन-इन-द-मिडिल (MitM) साइबर खतरे', 'Phishing uses deceptive messages to steal credentials; Ransomware encrypts victim files demanding payment; MitM secretly intercepts and alters communication between two parties', 'फ़िशिंग भ्रामक संदेशों से गोपनीय जानकारी चुराती है; रैंसमवेयर फाइलें एन्क्रिप्ट कर फिरौती माँगता है; MitM दो पक्षों के संचार को गुप्त रूप से बीच में रोकता है', 'Ransomware is an official Windows firewall upgrade utility', 'रैंसमवेयर एक आधिकारिक विंडोज़ फ़ायरवॉल अपग्रेड यूटिलिटी है', 'Phishing is a hardware cooling technique for overclocked CPUs', 'फ़िशिंग ओवरक्लॉक्ड CPU को ठंडा करने की हार्डवेयर तकनीक है', 'MitM is a relational database normalization form', 'MitM एक रिलेशनल डेटाबेस नॉर्मलाइज़ेशन रूप है'],
  ['Stateful Packet Inspection Firewall, IDS, IPS, and VPN (IPSec / TLS)', 'स्टेटफुल पैकेट इंस्पेक्शन फ़ायरवॉल, IDS, IPS और VPN (IPSec / TLS)', 'A firewall filters traffic based on security rules and connection state; IDS detects and alerts on intrusions; IPS actively blocks malicious traffic; VPN creates an encrypted tunnel over a public network', 'फ़ायरवॉल सुरक्षा नियमों के आधार पर ट्रैफ़िक फ़िल्टर करता है; IDS घुसपैठ की पहचान कर चेतावनी देता है; IPS दुर्भावनापूर्ण ट्रैफ़िक को रोकता है; VPN सार्वजनिक नेटवर्क पर एन्क्रिप्टेड टनल बनाता है', 'IDS physically disconnects power cables when a printer runs out of paper', 'कागज समाप्त होने पर IDS प्रिंटर की पावर केबल अलग कर देता है', 'VPN broadcasts plaintext passwords to all public Wi-Fi users', 'VPN सभी सार्वजनिक वाई-फाई उपयोगकर्ताओं को सादा पासवर्ड प्रसारित करता है', 'A firewall replaces the CPU arithmetic logic unit', 'फ़ायरवॉल CPU की अरिथमेटिक लॉजिक यूनिट का स्थान लेता है'],
  ['TCP (Transmission Control Protocol) vs UDP (User Datagram Protocol) at Layer 4', 'परत 4 (ट्रांसपोर्ट लेयर) पर TCP बनाम UDP प्रोटोकॉल', 'TCP is connection-oriented with 3-way handshake (SYN, SYN-ACK, ACK), sequencing, and flow/congestion control; UDP is connectionless, low-overhead, and used for DNS, VoIP, and live streaming', 'TCP 3-वे हैंडशेक (SYN, SYN-ACK, ACK), अनुक्रमण और प्रवाह नियंत्रण के साथ कनेक्शन-उन्मुख है; UDP कनेक्शन-रहित व कम ओवरहेड वाला है जो DNS, VoIP व लाइव स्ट्रीमिंग में प्रयुक्त होता है', 'UDP uses a 5-way handshake and guarantees zero packet loss', 'UDP 5-वे हैंडशेक का उपयोग करता है और शून्य पैकेट हानि की गारंटी देता है', 'TCP is a Layer-1 physical cable connector standard', 'TCP परत-1 का भौतिक केबल कनेक्टर मानक है', 'Neither TCP nor UDP uses port numbers for multiplexing', 'मल्टीप्लेक्सिंग के लिए TCP और UDP दोनों पोर्ट नंबर का उपयोग नहीं करते'],
  ['WPA3 Wi-Fi Security, Multi-Factor Authentication (MFA), and Zero-Trust Architecture', 'WPA3 वाई-फाई सुरक्षा, मल्टी-फैक्टर ऑथेंटिकेशन (MFA) और ज़ीरो-ट्रस्ट आर्किटेक्चर', 'WPA3 uses Simultaneous Authentication of Equals (SAE) against offline dictionary attacks; MFA combines two or more independent factors (knowledge, possession, inherence); Zero-Trust enforces "never trust, always verify"', 'WPA3 ऑफ़लाइन डिक्शनरी हमलों के विरुद्ध SAE का उपयोग करता है; MFA दो या अधिक स्वतंत्र कारकों (ज्ञान, स्वामित्व, जैविक पहचान) को जोड़ता है; ज़ीरो-ट्रस्ट "कभी स्वतः विश्वास न करें, सदैव सत्यापित करें" लागू करता है', 'MFA means typing the same password twice on the login screen', 'MFA का अर्थ लॉगिन स्क्रीन पर एक ही पासवर्ड को दो बार टाइप करना है', 'WPA3 disables all encryption to maximize wireless range', 'वायरलेस रेंज बढ़ाने के लिए WPA3 सभी एन्क्रिप्शन बंद कर देता है', 'Zero-Trust grants unrestricted admin access to every guest device on LAN', 'ज़ीरो-ट्रस्ट LAN पर प्रत्येक अतिथि डिवाइस को असीमित एडमिन एक्सेस देता है'],
];

const CK_OFF_001_FACTS = [
  ['MS Word Formatting & Alignment Keyboard Shortcuts', 'एमएस वर्ड (MS Word) फॉर्मेटिंग और अलाइनमेंट कीबोर्ड शॉर्टकट', 'Ctrl + L (Left align), Ctrl + E (Center align), Ctrl + R (Right align), Ctrl + J (Justify), Ctrl + M (Increase paragraph indent), Ctrl + Shift + > / Ctrl + ] (Increase font size)', 'Ctrl + L (बायाँ संरेखण), Ctrl + E (केंद्र संरेखण), Ctrl + R (दायाँ संरेखण), Ctrl + J (जस्टिफाई), Ctrl + M (पैराग्राफ इंडेंट बढ़ाना), Ctrl + ] (फ़ॉन्ट आकार 1 पॉइंट बढ़ाना)', 'Ctrl + C centers text while Ctrl + J closes the document', 'Ctrl + C टेक्स्ट को केंद्र में लाता है जबकि Ctrl + J दस्तावेज़ बंद करता है', 'Ctrl + P justifies paragraphs while Ctrl + S splits tables', 'Ctrl + P पैराग्राफ जस्टिफाई करता है जबकि Ctrl + S टेबल विभाजित करता है', 'Alt + F4 increases font size by 10 points', 'Alt + F4 फ़ॉन्ट आकार को 10 पॉइंट बढ़ाता है'],
  ['MS Word Document Navigation, Breaks, and Review Tools', 'एमएस वर्ड दस्तावेज़ नेविगेशन, पेज ब्रेक और रिव्यू टूल्स', 'Ctrl + Enter inserts a Page Break; Ctrl + K inserts a Hyperlink; F7 runs Spelling & Grammar check; Shift + F7 opens the Thesaurus; Ctrl + Shift + E toggles Track Changes', 'Ctrl + Enter पेज ब्रेक डालता है; Ctrl + K हाइपरलिंक जोड़ता है; F7 स्पेलिंग और ग्रामर जाँचता है; Shift + F7 थिसॉरस खोलता है; Ctrl + Shift + E ट्रैक चेंजेस चालू/बंद करता है', 'Shift + Enter inserts a new section on a separate file', 'Shift + Enter एक अलग फ़ाइल में नया सेक्शन जोड़ता है', 'F1 runs Mail Merge automatically without a data source', 'F1 बिना डेटा स्रोत के स्वतः मेल मर्ज चलाता है', 'Ctrl + H hides the operating system taskbar permanently', 'Ctrl + H ऑपरेटिंग सिस्टम टास्कबार को स्थायी रूप से छिपाता है'],
  ['MS Word Superscript, Subscript, and Line Spacing Shortcuts', 'एमएस वर्ड सुपरस्क्रिप्ट, सबस्क्रिप्ट और लाइन स्पेसिंग शॉर्टकट', 'Ctrl + Shift + = applies Superscript (x²); Ctrl + = applies Subscript (H₂O); Ctrl + 1 sets single line spacing; Ctrl + 2 sets double line spacing; Ctrl + 5 sets 1.5 line spacing', 'Ctrl + Shift + = सुपरस्क्रिप्ट (x²) लगाता है; Ctrl + = सबस्क्रिप्ट (H₂O) लगाता है; Ctrl + 1 सिंगल स्पेसिंग, Ctrl + 2 डबल स्पेसिंग और Ctrl + 5 से 1.5 लाइन स्पेसिंग होती है', 'Ctrl + 5 deletes five paragraphs at once', 'Ctrl + 5 एक साथ पाँच पैराग्राफ हटाता है', 'Ctrl + = opens the Windows Calculator utility', 'Ctrl + = विंडोज़ कैलकुलेटर खोलता है', 'Ctrl + 2 duplicates the active Word file on disk', 'Ctrl + 2 डिस्क पर सक्रिय वर्ड फ़ाइल की प्रतिलिपि बनाता है'],
  ['MS Excel Cell Referencing (Relative, Absolute, Mixed) and F4 Key', 'एमएस एक्सेल सेल रेफरेंसिंग (रिलेटिव, एब्सोल्यूट, मिक्स्ड) और F4 कुंजी', 'A1 is relative (both column and row adjust on copy); $A$1 is absolute (locked column and row); $A1 or A$1 is mixed; pressing F4 while editing a formula cycles through reference types', 'A1 रिलेटिव है (कॉपी करने पर कॉलम व रो दोनों बदलते हैं); $A$1 एब्सोल्यूट है (दोनों स्थिर); $A1 या A$1 मिक्स्ड है; फॉर्मूला संपादन के समय F4 दबाने से रेफरेंस प्रकार बदलते हैं', '#A#1 is the standard absolute cell reference syntax in Excel', 'एक्सेल में #A#1 मानक एब्सोल्यूट सेल रेफरेंस सिंटैक्स है', '$A$1 automatically deletes the cell value when copied', 'कॉपी करने पर $A$1 सेल का मान स्वतः हटा देता है', 'Relative references cannot be used inside SUM or AVERAGE functions', 'SUM या AVERAGE फ़ंक्शन के भीतर रिलेटिव रेफरेंस का उपयोग नहीं हो सकता'],
  ['MS Excel Lookup & Conditional Aggregation Functions', 'एमएस एक्सेल लुकअप और सशर्त एग्रीगेशन फ़ंक्शन', 'VLOOKUP searches vertically in the leftmost column; INDEX-MATCH and XLOOKUP allow flexible left/right lookups; SUMIFS and COUNTIFS aggregate data across multiple criteria ranges', 'VLOOKUP सबसे बाएँ कॉलम में लंबवत खोजता है; INDEX-MATCH और XLOOKUP बाएँ/दाएँ दोनों ओर लचीली खोज देते हैं; SUMIFS और COUNTIFS एकाधिक शर्तों पर डेटा जोड़ते/गिनते हैं', 'VLOOKUP can only search horizontally across row 1', 'VLOOKUP केवल पहली पंक्ति में क्षैतिज रूप से खोज सकता है', 'COUNTIFS multiplies text strings into hexadecimal numbers', 'COUNTIFS टेक्स्ट स्ट्रिंग्स को हेक्साडेसिमल संख्याओं में गुणा करता है', 'XLOOKUP is used exclusively to format chart border colours', 'XLOOKUP का उपयोग केवल चार्ट बॉर्डर रंग बदलने के लिए होता है'],
  ['MS Excel Standard Error Codes (#DIV/0!, #VALUE!, #NAME?, #REF!, #N/A)', 'एमएस एक्सेल के मानक त्रुटि कोड (#DIV/0!, #VALUE!, #NAME?, #REF!, #N/A)', '#DIV/0! = division by zero; #NAME? = unrecognized function/range name; #REF! = invalid/deleted cell reference; #VALUE! = wrong argument data type; #N/A = lookup value not found; ##### = column too narrow', '#DIV/0! = शून्य से भाग; #NAME? = अमान्य फ़ंक्शन/रेंज नाम; #REF! = हटाया गया/अमान्य सेल संदर्भ; #VALUE! = गलत डेटा प्रकार; #N/A = लुकअप मान नहीं मिला; ##### = कॉलम चौड़ाई कम होना', '#REF! means the computer RAM is completely full', '#REF! का अर्थ है कि कंप्यूटर की RAM पूरी तरह भर चुकी है', '#NAME? prompts the user to enter their Windows login username', '#NAME? उपयोगकर्ता से विंडोज़ लॉगिन नाम दर्ज करने को कहता है', '#DIV/0! indicates that the workbook is password protected', '#DIV/0! दर्शाता है कि वर्कबुक पासवर्ड से सुरक्षित है'],
  ['MS Excel Data Entry & Worksheet Shortcuts', 'एमएस एक्सेल डेटा प्रविष्टि और वर्कशीट शॉर्टकट', 'Alt + = inserts AutoSum; Ctrl + ; inserts current date; Ctrl + Shift + : inserts current time; Shift + F11 inserts a new worksheet; Alt + Enter starts a new line inside the same cell; Ctrl + ` toggles formula display', 'Alt + = ऑटोसम लगाता है; Ctrl + ; वर्तमान तिथि डालता है; Ctrl + Shift + : वर्तमान समय डालता है; Shift + F11 नई वर्कशीट जोड़ता है; Alt + Enter एक ही सेल में नई लाइन शुरू करता है', 'Enter alone starts a new line inside the same cell by default', 'डिफ़ॉल्ट रूप से केवल Enter दबाने से उसी सेल में नई लाइन शुरू होती है', 'Ctrl + ; deletes the active worksheet permanently', 'Ctrl + ; सक्रिय वर्कशीट को स्थायी रूप से हटा देता है', 'Alt + = converts all numbers into Roman numerals', 'Alt + = सभी संख्याओं को रोमन अंकों में बदल देता है'],
  ['MS PowerPoint Slide Show & Presentation Design Shortcuts', 'एमएस पावरपॉइंट स्लाइड शो और प्रेजेंटेशन डिज़ाइन शॉर्टकट', 'F5 starts Slide Show from the first slide; Shift + F5 starts Slide Show from the current slide; Ctrl + M inserts a new slide; Ctrl + D duplicates the selected slide/object; Slide Master controls global fonts, layouts, and logos', 'F5 प्रथम स्लाइड से शो शुरू करता है; Shift + F5 वर्तमान स्लाइड से शो शुरू करता है; Ctrl + M नई स्लाइड जोड़ता है; Ctrl + D स्लाइड/ऑब्जेक्ट डुप्लिकेट करता है; स्लाइड मास्टर वैश्विक लेआउट व लोगो नियंत्रित करता है', 'Ctrl + N inserts a new slide inside the current presentation', 'Ctrl + N वर्तमान प्रेजेंटेशन के भीतर एक नई स्लाइड जोड़ता है (वास्तव में नई फ़ाइल बनाता है)', 'Shift + F5 closes PowerPoint without saving changes', 'Shift + F5 बिना सेव किए पावरपॉइंट बंद कर देता है', 'Slide Transitions animate individual bullet points whereas Animations apply only to entire slides', 'स्लाइड ट्रांज़िशन अलग-अलग बुलेट पॉइंट को एनिमेट करते हैं जबकि एनिमेशन केवल पूरी स्लाइड पर लगते हैं'],
  ['Mail Merge in MS Word and PivotTable in MS Excel', 'एमएस वर्ड में मेल मर्ज और एमएस एक्सेल में पिवट टेबल (PivotTable)', 'Mail Merge combines a main document template with a structured data source (e.g., Excel list) to generate personalized letters/labels; PivotTable dynamically summarizes, groups, and cross-tabulates large datasets', 'मेल मर्ज मुख्य दस्तावेज़ टेम्पलेट को डेटा स्रोत (जैसे एक्सेल सूची) से जोड़कर व्यक्तिगत पत्र/लेबल बनाता है; पिवट टेबल बड़े डेटासेट का गतिशील सारांश और क्रॉस-टैबुलेशन करती है', 'Mail Merge merges two different operating systems into a dual-boot PC', 'मेल मर्ज दो अलग ऑपरेटिंग सिस्टम को डुअल-बूट पीसी में जोड़ता है', 'PivotTable is a 3D animation effect exclusive to PowerPoint', 'पिवट टेबल पावरपॉइंट का एक 3D एनिमेशन प्रभाव है', 'Mail Merge requires writing custom kernel drivers in Assembly language', 'मेल मर्ज के लिए असेंबली भाषा में कर्नेल ड्राइवर लिखना पड़ता है'],
  ['Windows OS & Office Productivity Clipboard and Window Management Shortcuts', 'विंडोज़ ओएस एवं ऑफिस क्लिपबोर्ड तथा विंडो प्रबंधन शॉर्टकट', 'Win + V opens Clipboard History; Ctrl + Z (Undo), Ctrl + Y (Redo); Ctrl + Shift + V / Ctrl + Alt + V (Paste Special); F12 opens the Save As dialog box directly in Word, Excel, and PowerPoint', 'Win + V क्लिपबोर्ड हिस्ट्री खोलता है; Ctrl + Z (पूर्ववत/Undo), Ctrl + Y (पुनः/Redo); Ctrl + Alt + V (पेस्ट स्पेशल); F12 वर्ड, एक्सेल और पावरपॉइंट में सीधे Save As डायलॉग खोलता है', 'F12 formats the hard drive partition in MS Office', 'एमएस ऑफिस में F12 हार्ड ड्राइव विभाजन को फॉर्मेट करता है', 'Ctrl + Z permanently erases the file from the Recycle Bin', 'Ctrl + Z रीसायकल बिन से फ़ाइल को स्थायी रूप से मिटा देता है', 'Win + V launches the BIOS firmware configuration utility', 'Win + V बायोस (BIOS) फर्मवेयर कॉन्फ़िगरेशन खोलता है'],
];

export async function generateEnGaSmCkTopics() {
  const results = [];

  // English (5 missing topics)
  const enTopics = [
    ['EN-GRM-001', generateEnGrm001],
    ['EN-GRM-002', generateEnGrm002],
    ['EN-GRM-003', generateEnGrm003],
    ['EN-VOC-002', generateEnVoc002],
    ['EN-REA-001', generateEnRea001],
  ];
  for (const [code, fn] of enTopics) {
    const qs = fn();
    results.push(await writeTopicQuestions(code, qs));
  }

  // General Awareness (6 missing topics)
  const gaTopics = [
    ['GA-POL-001', 'Indian Polity & Constitution', 'भारतीय राजव्यवस्था एवं संविधान', GA_POL_001_FACTS],
    ['GA-HGE-001', 'Indian History & Geography', 'भारतीय इतिहास एवं भूगोल', GA_HGE_001_FACTS],
    ['GA-ECO-001', 'Indian Economy & Banking Awareness', 'भारतीय अर्थव्यवस्था एवं बैंकिंग जागरूकता', GA_ECO_001_FACTS],
    ['GA-HIS-001', 'Ancient & Medieval Indian History', 'प्राचीन एवं मध्यकालीन भारतीय इतिहास', GA_HIS_001_FACTS],
    ['GA-GEO-001', 'Indian Physical Geography & River Systems', 'भारतीय भौतिक भूगोल एवं नदी तंत्र', GA_GEO_001_FACTS],
    ['GA-STA-001', 'Static GK, National Parks & Heritage', 'स्टैटिक जीके, राष्ट्रीय उद्यान एवं विरासत', GA_STA_001_FACTS],
  ];
  for (const [code, labelEn, labelHi, facts] of gaTopics) {
    const qs = generateGaTopic(code, labelEn, labelHi, facts);
    results.push(await writeTopicQuestions(code, qs));
  }

  // Speed Maths (4 missing topics)
  const smTopics = [
    ['SM-CAL-001', generateSmCal001],
    ['SM-CAL-002', generateSmCal002],
    ['SM-SER-001', generateSmSer001],
    ['SM-ROOT-001', generateSmRoot001],
  ];
  for (const [code, fn] of smTopics) {
    const qs = fn();
    results.push(await writeTopicQuestions(code, qs));
  }

  // Computer Knowledge (2 missing topics)
  const ckTopics = [
    ['CK-NET-001', 'Computer Networking & Cybersecurity', 'कंप्यूटर नेटवर्किंग एवं साइबर सुरक्षा', CK_NET_001_FACTS],
    ['CK-OFF-001', 'MS Office Suite & Productivity Shortcuts', 'एमएस ऑफिस सुइट एवं शॉर्टकट', CK_OFF_001_FACTS],
  ];
  for (const [code, labelEn, labelHi, facts] of ckTopics) {
    const qs = generateGaTopic(code, labelEn, labelHi, facts);
    results.push(await writeTopicQuestions(code, qs));
  }

  return results;
}
