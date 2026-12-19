import type { Language } from '@/types/common';

const en = {
  title: 'Memory Math', description: 'Master tables, powers and roots by heart.',
  tagline: 'Build recall, one fact at a time.',
  practice: 'Practice', learn: 'Learn', topic: 'Topic', tables: 'Tables', squares: 'Squares',
  cubes: 'Cubes', squareRoots: 'Square roots', cubeRoots: 'Cube roots',
  range: 'Number range', from: 'From', to: 'To', difficulty: 'Last digit',
  easy: 'Easy', medium: 'Medium', hard: 'Hard',
  rootsHint: 'Range and last digit apply to the answer.',
  tablesHint: 'Choose table numbers. Multipliers run from 1 to 12.',
  powerHint: 'Choose the numbers to raise to a power.',
  invalid: 'Enter whole numbers from 0 to 999, lowest first.',
  empty: 'No matching last digits. Change the range or difficulty.',
  start: 'Start practice', question: 'Question', questions: 'questions',
  wrong: 'Not quite', shown: 'Answer revealed', answer: 'Your answer', next: 'Next', results: 'See results', again: 'Play again',
  retry: 'Retry mistakes', done: 'Round complete', perfect: 'Perfect round!',
  setup: 'Settings', review: 'Missed facts', remove: 'Delete digit', reveal: 'Show answer',
  previous: 'Previous', trick: 'Memory trick', all: 'All last digits',
  tips: {
    tables: 'For ×9, multiply by 10 and subtract the number once.',
    squares: 'Split into tens and units. Add their squares and twice their product.',
    cubes: 'Start with the square you know. Multiply by the same number once more.',
    squareRoots: 'Look for the number that multiplies by itself to make the value under the root. Check by squaring it.',
    cubeRoots: 'For perfect cubes, swap the last digits 2 ↔ 8 or 3 ↔ 7 to get the last digit of the root. Other digits stay the same.',
  },
};

const hi: typeof en = {
  title: 'मेमोरी मैथ', description: 'पहाड़े, घात और मूल याद करें।',
  tagline: 'हर सवाल के साथ याददाश्त बढ़ाएँ।',
  practice: 'अभ्यास', learn: 'सीखें', topic: 'विषय', tables: 'पहाड़े', squares: 'वर्ग',
  cubes: 'घन', squareRoots: 'वर्गमूल', cubeRoots: 'घनमूल',
  range: 'संख्या सीमा', from: 'से', to: 'तक', difficulty: 'अंतिम अंक',
  easy: 'आसान', medium: 'मध्यम', hard: 'कठिन',
  rootsHint: 'सीमा और अंतिम अंक उत्तर पर लागू होते हैं।',
  tablesHint: 'पहाड़े चुनें। गुणक 1 से 12 तक होंगे।',
  powerHint: 'वर्ग या घन के लिए संख्याएँ चुनें।',
  invalid: '0 से 999 तक पूर्ण संख्याएँ डालें, छोटी संख्या पहले।',
  empty: 'अंतिम अंक नहीं मिला। सीमा या कठिनाई बदलें।',
  start: 'अभ्यास शुरू करें', question: 'सवाल', questions: 'सवाल',
  wrong: 'उत्तर गलत है', shown: 'सही उत्तर', answer: 'आपका उत्तर', next: 'अगला', results: 'नतीजे देखें', again: 'फिर खेलें',
  retry: 'गलत सवाल दोहराएँ', done: 'राउंड पूरा हुआ', perfect: 'सभी उत्तर सही!',
  setup: 'सेटिंग्स', review: 'गलत सवाल', remove: 'अंक हटाएँ', reveal: 'उत्तर देखें',
  previous: 'पिछला', trick: 'याद रखने की तरकीब', all: 'सभी अंतिम अंक',
  tips: {
    tables: '9 से गुणा करने के लिए 10 से गुणा करें और संख्या एक बार घटाएँ।',
    squares: 'दहाई और इकाई को अलग करें। दोनों के वर्गों में उनके गुणनफल का दोगुना जोड़ें।',
    cubes: 'पहले वर्ग निकालें। फिर उसी संख्या से एक बार और गुणा करें।',
    squareRoots: 'वह संख्या खोजें जिसका खुद से गुणा करने पर मूल के अंदर की संख्या मिले। वर्ग करके जाँचें।',
    cubeRoots: 'पूर्ण घन के अंतिम अंक में 2 ↔ 8 या 3 ↔ 7 बदलें। बाकी अंक वही रहते हैं। यही घनमूल का अंतिम अंक है।',
  },
};

const hinglish = {
  ...en, description: 'Tables, powers aur roots yaad karo.',
  tagline: 'Har sawaal ke saath recall badhao.', learn: 'Seekho',
  invalid: '0 se 999 tak whole numbers daalo, chhota number pehle.',
  empty: 'Last digit match nahi hua. Range ya difficulty badlo.',
  rootsHint: 'Range aur last digit answer par apply hote hain.',
  start: 'Practice shuru karo', retry: 'Galtiyan dobara try karo',
};

export function memoryCopy(language: Language) {
  return { en, hi, hinglish }[language];
}
