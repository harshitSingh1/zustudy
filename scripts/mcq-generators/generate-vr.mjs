import {
  buildNumericOptions,
  assembleQuestion,
  CONTEXT_FRAMES,
  QUESTION_TAILS,
} from './utils.mjs';

const ANALOGY_PAIRS = [
  ['Thermometer : Temperature', 'थर्मामीटर : तापमान', 'Barometer', 'बैरोमीटर', 'Atmospheric Pressure', 'वायुमंडलीय दाब', ['Humidity', 'Wind Speed', 'Rainfall'], ['आर्द्रता', 'पवन गति', 'वर्षा']],
  ['Cardiologist : Heart', 'हृदयरोग विशेषज्ञ : हृदय', 'Nephrologist', 'नेफ्रोलॉजिस्ट', 'Kidney', 'वृक्क (किडनी)', ['Lungs', 'Liver', 'Brain'], ['फेफड़े', 'यकृत', 'मस्तिष्क']],
  ['Ornithology : Birds', 'पक्षीविज्ञान : पक्षी', 'Entomology', 'कीटविज्ञान', 'Insects', 'कीट', ['Plants', 'Fishes', 'Fossils'], ['पौधे', 'मछलियाँ', 'जीवाश्म']],
  ['Author : Novel', 'लेखक : उपन्यास', 'Choreographer', 'कोरियोग्राफर', 'Ballet Dance', 'नृत्य रचना', ['Sculpture', 'Painting', 'Symphony'], ['मूर्तिकला', 'चित्रकला', 'सिम्फनी']],
  ['Seismograph : Earthquakes', 'सीस्मोग्राफ : भूकंप', 'Anemometer', 'एनीमोमीटर', 'Wind Speed', 'पवन की गति', ['Ocean Depth', 'Solar Radiation', 'Electric Current'], ['समुद्र की गहराई', 'सौर विकिरण', 'विद्युत धारा']],
  ['Botany : Plants', 'वनस्पति विज्ञान : पौधे', 'Mycology', 'कवक विज्ञान', 'Fungi', 'कवक (फंगस)', ['Algae', 'Bacteria', 'Viruses'], ['शैवाल', 'जीवाणु', 'विषाणु']],
  ['Parliament : Great Britain', 'संसद : ग्रेट ब्रिटेन', 'Diet', 'डाइट', 'Japan', 'जापान', ['Germany', 'Russia', 'Norway'], ['जर्मनी', 'रूस', 'नॉर्वे']],
  ['Ammeter : Electric Current', 'अमीटर : विद्युत धारा', 'Voltmeter', 'वोल्टमीटर', 'Potential Difference', 'विभवांतर', ['Resistance', 'Capacitance', 'Inductance'], ['प्रतिरोध', 'धारिता', 'प्रेरकत्व']],
  ['Numismatics : Coins', 'मुद्राशास्त्र : सिक्के', 'Philately', 'फिलाटेली', 'Postage Stamps', 'डाक टिकट', ['Ancient Scripts', 'Maps', 'Rare Books'], ['प्राचीन लिपियाँ', 'मानचित्र', 'दुर्लभ पुस्तकें']],
  ['Odometer : Distance', 'ओडोमीटर : दूरी', 'Hygrometer', 'हाइग्रोमीटर', 'Relative Humidity', 'सापेक्ष आर्द्रता', ['Altitude', 'Sound Intensity', 'Blood Pressure'], ['ऊँचाई', 'ध्वनि तीव्रता', 'रक्तचाप']],
];

export function generateVrTopics() {
  const result = {};

  // 1. VR-VER-001: Analogy & Classification
  result['VR-VER-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    if (idx % 2 === 0) {
      const n = 4 + Math.floor(idx / 2);
      const m = n + 3;
      const k = 2 + (idx % 5);
      const leftVal = n * n + k;
      const ans = m * m + k;
      const opts = buildNumericOptions(ans, [m * m - ans, k, -k, n]);
      return assembleQuestion({
        topicCode: 'VR-VER-001', index: i,
        examCodes: ['SSC_CGL', 'SSC_CHSL', 'RRB_NTPC'],
        questionEn: `${f.en} in the number analogy ${n} : ${leftVal} :: ${m} : ?, both pairs follow the exact same rule x → x² + ${k}. ${t.en}`,
        questionHi: `${f.hi} संख्या सादृश्य ${n} : ${leftVal} :: ${m} : ? में दोनों युग्म समान नियम x → x² + ${k} का पालन करते हैं। ${t.hi}`,
        ...opts,
        explanationEn: `Pattern: first number squared plus ${k}. Since ${n}² + ${k} = ${leftVal}, for ${m} we get ${m}² + ${k} = ${ans}.`,
        explanationHi: `नियम: पहली संख्या का वर्ग + ${k}। चूँकि ${n}² + ${k} = ${leftVal}, इसलिए ${m} के लिए ${m}² + ${k} = ${ans}।`,
      });
    } else {
      const pair = ANALOGY_PAIRS[Math.floor(idx / 2) % ANALOGY_PAIRS.length];
      const stepOffset = Math.floor(idx / 20) + 1;
      return assembleQuestion({
        topicCode: 'VR-VER-001', index: i,
        examCodes: ['SSC_CGL', 'SSC_CHSL', 'RRB_NTPC'],
        questionEn: `${f.en} complete the verbal analogy (Set ${stepOffset}): "${pair[0]}" is related in the same functional way as "${pair[2]} : ?". ${t.en}`,
        questionHi: `${f.hi} शाब्दिक सादृश्य (सेट ${stepOffset}) पूरा करें: जिस प्रकार "${pair[1]}" संबंधित है, उसी प्रकार "${pair[3]} : ?" किससे संबंधित है? ${t.hi}`,
        correctEn: pair[4], correctHi: pair[5],
        distractorsEn: pair[6], distractorsHi: pair[7],
        explanationEn: `Just as ${pair[0]} pairs an instrument/specialist/field with its subject, ${pair[2]} corresponds to ${pair[4]}.`,
        explanationHi: `जिस प्रकार ${pair[1]} का संबंध है, उसी प्रकार ${pair[3]} का सही संबंध ${pair[5]} से है।`,
      });
    }
  });

  // 2. VR-VER-002: Coding-Decoding
  const WORDS = [
    'BANK', 'TRAIN', 'CLOUD', 'SMART', 'LOGIC', 'COURT', 'PLANT', 'GLOBE', 'PRIME', 'DRAFT',
    'FOCUS', 'GRADE', 'INDEX', 'JUDGE', 'LIGHT', 'METAL', 'NOBLE', 'OCEAN', 'PILOT', 'QUEST',
    'RIVER', 'SOLAR', 'TIGER', 'UNITY', 'VALUE', 'WATER', 'YOUTH', 'ZEBRA', 'BRAIN', 'CROWN',
    'DELTA', 'EARTH', 'FLAME', 'GRAIN', 'HEART', 'IMAGE', 'JEWEL', 'KITE', 'LEMON', 'MANGO',
    'NIGHT', 'OLIVE', 'PEARL', 'QUEEN', 'RADIO', 'STONE', 'TOWER', 'URBAN', 'VOICE', 'WHEAT',
  ];
  result['VR-VER-002'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const word = WORDS[idx % WORDS.length];
    const shift = 1 + (idx % 4);
    const alphaSum = [...word].reduce((acc, ch) => acc + (ch.charCodeAt(0) - 64), 0);
    const ans = alphaSum + word.length * shift;
    const opts = buildNumericOptions(ans, [word.length, -shift, 5, -4]);
    return assembleQuestion({
      topicCode: 'VR-VER-002', index: i,
      examCodes: ['SSC_CGL', 'IBPS_PO', 'RRB_NTPC'],
      questionEn: `${f.en} in a numerical cipher, each letter is assigned its English alphabetical position (A=1, B=2, ..., Z=26) plus a constant offset of +${shift} per letter. What is the total numerical code sum for the word "${word}"? ${t.en}`,
      questionHi: `${f.hi} एक संख्यात्मक कूट भाषा में प्रत्येक अक्षर को उसकी अंग्रेजी वर्णमाला स्थिति (A=1, B=2, ..., Z=26) में +${shift} जोड़कर मान दिया जाता है। शब्द "${word}" के सभी अक्षरों का कुल संख्यात्मक योग क्या होगा? ${t.hi}`,
      ...opts,
      explanationEn: `Alphabetical position sum of "${word}" is ${alphaSum}. Adding +${shift} for each of its ${word.length} letters gives ${alphaSum} + ${word.length * shift} = ${ans}.`,
      explanationHi: `"${word}" के अक्षरों के वर्णमाला क्रमांकों का योग ${alphaSum} है। ${word.length} अक्षरों में प्रत्येक के लिए +${shift} जोड़ने पर कुल मान = ${alphaSum} + ${word.length * shift} = ${ans}।`,
    });
  });

  // 3. VR-VER-003: Number & Alphanumeric Series
  result['VR-VER-003'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const start = 5 + idx * 2;
    const step = 3 + (idx % 6);
    const t1 = start;
    const t2 = t1 + step;
    const t3 = t2 + 2 * step;
    const t4 = t3 + 3 * step;
    const ans = t4 + 4 * step;
    const opts = buildNumericOptions(ans, [step, -step, 2 * step, -3]);
    return assembleQuestion({
      topicCode: 'VR-VER-003', index: i,
      examCodes: ['SSC_CGL', 'IBPS_PO', 'RRB_NTPC'],
      questionEn: `${f.en} find the next term in the progressive number series: ${t1}, ${t2}, ${t3}, ${t4}, ? ${t.en}`,
      questionHi: `${f.hi} दी गई संख्या श्रेणी में अगला पद ज्ञात कीजिए: ${t1}, ${t2}, ${t3}, ${t4}, ? ${t.hi}`,
      ...opts,
      explanationEn: `The consecutive differences are +${step}, +${2 * step}, +${3 * step}. Hence the next difference is +${4 * step}, giving ${t4} + ${4 * step} = ${ans}.`,
      explanationHi: `क्रमागत अंतर +${step}, +${2 * step}, +${3 * step} हैं। अतः अगला अंतर +${4 * step} होगा, जिससे ${t4} + ${4 * step} = ${ans} प्राप्त होता है।`,
    });
  });

  // 4. VR-VER-004: Order, Ranking & Position Test
  result['VR-VER-004'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const leftRank = 8 + idx;
    const rightRank = 12 + (idx % 15);
    const ans = leftRank + rightRank - 1;
    const opts = buildNumericOptions(ans, [1, 2, -1, 3]);
    return assembleQuestion({
      topicCode: 'VR-VER-004', index: i,
      examCodes: ['SSC_CGL', 'SSC_CHSL', 'IBPS_PO'],
      questionEn: `${f.en} in a single straight row of candidates, a student is ranked ${leftRank}th from the left end and ${rightRank}th from the right end. How many candidates are standing in the row in total? ${t.en}`,
      questionHi: `${f.hi} अभ्यर्थियों की एक सीधी पंक्ति में एक विद्यार्थी बाएँ छोर से ${leftRank}वें और दाएँ छोर से ${rightRank}वें स्थान पर है। पंक्ति में कुल कितने अभ्यर्थी खड़े हैं? ${t.hi}`,
      ...opts,
      explanationEn: `Total persons in row = (Left rank + Right rank) - 1 = ${leftRank} + ${rightRank} - 1 = ${ans}.`,
      explanationHi: `पंक्ति में कुल व्यक्ति = (बाएँ से स्थान + दाएँ से स्थान) - 1 = ${leftRank} + ${rightRank} - 1 = ${ans}।`,
    });
  });

  // 5. VR-VER-005: Logical Venn Diagrams & Set Relations
  result['VR-VER-005'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const nA = 30 + idx * 2;
    const nB = 25 + idx;
    const both = 10 + (idx % 12);
    const ans = nA + nB - both;
    const opts = buildNumericOptions(ans, [both, -both, 5, -4]);
    return assembleQuestion({
      topicCode: 'VR-VER-005', index: i,
      examCodes: ['SSC_CGL', 'RRB_NTPC', 'IBPS_PO'],
      questionEn: `${f.en} in a group survey using set relations, ${nA} candidates study Quantitative Aptitude, ${nB} study Logical Reasoning, and ${both} study both subjects. How many candidates study at least one of the two subjects? ${t.en}`,
      questionHi: `${f.hi} समुच्चय संबंधों पर आधारित एक समूह सर्वेक्षण में ${nA} अभ्यर्थी मात्रात्मक अभियोग्यता पढ़ते हैं, ${nB} तार्किक अभियोग्यता पढ़ते हैं, और ${both} दोनों विषय पढ़ते हैं। कम-से-कम एक विषय पढ़ने वाले अभ्यर्थियों की कुल संख्या कितनी है? ${t.hi}`,
      ...opts,
      explanationEn: `By the inclusion-exclusion principle, n(A ∪ B) = n(A) + n(B) - n(A ∩ B) = ${nA} + ${nB} - ${both} = ${ans}.`,
      explanationHi: `समुच्चय सूत्र n(A ∪ B) = n(A) + n(B) - n(A ∩ B) से = ${nA} + ${nB} - ${both} = ${ans}।`,
    });
  });

  // 6. VR-LOG-001: Blood Relations & Direction Sense
  result['VR-LOG-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15], [12, 16, 20], [15, 20, 25], [10, 24, 26], [16, 30, 34]];
    const scale = 1 + Math.floor(idx / 10);
    const [dx0, dy0, h0] = triples[idx % triples.length];
    const dx = dx0 * scale, dy = dy0 * scale, ans = h0 * scale;
    const opts = buildNumericOptions(ans, [dx + dy - ans, 3, -2, 6]);
    return assembleQuestion({
      topicCode: 'VR-LOG-001', index: i,
      examCodes: ['SSC_CGL', 'IBPS_PO', 'RRB_NTPC'],
      questionEn: `${f.en} a surveyor walks ${dx} km due East from camp O and then turns 90° left to walk ${dy} km due North to reach point P. What is the shortest straight-line distance (in km) from camp O to point P? ${t.en}`,
      questionHi: `${f.hi} एक सर्वेक्षक शिविर O से पूर्व दिशा में ${dx} किमी चलता है और फिर 90° बाएँ मुड़कर उत्तर दिशा में ${dy} किमी चलकर बिंदु P पर पहुँचता है। शिविर O से बिंदु P की न्यूनतम सीधी दूरी (किमी में) क्या है? ${t.hi}`,
      ...opts,
      explanationEn: `East and North legs are perpendicular, so shortest distance = √(${dx}² + ${dy}²) = ${ans} km.`,
      explanationHi: `पूर्व और उत्तर दिशाएँ परस्पर लंबवत हैं, इसलिए सीधी दूरी = √(${dx}² + ${dy}²) = ${ans} किमी।`,
    });
  });

  // 7. VR-LOG-002: Syllogism & Statement Conclusion
  const SYLLOGISM_ITEMS = [
    ['auditors', 'लेखापरीक्षक', 'graduates', 'स्नातक', 'officers', 'अधिकारी'],
    ['engineers', 'अभियंता', 'researchers', 'शोधकर्ता', 'innovators', 'नवप्रवर्तक'],
    ['poets', 'कवि', 'writers', 'लेखक', 'scholars', 'विद्वान'],
    ['bankers', 'बैंकर', 'analysts', 'विश्लेषक', 'economists', 'अर्थशास्त्री'],
    ['pilots', 'पायलट', 'navigators', 'नेविगेटर', 'instructors', 'प्रशिक्षक'],
    ['doctors', 'चिकित्सक', 'surgeons', 'सर्जन', 'specialists', 'विशेषज्ञ'],
    ['athletes', 'एथलीट', 'sprinters', 'धावक', 'medalists', 'पदक विजेता'],
    ['teachers', 'शिक्षक', 'mentors', 'परामर्शदाता', 'educators', 'शिक्षाविद'],
    ['architects', 'वास्तुकार', 'designers', 'डिज़ाइनर', 'planners', 'योजनाकार'],
    ['lawyers', 'वकील', 'jurists', 'विधिवेत्ता', 'advocates', 'अधिवक्ता'],
  ];
  result['VR-LOG-002'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const [aEn, aHi, bEn, bHi, cEn, cHi] = SYLLOGISM_ITEMS[idx % SYLLOGISM_ITEMS.length];
    const batch = Math.floor(idx / 10) + 1;
    const isUniversal = idx % 2 === 0;
    const correctEn = isUniversal ? 'Both Conclusions I and II logically follow' : 'Only Conclusion I logically follows';
    const correctHi = isUniversal ? 'निष्कर्ष I और II दोनों तार्किक रूप से अनुसरण करते हैं' : 'केवल निष्कर्ष I तार्किक रूप से अनुसरण करता है';
    const distractorsEn = [
      isUniversal ? 'Only Conclusion I logically follows' : 'Both Conclusions I and II logically follow',
      'Only Conclusion II logically follows',
      'Neither Conclusion I nor II follows',
    ];
    const distractorsHi = [
      isUniversal ? 'केवल निष्कर्ष I तार्किक रूप से अनुसरण करता है' : 'निष्कर्ष I और II दोनों तार्किक रूप से अनुसरण करते हैं',
      'केवल निष्कर्ष II तार्किक रूप से अनुसरण करता है',
      'न तो निष्कर्ष I और न ही II अनुसरण करता है',
    ];
    return assembleQuestion({
      topicCode: 'VR-LOG-002', index: i,
      examCodes: ['IBPS_PO', 'SSC_CGL', 'SBI_PO'],
      questionEn: `${f.en} Statements (Set ${batch}): All ${aEn} are ${bEn}. All ${bEn} are ${cEn}. Conclusions: I. All ${aEn} are ${cEn}. II. ${isUniversal ? `Some ${cEn} are ${aEn}` : `All ${cEn} are ${aEn}`}. ${t.en}`,
      questionHi: `${f.hi} कथन (सेट ${batch}): सभी ${aHi}, ${bHi} हैं। सभी ${bHi}, ${cHi} हैं। निष्कर्ष: I. सभी ${aHi}, ${cHi} हैं। II. ${isUniversal ? `कुछ ${cHi}, ${aHi} हैं` : `सभी ${cHi}, ${aHi} हैं`}। ${t.hi}`,
      correctEn, correctHi, distractorsEn, distractorsHi,
      explanationEn: `Since A ⊆ B and B ⊆ C, we definitely have A ⊆ C (Conclusion I follows). ${isUniversal ? 'Also, since all A are C, some C are definitely A (Conclusion II follows).' : 'However, all C need not be A (Conclusion II does not follow).'}`,
      explanationHi: `चूँकि A ⊆ B और B ⊆ C है, इसलिए A ⊆ C निश्चित है (निष्कर्ष I सत्य है)। ${isUniversal ? 'साथ ही कुछ C निश्चित रूप से A हैं (निष्कर्ष II भी सत्य है)।' : 'किंतु सभी C का A होना आवश्यक नहीं है (निष्कर्ष II असत्य है)।'}`,
    });
  });

  // 8. VR-LOG-003: Coded & Mathematical Inequalities
  result['VR-LOG-003'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const v1 = 10 + idx * 2;
    const v2 = v1 + 5;
    const v3 = v2 + 4;
    const strictChain = idx % 2 === 0;
    const correctEn = strictChain ? 'Only Conclusion I (P > S) is definitely true' : 'Either Conclusion I (P > S) or Conclusion II (P = S) is true';
    const correctHi = strictChain ? 'केवल निष्कर्ष I (P > S) निश्चित रूप से सत्य है' : 'या तो निष्कर्ष I (P > S) या निष्कर्ष II (P = S) सत्य है';
    const distractorsEn = [
      strictChain ? 'Only Conclusion II (P < S) is definitely true' : 'Only Conclusion I (P > S) is definitely true',
      'Both Conclusions I and II are simultaneously true',
      'Neither Conclusion I nor II is true',
    ];
    const distractorsHi = [
      strictChain ? 'केवल निष्कर्ष II (P < S) निश्चित रूप से सत्य है' : 'केवल निष्कर्ष I (P > S) निश्चित रूप से सत्य है',
      'निष्कर्ष I और II दोनों एक साथ सत्य हैं',
      'न तो निष्कर्ष I और न ही II सत्य है',
    ];
    return assembleQuestion({
      topicCode: 'VR-LOG-003', index: i,
      examCodes: ['IBPS_PO', 'SBI_PO', 'SSC_CGL'],
      questionEn: `${f.en} given the inequality chain (Case ${v1}-${v2}-${v3}): ${strictChain ? 'P ≥ Q > R ≥ S' : 'P ≥ Q = R ≥ S'}, evaluate Conclusions I (P > S) and II (${strictChain ? 'P < S' : 'P = S'}). ${t.en}`,
      questionHi: `${f.hi} दी गई असमानता श्रृंखला (प्रकरण ${v1}-${v2}-${v3}): ${strictChain ? 'P ≥ Q > R ≥ S' : 'P ≥ Q = R ≥ S'} के आधार पर निष्कर्ष I (P > S) और निष्कर्ष II (${strictChain ? 'P < S' : 'P = S'}) की जाँच करें। ${t.hi}`,
      correctEn, correctHi, distractorsEn, distractorsHi,
      explanationEn: strictChain
        ? `Because Q > R is a strict inequality in P ≥ Q > R ≥ S, we strictly get P > S. Thus only Conclusion I is definitely true.`
        : `From P ≥ Q = R ≥ S we get P ≥ S, which means either P > S or P = S (complementary pair).`,
      explanationHi: strictChain
        ? `P ≥ Q > R ≥ S में Q > R सख्त असमानता है, इसलिए P > S निश्चित रूप से सत्य है।`
        : `P ≥ Q = R ≥ S से P ≥ S प्राप्त होता है, जिसका अर्थ है कि या तो P > S या P = S सत्य है।`,
    });
  });

  // 9. VR-LOG-004: Statement, Assumptions & Course of Action
  result['VR-LOG-004'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const deptNo = 101 + idx;
    const correctEn = 'Only Course of Action I logically follows as a constructive remedy';
    const correctHi = 'केवल कार्यवाही I एक रचनात्मक समाधान के रूप में तार्किक रूप से अनुसरण करती है';
    const distractorsEn = [
      'Only Course of Action II (shutting down the entire service permanently) follows',
      'Neither Course of Action I nor II follows',
      'Both Courses of Action I and II follow simultaneously',
    ];
    const distractorsHi = [
      'केवल कार्यवाही II (संपूर्ण सेवा को स्थायी रूप से बंद करना) अनुसरण करती है',
      'न तो कार्यवाही I और न ही II अनुसरण करती है',
      'कार्यवाही I और II दोनों एक साथ अनुसरण करती हैं',
    ];
    return assembleQuestion({
      topicCode: 'VR-LOG-004', index: i,
      examCodes: ['IBPS_PO', 'SBI_PO', 'SSC_CGL'],
      questionEn: `${f.en} Statement (Notice #${deptNo}): Several commuters reported delays at transit gate #${deptNo} due to ticket scanner calibration drift. Courses of Action: I. Immediately recalibrate the scanners and deploy backup verification staff. II. Permanently close transit gate #${deptNo} for all commuters. ${t.en}`,
      questionHi: `${f.hi} कथन (सूचना #${deptNo}): टिकट स्कैनर में तकनीकी त्रुटि के कारण ट्रांजिट गेट #${deptNo} पर यात्रियों को देरी हुई। कार्यवाहियाँ: I. स्कैनरों को तुरंत पुनः अंशांकित किया जाए और अतिरिक्त सत्यापन स्टाफ तैनात किया जाए। II. ट्रांजिट गेट #${deptNo} को सभी यात्रियों के लिए स्थायी रूप से बंद कर दिया जाए। ${t.hi}`,
      correctEn, correctHi, distractorsEn, distractorsHi,
      explanationEn: `A valid course of action resolves the root operational defect proportionately (Action I), whereas permanently closing the facility (Action II) is an extreme and impractical reaction.`,
      explanationHi: `वैध कार्यवाही मूल समस्या का व्यावहारिक समाधान करती है (कार्यवाही I), जबकि गेट को स्थायी रूप से बंद करना (कार्यवाही II) एक अतिवादी और अव्यावहारिक कदम है।`,
    });
  });

  // 10. VR-PUZ-001: Seating Arrangement & Puzzles
  result['VR-PUZ-001'] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const f = CONTEXT_FRAMES[idx];
    const t = QUESTION_TAILS[idx];
    const nPairs = 3 + (idx % 6);
    const totalPersons = nPairs * 2;
    const seatNo = 1 + (idx % nPairs);
    const ans = seatNo + nPairs;
    const opts = buildNumericOptions(ans, [1, -1, 2, -2]);
    return assembleQuestion({
      topicCode: 'VR-PUZ-001', index: i,
      examCodes: ['IBPS_PO', 'SBI_PO', 'SSC_CGL'],
      questionEn: `${f.en} ${totalPersons} delegates are seated at equal distances around a circular conference table numbered 1 to ${totalPersons} clockwise, facing the centre. Which seat number is diametrically opposite to seat number ${seatNo}? ${t.en}`,
      questionHi: `${f.hi} ${totalPersons} प्रतिनिधि एक वृत्ताकार सम्मेलन मेज के चारों ओर केंद्र की ओर मुख करके घड़ी की दिशा में 1 से ${totalPersons} तक समान दूरी पर बैठे हैं। सीट संख्या ${seatNo} के ठीक सामने (व्यासतः विपरीत) कौन-सी सीट संख्या है? ${t.hi}`,
      ...opts,
      explanationEn: `In an evenly spaced circle of ${totalPersons} seats, the seat opposite to seat k is k + (${totalPersons}/2) = ${seatNo} + ${nPairs} = ${ans}.`,
      explanationHi: `${totalPersons} सीटों की सममित वृत्ताकार व्यवस्था में सीट ${seatNo} के ठीक सामने वाली सीट = ${seatNo} + (${totalPersons}/2) = ${seatNo} + ${nPairs} = ${ans} है।`,
    });
  });

  return result;
}
