import type { Topic } from './engine';

interface Lesson {
  en: [string, string];
  hi: [string, string];
  examples: string[];
}

export const lessons: Record<Topic, Lesson[]> = {
  tables: [
    {
      en: ['Multiply by 5', 'Multiply by 10, then halve the result. This works even when the starting number is odd.'],
      hi: ['5 से गुणा', '10 से गुणा करें और फिर आधा कर दें। यह विषम संख्या पर भी काम करता है।'],
      examples: ['46 × 5 = 460 ÷ 2 = 230', '37 × 5 = 370 ÷ 2 = 185'],
    },
    {
      en: ['Multiply by 9 or 99', 'For 9, multiply by 10. For 99, multiply by 100. Subtract the original number once.'],
      hi: ['9 या 99 से गुणा', '9 के लिए 10 से और 99 के लिए 100 से गुणा करें। फिर मूल संख्या एक बार घटाएँ।'],
      examples: ['38 × 9 = 380 − 38 = 342', '38 × 99 = 3800 − 38 = 3762'],
    },
    {
      en: ['Multiply by 4 or 8', 'Double twice for ×4. Double a third time for ×8.'],
      hi: ['4 या 8 से गुणा', '4 के लिए दो बार दोगुना करें। 8 के लिए एक बार और दोगुना करें।'],
      examples: ['27 × 4 = 54 × 2 = 108', '27 × 8 = 54 × 4 = 108 × 2 = 216'],
    },
    {
      en: ['Double and halve', 'Double one factor and halve the other. The product stays the same. Repeat while the factor you halve is even.'],
      hi: ['दोगुना और आधा', 'एक संख्या को दोगुना और दूसरी को आधा करें। गुणनफल वही रहेगा। दूसरी संख्या सम हो तो दोहराएँ।'],
      examples: ['25 × 16 = 50 × 8 = 100 × 4 = 400'],
    },
    {
      en: ['Multiply by 11', 'Keep the outside digits and insert each adjacent pair’s sum between them. Work from the right. If a sum reaches 10, write its last digit and carry 1 to the left.'],
      hi: ['11 से गुणा', 'दोनों किनारों के अंक रखें। पास-पास के अंकों का योग बीच में लिखें। दाईं ओर से चलें। योग 10 या अधिक हो तो इकाई लिखें और 1 बाईं ओर जोड़ें।'],
      examples: ['35 × 11 → 3 | 3 + 5 | 5 → 385', '78 × 11 → 7 | 15 | 8 → 8 | 5 | 8 = 858', '234 × 11 → 2 | 5 | 7 | 4 = 2574'],
    },
    {
      en: ['Two numbers ending in 1', 'For two-digit numbers, multiply the tens digits for the hundreds, add them for the tens, then add 1. Carry any extra ten into the hundreds.'],
      hi: ['दोनों संख्याओं के अंत में 1', 'दो अंकों की संख्याओं में दहाई के अंकों का गुणनफल सैकड़े में और योग दहाई में रखें। फिर 1 जोड़ें। योग 10 या अधिक हो तो कैरी करें।'],
      examples: ['61 × 31 = 18 × 100 + 9 × 10 + 1 = 1891', '81 × 71 = 5600 + 150 + 1 = 5751'],
    },
    {
      en: ['Multiply two teens', 'Add the second number’s units digit to the first number. Multiply by 10, then add the product of the two units digits.'],
      hi: ['11 से 19 तक की दो संख्याएँ', 'पहली संख्या में दूसरी का इकाई अंक जोड़ें। 10 से गुणा करें और दोनों इकाई अंकों का गुणनफल जोड़ें।'],
      examples: ['13 × 14 = (13 + 4) × 10 + 3 × 4', '= 170 + 12 = 182'],
    },
    {
      en: ['Just below 100', 'Find each gap from 100. Subtract one gap from the opposite number, multiply that result by 100 and add the product of the gaps. This handles a carry automatically.'],
      hi: ['100 से थोड़ी कम संख्याएँ', 'दोनों का 100 से अंतर निकालें। एक संख्या में से दूसरी का अंतर घटाकर 100 से गुणा करें। फिर दोनों अंतरों का गुणनफल जोड़ें।'],
      examples: ['93 × 97 → 100 − 93 = 7, 100 − 97 = 3', '(93 − 3) × 100 + 7 × 3 = 9021', '98 × 96 = 94 × 100 + 8 = 9408'],
    },
  ],
  squares: [
    {
      en: ['Square a number ending in 5', 'Remove the final 5. Multiply what remains by the next whole number, then append 25.'],
      hi: ['5 पर समाप्त संख्या का वर्ग', 'अंत का 5 हटाएँ। बची संख्या को उससे अगली संख्या से गुणा करें और अंत में 25 लिखें।'],
      examples: ['75² → 7 × 8 = 56 → 5625', '115² → 11 × 12 = 132 → 13225'],
    },
    {
      en: ['Use a nearby round number', 'Move the same distance down and up to reach an easy factor. Multiply, then add the square of that distance.'],
      hi: ['पास की आसान संख्या', 'बराबर दूरी घटाकर और बढ़ाकर आसान गुणनखंड बनाएँ। गुणा करके दूरी का वर्ग जोड़ें।'],
      examples: ['48² = 46 × 50 + 2² = 2304', '103² = 100 × 106 + 3² = 10609'],
    },
    {
      en: ['Step to the next square', 'To go from n² to the next square, add twice n plus 1.'],
      hi: ['अगला वर्ग', 'अगला वर्ग पाने के लिए मौजूदा वर्ग में मूल संख्या का दोगुना और 1 जोड़ें।'],
      examples: ['21² = 20² + 2 × 20 + 1 = 441'],
    },
  ],
  cubes: [
    {
      en: ['Square, then split', 'Square the number. Split the last multiplication into tens and units and add the two parts.'],
      hi: ['वर्ग के बाद बाँटें', 'पहले वर्ग निकालें। फिर अंतिम गुणा को दहाई और इकाई में बाँटकर दोनों भाग जोड़ें।'],
      examples: ['13³ = 169 × (10 + 3)', '= 1690 + 507 = 2197'],
    },
    {
      en: ['Double the base, multiply by 8', 'Doubling each of three factors multiplies their product by 8. Halve an even base first if you know its smaller cube.'],
      hi: ['आधार दोगुना, घन आठ गुना', 'तीनों गुणनखंड दोगुने होने पर घन आठ गुना होता है। सम संख्या का आधा लेकर उसका घन निकालें और 8 से गुणा करें।'],
      examples: ['24³ = 8 × 12³ = 8 × 1728 = 13824'],
    },
  ],
  squareRoots: [
    {
      en: ['Narrow down a perfect square', 'Find the surrounding multiples of ten squared. A square ending in 9 needs a root ending in 3 or 7. Square the candidates to check.'],
      hi: ['पूर्ण वर्ग की पहचान', 'पास के 10 के गुणजों के वर्ग देखें। अंत में 9 हो तो वर्गमूल 3 या 7 पर खत्म होगा। वर्ग करके जाँचें।'],
      examples: ['40² < 1849 < 50²', '43² = 1849, 47² = 2209 → √1849 = 43'],
    },
    {
      en: ['Take out pairs of zeros', 'Each pair of trailing zeros contributes one zero to the square root.'],
      hi: ['शून्य की जोड़ियाँ', 'अंत के हर दो शून्य के लिए वर्गमूल के अंत में एक शून्य रखें।'],
      examples: ['√14400 = √144 × √100 = 12 × 10 = 120'],
    },
  ],
  cubeRoots: [
    {
      en: ['Read the last digit', 'For perfect cubes, swap 2 with 8 and 3 with 7. All other final digits stay the same. Use the size of the cube to find the remaining digits.'],
      hi: ['अंतिम अंक पहचानें', 'पूर्ण घन में अंतिम अंक 2 और 8 या 3 और 7 आपस में बदलें। बाकी अंतिम अंक वही रहते हैं। अन्य अंक घन के आकार से पता करें।'],
      examples: ['10³ < 2197 < 20³', '7 → 3,  ∛2197 = 13'],
    },
    {
      en: ['Find a two-digit cube root', 'For a perfect cube, set aside the last three digits. The largest whole number whose cube fits in the remaining part is the tens digit. Use the last-digit trick for the units.'],
      hi: ['दो अंकों का घनमूल', 'पूर्ण घन के अंतिम तीन अंक अलग करें। शेष भाग से छोटा या बराबर सबसे बड़ा पूर्ण घन ढूँढें। उसका घनमूल दहाई का अंक है। इकाई के लिए अंतिम अंक की तरकीब लगाएँ।'],
      examples: ['50653 → 50 | 653', '3³ ≤ 50 < 4³,  3 → 7', '∛50653 = 37'],
    },
  ],
};
