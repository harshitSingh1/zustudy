import type { Language } from '@/types/common';

const en = {
  title: 'Memory Math', description: 'Master tables, powers and roots by heart.',
  tagline: 'Build recall, one fact at a time.',
  practice: 'Practice', learn: 'Learn', topic: 'Topic', tables: 'Tables', squares: 'Squares',
  cubes: 'Cubes', squareRoots: 'Square roots', cubeRoots: 'Cube roots',
  range: 'Number range', from: 'From', to: 'To', difficulty: 'Last digit',
  easy: 'Easy', medium: 'Medium', hard: 'Hard',
  rootsHint: 'Range and last digit apply to the answer.',
  tablesHint: 'Choose the tables to practise. Multipliers run from 1 to 10.',
  multiplier: 'Multiplier’s last digit', multiplierDigits: 'Digits · 0 means ×10',
  noMultiplier: 'Select at least one multiplier digit.',
  powerHint: 'Choose the numbers to raise to a power.',
  invalid: 'Enter whole numbers from 0 to 999, lowest first.',
  empty: 'No matching last digits. Change the range or difficulty.',
  quantity: 'Questions', invalidCount: 'Enter a whole number of questions starting at 1.',
  start: 'Start practice', question: 'Question', questions: 'questions',
  wrong: 'Not quite', shown: 'Answer revealed', answer: 'Your answer', next: 'Next', again: 'Play again',
  retry: 'Retry mistakes', done: 'Round complete', perfect: 'Perfect round!',
  setup: 'Settings', review: 'Question breakdown', remove: 'Delete digit', reveal: 'Show answer',
  previous: 'Previous', trick: 'Mental maths tricks', custom: 'Custom', all: 'All', none: 'Clear',
  select: 'Choose last digits', total: 'Total time', elapsed: 'Time', format: 'Answer format',
  mcq: 'MCQ', input: 'Number input', seconds: 's',

};

const hi: typeof en = {
  title: 'मेमोरी मैथ', description: 'पहाड़े, घात और मूल याद करें।',
  tagline: 'हर सवाल के साथ याददाश्त बढ़ाएँ।',
  practice: 'अभ्यास', learn: 'सीखें', topic: 'विषय', tables: 'पहाड़े', squares: 'वर्ग',
  cubes: 'घन', squareRoots: 'वर्गमूल', cubeRoots: 'घनमूल',
  range: 'संख्या सीमा', from: 'से', to: 'तक', difficulty: 'अंतिम अंक',
  easy: 'आसान', medium: 'मध्यम', hard: 'कठिन',
  rootsHint: 'सीमा और अंतिम अंक उत्तर पर लागू होते हैं।',
  tablesHint: 'पहाड़े चुनें। गुणक 1 से 10 तक होंगे।',
  multiplier: 'गुणक का अंतिम अंक', multiplierDigits: 'अंक · 0 का मतलब ×10',
  noMultiplier: 'गुणक का कम से कम एक अंक चुनें।',
  powerHint: 'वर्ग या घन के लिए संख्याएँ चुनें।',
  invalid: '0 से 999 तक पूर्ण संख्याएँ डालें, छोटी संख्या पहले।',
  empty: 'अंतिम अंक नहीं मिला। सीमा या कठिनाई बदलें।',
  quantity: 'सवालों की संख्या', invalidCount: 'सवालों की संख्या 1 या उससे अधिक पूर्ण संख्या होनी चाहिए।',
  start: 'अभ्यास शुरू करें', question: 'सवाल', questions: 'सवाल',
  wrong: 'उत्तर गलत है', shown: 'सही उत्तर', answer: 'आपका उत्तर', next: 'अगला', again: 'फिर खेलें',
  retry: 'गलत सवाल दोहराएँ', done: 'राउंड पूरा हुआ', perfect: 'सभी उत्तर सही!',
  setup: 'सेटिंग्स', review: 'हर सवाल का विवरण', remove: 'अंक हटाएँ', reveal: 'उत्तर देखें',
  previous: 'पिछला', trick: 'गणित की तरकीबें', custom: 'कस्टम', all: 'सभी', none: 'हटाएँ',
  select: 'अंतिम अंक चुनें', total: 'कुल समय', elapsed: 'समय', format: 'उत्तर का तरीका',
  mcq: 'बहुविकल्पी', input: 'संख्या लिखें', seconds: 'से',

};

const hinglish = {
  ...en, description: 'Tables, powers aur roots yaad karo.',
  tagline: 'Har sawaal ke saath recall badhao.', learn: 'Seekho',
  invalid: '0 se 999 tak whole numbers daalo, chhota number pehle.',
  empty: 'Last digit match nahi hua. Range ya difficulty badlo.',
  multiplier: 'Multiplier ka last digit', multiplierDigits: 'Digits · 0 matlab ×10',
  noMultiplier: 'Multiplier ka kam se kam ek digit chuno.',
  rootsHint: 'Range aur last digit answer par apply hote hain.',
  invalidCount: 'Questions ke liye 1 ya usse bada whole number daalo.',
  start: 'Practice shuru karo', retry: 'Galtiyan dobara try karo',
};

export function memoryCopy(language: Language) {
  return { en, hi, hinglish }[language];
}
