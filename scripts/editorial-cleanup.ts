// Editorial cleanup helper functions


export interface QuestionAuditEntry {
  questionId: string;
  topicCode: string;
  subject: string;
  originalLengthEn: number;
  revisedLengthEn: number;
  unnecessaryWordingDetected: boolean;
  noiseTypesRemoved: string[];
  englishStemChanged: boolean;
  hindiStemChanged: boolean;
  explanationPolished: boolean;
  answerCorrectnessRechecked: boolean;
  passedFinalValidation: boolean;
  editorialIssues: string[];
}

export interface EditorialAuditSummary {
  totalQuestionsScanned: number;
  questionsAlreadyConcise: number;
  questionsPolished: number;
  questionsWithExplanationPolished: number;
  questionsRequiringSubstantiveCorrection: number;
  questionsFlaggedForManualReview: number;
  averageQuestionLengthReductionChars: number;
  averageQuestionLengthReductionPercent: number;
  duplicateQuestionIds: number;
  invalidAnswerRecords: number;
}

// English noise patterns
const EN_INTRO_PREFIXES = [
  /^(?:A\s+harbour\s+cargo\s+handling\s+summary\s+states|A\s+steel\s+rolling\s+mill\s+inspection\s+note\s+says|A\s+retail\s+store\s+billing\s+log\s+notes\s+that|A\s+textile\s+cooperative\s+society\s+record\s+reveals|A\s+highway\s+engineering\s+survey\s+states\s+that|A\s+wind\s+turbine\s+performance\s+table\s+indicates\s+that|An\s+analyst\s+at\s+a\s+logistics\s+firm\s+observed\s+that|A\s+district\s+agriculture\s+bulletin\s+notes\s+that|A\s+metro\s+rail\s+operations\s+chart\s+shows\s+that|A\s+cold-storage\s+dispatch\s+register\s+indicates\s+that|A\s+telecom\s+tower\s+maintenance\s+(?:log|report)\s+(?:mentions\s+that|found\s+that)|A\s+cement\s+factory\s+dispatch\s+sheet\s+recorded\s+that)[\s,:;—–-]*/i,
  /^(?:In\s+a\s+state\s+secretariat\s+clerk\s+examination|In\s+a\s+dairy\s+processing\s+plant\s+logbook|During\s+a\s+railway\s+recruitment\s+mock\s+test|While\s+checking\s+a\s+water\s+treatment\s+plant\s+meter|In\s+a\s+scholarship\s+screening\s+paper|While\s+reviewing\s+a\s+municipal\s+budget\s+sheet|While\s+planning\s+an\s+irrigation\s+canal\s+layout|In\s+a\s+regional\s+banking\s+assessment|When\s+calibrating\s+a\s+laboratory\s+instrument|While\s+auditing\s+a\s+hospital\s+supply\s+chain|While\s+inspecting\s+a\s+freight\s+terminal\s+schedule|For\s+an\s+annual\s+audit\s+calculation|In\s+a\s+warehouse\s+inventory\s+verification|In\s+an\s+insurance\s+actuarial\s+worksheet|During\s+a\s+treasury\s+officer\s+training\s+exercise|In\s+a\s+botanical\s+garden\s+survey\s+dataset|In\s+a\s+grain\s+procurement\s+ledger|While\s+balancing\s+a\s+cooperative\s+credit\s+account|During\s+a\s+postal\s+circle\s+departmental\s+exam|While\s+estimating\s+printing\s+press\s+production|During\s+a\s+civil\s+services\s+aptitude\s+drill|In\s+an\s+income\s+tax\s+inspector\s+practice\s+paper|During\s+a\s+statistical\s+investigator\s+test|While\s+verifying\s+an\s+export\s+consignment\s+manifest|During\s+an\s+excise\s+inspector\s+quantitative\s+drill|In\s+a\s+food\s+corporation\s+storage\s+ledger|While\s+compiling\s+a\s+census\s+enumeration\s+sample|In\s+a\s+central\s+armed\s+police\s+aptitude\s+paper|In\s+a\s+public\s+sector\s+undertaking\s+screening|While\s+reviewing\s+a\s+rural\s+electrification\s+chart|In\s+a\s+customs\s+valuation\s+computation|During\s+a\s+defence\s+accounts\s+audition\s+problem|While\s+analyzing\s+a\s+railway\s+signalling\s+log|During\s+a\s+reserve\s+bank\s+grade-B\s+preliminary\s+test|During\s+a\s+reserve\s+bank\s+grade-[A-Za-z0-9\s-]+|In\s+a\s+solar\s+plant\s+output\s+report|In\s+a\s+nationalized\s+bank\s+probationary\s+test|In\s+a\s+competitive\s+examination\s+scenario)[\s,:;—–-]*/i,
];

const EN_VERIFICATION_TAG = /\([A-Za-z0-9&/,\s—–-]+Verification\s*#\d+-\d+\)[\s,:;—–-]*/gi;

const EN_REVIEW_CYCLE_TAG = /\s*\(\s*(?:during\s+(?:the\s+)?(?:quarterly|annual|monthly)\s+(?:departmental|performance|administrative)\s+(?:review|evaluation|verification)\s+cycle|under\s+ideal\s+frictionless\s+and\s+lossless\s+assumptions|for\s+the\s+current\s+financial\s+accounting\s+period)\s*\)\.?/gi;

const EN_SUFFIX_INSTRUCTIONS = [
  /\s*(?:What\s+number\s+correctly\s+completes\s+this\s+calculation\??|Choose\s+the\s+option\s+that\s+gives\s+the\s+exact\s+measure\.?|What\s+value\s+satisfies\s+the\s+stated\s+condition\??|Mark\s+the\s+option\s+that\s+equals\s+the\s+solution\.?|Extract\s+the\s+correct\s+numerical\s+answer\.?|Identify\s+the\s+unique\s+value\s+that\s+holds\s+true\.?|What\s+is\s+the\s+resulting\s+quantity\s+in\s+this\s+case\??|Identify\s+the\s+correct\s+calculated\s+measure\.?|Solve\s+step\s+by\s+step\s+to\s+find\s+the\s+answer\.?|Which\s+choice\s+matches\s+the\s+derived\s+result\??|Compute\s+the\s+final\s+mathematical\s+outcome\.?|Determine\s+the\s+exact\s+numerical\s+result\.?|Confirm\s+the\s+accurate\s+value\s+by\s+direct\s+computation\.?|Verify\s+the\s+relation\s+and\s+find\s+the\s+unknown\.?|What\s+is\s+the\s+verified\s+value\s+for\s+this\s+item\??|Specify\s+the\s+accurate\s+outcome\s+without\s+rounding\.?|State\s+the\s+precise\s+result\s+after\s+simplification\.?|Deduce\s+the\s+exact\s+figure\s+required\s+here\.?|Pinpoint\s+the\s+valid\s+solution\s+from\s+the\s+list\.?|Select\s+the\s+valid\s+numerical\s+output\s+below\.?|Find\s+out\s+the\s+exact\s+quantity\s+indicated\.?|Find\s+the\s+required\s+value\s+from\s+the\s+given\s+choices\.?|Calculate\s+the\s+correct\s+answer\s+carefully\.?|Work\s+through\s+the\s+data\s+to\s+find\s+the\s+result\.?|Establish\s+the\s+correct\s+value\s+using\s+standard\s+rules\.?|Calculate\s+the\s+unknown\s+quantity\s+accurately\.?|Resolve\s+the\s+expression\s+to\s+its\s+final\s+value\.?|Work\s+out\s+the\s+precise\s+magnitude\s+asked\.?|Ascertain\s+the\s+correct\s+quantitative\s+answer\.?|Apply\s+the\s+relevant\s+formula\s+to\s+get\s+the\s+answer\.?|Determine\s+which\s+of\s+the\s+four\s+choices\s+is\s+accurate\.?|Deduce\s+the\s+accurate\s+figure\s+from\s+the\s+statement\.?|Evaluate\s+and\s+choose\s+the\s+right\s+alternative\.?|Select\s+the\s+appropriate\s+option\s+from\s+the\s+choices\s+given\s+below\.?|Choose\s+the\s+correct\s+alternative\s+from\s+the\s+given\s+options\.?)$/i,
];

// Hindi noise patterns
const HI_INTRO_PREFIXES = [
  /^(?:बंदरगाह\s+कार्गो\s+हैंडलिंग\s+सारांश\s+बताता\s+है|स्टील\s+रोलिंग\s+मिल\s+निरीक्षण\s+नोट\s+कहता\s+है|खुदरा\s+स्टोर\s+के\s+बिलिंग\s+लॉग\s+के\s+अनुसार|एक\s+कपड़ा\s+सहकारी\s+समिति\s+के\s+रिकॉर्ड\s+से\s+पता\s+चलता\s+है\s+कि|राजमार्ग\s+इंजीनियरिंग\s+सर्वेक्षण\s+में\s+कहा\s+गया\s+है\s+कि|पवन\s+टरबाइन\s+प्रदर्शन\s+तालिका\s+से\s+पता\s+चलता\s+है\s+कि|लॉजिस्टिक्स\s+फर्म\s+के\s+एक\s+विश्लेषक\s+ने\s+देखा\s+कि|जिला\s+कृषि\s+बुलेटिन\s+में\s+दर्ज\s+है\s+कि|मेट्रो\s+रेल\s+संचालन\s+चार्ट\s+दर्शाता\s+है\s+कि|कोल्ड-स्टोरेज\s+डिस्पैच\s+रजिस्टर\s+दिखाता\s+है\s+कि|टेलीकॉम\s+टावर\s+रखरखाव\s+रिपोर्ट\s+में\s+पाया\s+गया\s+कि|सीमेंट\s+कारखाने\s+की\s+डिस्पैच\s+शीट\s+में\s+दर्ज\s+है(?:\s+कि)?)[\s,:;—–-]*/i,
  /^(?:राज्य\s+सचिवालय\s+क्लर्क\s+परीक्षा\s+में|डेयरी\s+प्रसंस्करण\s+संयंत्र\s+की\s+लॉगबुक\s+में|रेलवे\s+भर्ती\s+मॉक\s+परीक्षा\s+के\s+दौरान|जल\s+उपचार\s+संयंत्र\s+मीटर\s+की\s+जांच\s+करते\s+समय|छात्रवृत्ति\s+चयन\s+प्रश्नपत्र\s+में|नगरपालिका\s+बजट\s+पत्रक\s+की\s+समीक्षा\s+करते\s+समय|सिंचाई\s+नहर\s+लेआउट\s+की\s+योजना\s+बनाते\s+समय|एक\s+क्षेत्रीय\s+बैंकिंग\s+मूल्यांकन\s+में|प्रयोगशाला\s+उपकरण\s+को\s+अंशांकित\s+करते\s+समय|अस्पताल\s+आपूर्ति\s+श्रृंखला\s+का\s+ऑडिट\s+करते\s+समय|माल\s+टर्मिनल\s+समय-सारणी\s+का\s+निरीक्षण\s+करते\s+समय|वार्षिक\s+ऑडिट\s+गणना\s+के\s+लिए|गोदाम\s+इन्वेंट्री\s+सत्यापन\s+में|बीमा\s+एक्चुरियल\s+वर्कशीट\s+में|कोषागार\s+अधिकारी\s+प्रशिक्षण\s+अभ्यास\s+के\s+दौरान|वनस्पति\s+उद्यान\s+सर्वेक्षण\s+डेटासेट\s+में|अनाज\s+खरीद\s+खाता-बही\s+में|सहकारी\s+ऋण\s+खाते\s+का\s+संतुलन\s+बनाते\s+समय|डाक\s+सर्कल\s+विभागीय\s+परीक्षा\s+के\s+दौरान|प्रिंटिंग\s+प्रेस\s+उत्पादन\s+का\s+अनुमान\s+लगाते\s+समय|सिविल\s+सेवा\s+एप्टीट्यूड\s+अभ्यास\s+के\s+दौरान|आयकर\s+निरीक्षक\s+अभ्यास\s+प्रश्नपत्र\s+में|सांख्यिकीय\s+अन्वेषक\s+परीक्षा\s+के\s+दौरान|निर्यात\s+खेप\s+मैनिफेस्ट\s+का\s+सत्यापन\s+करते\s+समय|आबकारी\s+निरीक्षक\s+मात्रात्मक\s+अभ्यास\s+के\s+दौरान|भारतीय\s+खाद्य\s+निगम\s+के\s+भंडारण\s+खाता-बही\s+में|खाद्य\s+निगम\s+भंडारण\s+खाता-बही\s+में|जनगणना\s+नमूने\s+का\s+संकलन\s+करते\s+समय|केंद्रीय\s+सशस्त्र\s+पुलिस\s+एप्टीट्यूड\s+प्रश्नपत्र\s+में|सार्वजनिक\s+क्षेत्र\s+के\s+उपक्रम\s+की\s+स्क्रीनिंग\s+में|सार्वजनिक\s+क्षेत्र\s+उपक्रम\s+\(PSU\)\s+चयन\s+परीक्षा\s+में|ग्रामीण\s+विद्युतीकरण\s+चार्ट\s+की\s+समीक्षा\s+करते\s+समय|सीमा\s+शुल्क\s+मूल्यांकन\s+गणना\s+में|रक्षा\s+लेखा\s+परीक्षा\s+अभ्यास\s+प्रश्न\s+के\s+दौरान|रेलवे\s+सिग्नलिंग\s+लॉग\s+का\s+विश्लेषण\s+करते\s+समय|रिज़र्व\s+बैंक\s+ग्रेड-बी\s+मॉक\s+सत्र\s+के\s+दौरान|सौर\s+संयंत्र\s+उत्पादन\s+रिपोर्ट\s+में|राष्ट्रीयकृत\s+बैंक\s+प्रोबेशनरी\s+परीक्षा\s+में|एक\s+प्रतियोगी\s+परीक्षा\s+परिदृश्य\s+में)[\s,:;—–-]*/i,
];

const HI_VERIFICATION_TAG = /\([^)]*सत्यापन\s*#\d+-\d+\)[\s,:;—–-]*/gi;

const HI_REVIEW_CYCLE_TAG = /\s*\(\s*(?:त्रैमासिक\s+विभागीय\s+समीक्षा\s+चक्र\s+के\s+दौरान|वर्तमान\s+वित्तीय\s+लेखा\s+अवधि\s+के\s+लिए|आदर्श\s+घर्षणहीन\s+तथा\s+हानिरहित\s+मान्यताओं\s+के\s+तहत)\s*\)[।.]?/gi;

const HI_SUFFIX_INSTRUCTIONS = [
  /\s*(?:कौन-सी\s+संख्या\s+इस\s+गणना\s+को\s+सही\s+ढंग\s+से\s+पूरा\s+करती\s+है\??|वह\s+विकल्प\s+चुनें\s+जो\s+सटीक\s+माप\s+देता\s+है[।.]?|कौन-सा\s+मान\s+दी\s+गई\s+शर्त\s+को\s+संतुष्ट\s+करता\s+है\??|उस\s+विकल्प\s+को\s+चिह्नित\s+करें\s+जो\s+हल\s+के\s+बराबर\s+है[।.]?|सही\s+संख्यात्मक\s+उत्तर\s+निकालिए[।.]?|उस\s+अद्वितीय\s+मान\s+की\s+पहचान\s+करें\s+जो\s+सत्य\s+है[।.]?|इस\s+स्थिति\s+में\s+परिणामी\s+मात्रा\s+क्या\s+होगी\??|सही\s+परिकलित\s+माप\s+की\s+पहचान\s+करें[।.]?|उत्तर\s+पाने\s+के\s+लिए\s+चरणबद्ध\s+रूप\s+से\s+हल\s+करें[।.]?|कौन-सा\s+विकल्प\s+व्युत्पन्न\s+परिणाम\s+से\s+मेल\s+खाता\s+है\??|अंतिम\s+गणितीय\s+परिणाम\s+की\s+गणना\s+कीजिए[।.]?|सटीक\s+संख्यात्मक\s+परिणाम\s+निर्धारित\s+करें[।.]?|प्रत्यक्ष\s+गणना\s+द्वारा\s+सटीक\s+मान\s+की\s+पुष्टि\s+करें[।.]?|संबंध\s+को\s+सत्यापित\s+करें\s+और\s+अज्ञात\s+मान\s+खोजें[।.]?|इस\s+प्रश्न\s+के\s+लिए\s+सत्यापित\s+मान\s+क्या\s+है\??|बिना\s+पूर्णांकन\s+के\s+सटीक\s+परिणाम\s+निर्दिष्ट\s+करें[।.]?|सरलीकरण\s+के\s+बाद\s+सटीक\s+परिणाम\s+बताएँ[।.]?|यहाँ\s+आवश्यक\s+सटीक\s+संख्या\s+का\s+निष्कर्ष\s+निकालें[।.]?|सूची\s+में\s+से\s+वैध\s+हल\s+चिह्नित\s+करें[।.]?|नीचे\s+दिए\s+गए\s+वैध\s+संख्यात्मक\s+परिणाम\s+का\s+चयन\s+करें[।.]?|इंगित\s+की\s+गई\s+सटीक\s+मात्रा\s+का\s+पता\s+लगाएँ[।.]?|दिए\s+गए\s+विकल्पों\s+में\s+से\s+अभीष्ट\s+मान\s+ज्ञात\s+कीजिए[।.]?|सावधानीपूर्वक\s+सही\s+उत्तर\s+की\s+गणना\s+करें[।.]?|परिणाम\s+प्राप्त\s+करने\s+के\s+लिए\s+आँकड़ों\s+को\s+हल\s+करें[।.]?|मानक\s+नियमों\s+का\s+उपयोग\s+करके\s+सही\s+मान\s+स्थापित\s+करें[।.]?|अज्ञात\s+मात्रा\s+की\s+सटीक\s+गणना\s+करें[।.]?|व्यंजक\s+को\s+उसके\s+अंतिम\s+मान\s+तक\s+हल\s+करें[।.]?|पूछे\s+गए\s+सटीक\s+परिमाण\s+की\s+गणना\s+करें[।.]?|सही\s+मात्रात्मक\s+उत्तर\s+सुनिश्चित\s+करें[।.]?|उत्तर\s+प्राप्त\s+करने\s+के\s+लिए\s+प्रासंगिक\s+सूत्र\s+लागू\s+करें[।.]?|कथन\s+से\s+सटीक\s+संख्या\s+ज्ञात\s+कीजिए[।.]?|मूल्यांकन\s+करें\s+और\s+सही\s+विकल्प\s+चुनें[।.]?|दिए\s+गए\s+विकल्पों\s+में\s+से\s+सही\s+विकल्प\s+का\s+चयन\s+कीजिए[।.]?|दिए\s+गए\s+विकल्पों\s+में\s+से\s+उपयुक्त\s+विकल्प\s+चुनें[।.]?)$/i,
];

export function polishEnglishQuestion(stem: string): { polished: string; noiseTypes: string[] } {
  let text = stem.trim();
  const noiseTypes: string[] = [];

  // 1. Remove introductory scenario preambles in a loop (handling chained prefixes)
  let loopIntro = true;
  while (loopIntro) {
    loopIntro = false;
    for (const pat of EN_INTRO_PREFIXES) {
      if (pat.test(text)) {
        text = text.replace(pat, '').trim();
        noiseTypes.push('artificial_scenario_prefix');
        loopIntro = true;
      }
    }
  }

  // 2. Remove verification tags (e.g. "(Indian Physical Geography Verification #1-1): ")
  if (EN_VERIFICATION_TAG.test(text)) {
    text = text.replace(EN_VERIFICATION_TAG, '').trim();
    noiseTypes.push('verification_tag');
  }

  // 3. Remove review cycle parentheses
  if (EN_REVIEW_CYCLE_TAG.test(text)) {
    text = text.replace(EN_REVIEW_CYCLE_TAG, '').trim();
    noiseTypes.push('review_cycle_clause');
  }

  // 4. Clean brackets enclosing topic names or entities: "[Chilika Lake ...]" -> "Chilika Lake ..."
  if (/\[[^\]]+\]/.test(text)) {
    text = text.replace(/\[([^\]]+)\]/g, '$1').trim();
    noiseTypes.push('artificial_bracketed_entity');
  }

  // 5. Speed Maths & rapid calculation boilerplate
  if (/Apply fraction-to-percentage rapid splits to compute:\s*/i.test(text)) {
    text = text.replace(/Apply fraction-to-percentage rapid splits to compute:\s*/i, 'Solve the following: ').trim();
    noiseTypes.push('rapid_split_boilerplate');
  }
  if (/Using rapid mental calculation,\s*(?:evaluate\s+the\s+exact\s+value\s+of|compute)\s*/i.test(text)) {
    text = text.replace(/Using rapid mental calculation,\s*(?:evaluate\s+the\s+exact\s+value\s+of|compute)\s*/i, 'Evaluate the value of ').trim();
    noiseTypes.push('rapid_calc_boilerplate');
  }
  if (/Apply standard mathematical rules to solve the following:\s*/i.test(text)) {
    text = text.replace(/Apply standard mathematical rules to solve the following:\s*/i, 'Solve the following: ').trim();
    noiseTypes.push('generic_rule_instruction');
  }

  // Remove redundant fraction hint immediately after percentage: "22.22% (2/9)" -> "22.22%"
  if (/\d+(?:\.\d+)?%\s*\(\d+\/\d+\)/.test(text)) {
    text = text.replace(/(\d+(?:\.\d+)?%)\s*\(\d+\/\d+\)/g, '$1');
    noiseTypes.push('parenthetical_fraction_hint');
  }

  // 6. Rewrite awkward / stretched phrasing
  if (/which of the following statements or constitutional\/factual provisions is accurately matched\??/i.test(text)) {
    text = text.replace(/which of the following statements or constitutional\/factual provisions is accurately matched\??/i, 'which of the following statements is correct?');
    noiseTypes.push('awkward_statement_phrasing');
  } else if (/which of the following statements or constitutional\/factual provisions is correctly matched\??/i.test(text)) {
    text = text.replace(/which of the following statements or constitutional\/factual provisions is correctly matched\??/i, 'which of the following statements is correct?');
    noiseTypes.push('awkward_statement_phrasing');
  } else if (/which of the following statements or factual provisions is accurately matched\??/i.test(text)) {
    text = text.replace(/which of the following statements or factual provisions is accurately matched\??/i, 'which of the following statements is correct?');
    noiseTypes.push('awkward_statement_phrasing');
  }

  // 7. Remove repetitive / redundant instruction suffixes
  let loopSuffix = true;
  while (loopSuffix) {
    loopSuffix = false;
    for (const pat of EN_SUFFIX_INSTRUCTIONS) {
      if (pat.test(text)) {
        text = text.replace(pat, '').trim();
        noiseTypes.push('redundant_instruction_suffix');
        loopSuffix = true;
      }
    }
  }

  // Ensure initial letter is capitalized
  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Ensure proper trailing punctuation if missing
  if (text.length > 0 && !/[.?!]$/.test(text)) {
    text += text.includes('?') || /^Which|What|How|Where|When|Who|Whom|Whose|Why/i.test(text) ? '?' : '.';
  }

  return { polished: text, noiseTypes: Array.from(new Set(noiseTypes)) };
}

export function polishHindiQuestion(stem: string): { polished: string; noiseTypes: string[] } {
  let text = stem.trim();
  const noiseTypes: string[] = [];

  // 1. Remove introductory scenario preambles in a loop
  let loopIntro = true;
  while (loopIntro) {
    loopIntro = false;
    for (const pat of HI_INTRO_PREFIXES) {
      if (pat.test(text)) {
        text = text.replace(pat, '').trim();
        noiseTypes.push('artificial_scenario_prefix');
        loopIntro = true;
      }
    }
  }

  // 2. Remove verification tags (e.g. "(भारतीय भौतिक भूगोल सत्यापन #1-1): ")
  if (HI_VERIFICATION_TAG.test(text)) {
    text = text.replace(HI_VERIFICATION_TAG, '').trim();
    noiseTypes.push('verification_tag');
  }

  // 3. Remove review cycle parentheses
  if (HI_REVIEW_CYCLE_TAG.test(text)) {
    text = text.replace(HI_REVIEW_CYCLE_TAG, '').trim();
    noiseTypes.push('review_cycle_clause');
  }

  // 4. Clean brackets
  if (/\[[^\]]+\]/.test(text)) {
    text = text.replace(/\[([^\]]+)\]/g, '$1').trim();
    noiseTypes.push('artificial_bracketed_entity');
  }

  // 5. Rapid calculation boilerplate
  if (/भिन्न से प्रतिशत त्वरित विभाजन लागू करते हुए गणना करें:\s*/i.test(text)) {
    text = text.replace(/भिन्न से प्रतिशत त्वरित विभाजन लागू करते हुए गणना करें:\s*/i, 'निम्नलिखित को हल करें: ').trim();
    noiseTypes.push('rapid_split_boilerplate');
  }
  if (/तीव्र मानसिक गणना का प्रयोग करते हुए\s*/i.test(text)) {
    text = text.replace(/तीव्र मानसिक गणना का प्रयोग करते हुए\s*/i, 'मान ज्ञात कीजिए: ').trim();
    noiseTypes.push('rapid_calc_boilerplate');
  }

  // Remove redundant fraction hint in parentheses
  if (/\d+(?:\.\d+)?%\s*\(\d+\/\d+\)/.test(text)) {
    text = text.replace(/(\d+(?:\.\d+)?%)\s*\(\d+\/\d+\)/g, '$1');
    noiseTypes.push('parenthetical_fraction_hint');
  }

  // 6. Rewrite awkward phrasing in Hindi
  if (/निम्नलिखित में से कौन-सा संवैधानिक\/तथ्यात्मक विवरण पूर्णतः सही सुमेलित है\??/i.test(text)) {
    text = text.replace(/निम्नलिखित में से कौन-सा संवैधानिक\/तथ्यात्मक विवरण पूर्णतः सही सुमेलित है\??/i, 'निम्नलिखित में से कौन-सा विवरण सही सुमेलित है?');
    noiseTypes.push('awkward_statement_phrasing');
  } else if (/निम्नलिखित में से कौन-सा कथन या संवैधानिक\/तथ्यात्मक प्रावधान सटीक रूप से सुमेलित है\??/i.test(text)) {
    text = text.replace(/निम्नलिखित में से कौन-सा कथन या संवैधानिक\/तथ्यात्मक प्रावधान सटीक रूप से सुमेलित है\??/i, 'निम्नलिखित में से कौन-सा कथन सही सुमेलित है?');
    noiseTypes.push('awkward_statement_phrasing');
  }

  // 7. Remove instruction suffixes in Hindi
  let loopSuffix = true;
  while (loopSuffix) {
    loopSuffix = false;
    for (const pat of HI_SUFFIX_INSTRUCTIONS) {
      if (pat.test(text)) {
        text = text.replace(pat, '').trim();
        noiseTypes.push('redundant_instruction_suffix');
        loopSuffix = true;
      }
    }
  }

  // Clean double colons or comma-colons left over:
  text = text.replace(/^[,:;\s]+/, '').replace(/[,:;\s]+$/, '').trim();

  // Ensure trailing punctuation
  if (text.length > 0 && !/[।?!]$/.test(text)) {
    text += text.includes('?') || /क्या|क्यों|कहाँ|कब|किस|कौन/i.test(text) ? '?' : '।';
  }

  return { polished: text, noiseTypes: Array.from(new Set(noiseTypes)) };
}

export function polishEnglishExplanation(exp: string): { polished: string; changed: boolean } {
  let text = exp.trim();
  const original = text;

  // 1. Remove Authoritative Fact prefix
  if (/^Authoritative Fact \([^)]+\):\s*(?:Regarding\s+[^,:]+,\s*the\s+verified\s+factual\s+provision\s+is:\s*)?/i.test(text)) {
    text = text.replace(/^Authoritative Fact \([^)]+\):\s*(?:Regarding\s+[^,:]+,\s*the\s+verified\s+factual\s+provision\s+is:\s*)?/i, '').trim();
  } else if (/^Authoritative Fact:\s*/i.test(text)) {
    text = text.replace(/^Authoritative Fact:\s*/i, '').trim();
  }

  // 2. Remove review cycle notes
  if (EN_REVIEW_CYCLE_TAG.test(text)) {
    text = text.replace(EN_REVIEW_CYCLE_TAG, '').trim();
  }

  // Capitalize initial letter
  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  return { polished: text, changed: text !== original };
}

export function polishHindiExplanation(exp: string): { polished: string; changed: boolean } {
  let text = exp.trim();
  const original = text;

  // 1. Remove प्रामाणिक तथ्य prefix
  if (/^प्रामाणिक तथ्य \([^)]+\):\s*(?:[^:।]+के\s+संबंध\s+में\s+सत्यापित\s+तथ्यात्मक\s+प्रावधान\s+है:\s*)?/i.test(text)) {
    text = text.replace(/^प्रामाणिक तथ्य \([^)]+\):\s*(?:[^:।]+के\s+संबंध\s+में\s+सत्यापित\s+तथ्यात्मक\s+प्रावधान\s+है:\s*)?/i, '').trim();
  } else if (/^प्रामाणिक तथ्य:\s*/i.test(text)) {
    text = text.replace(/^प्रामाणिक तथ्य:\s*/i, '').trim();
  }

  // 2. Remove review cycle notes
  if (HI_REVIEW_CYCLE_TAG.test(text)) {
    text = text.replace(HI_REVIEW_CYCLE_TAG, '').trim();
  }

  return { polished: text, changed: text !== original };
}
