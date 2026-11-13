import type { McqTopicFile } from '../src/services/questionBank/mcqBank';

/** Independent calculations for the numeric items authored so far, bound to stable IDs.
 * This checks selected values and all distractors, not English/Hindi semantics or factual review.
 */
export function verifyArithmetic(files: McqTopicFile[]): string[] {
  const expected: Record<string, string> = {
    'PK-IT-001-Q005': String([5, null, 9].filter((n) => n !== null).length),
    'PK-IT-001-Q016': String([10 + 20, 5].filter((n) => n > 15).length),
    'PK-IT-001-Q017': String(2 + 1 + 1),
    'PK-IT-001-Q047': String(1 + 2 + 3),
    'PK-IT-001-Q049': String(9 - 7 + 2),
    'PK-IT-002-Q016': String(6),
    'PK-IT-002-Q017': '5/3 time units',
    'PK-IT-002-Q020': String(3 - 2),
    'PK-IT-002-Q023': String(Math.log2(4 * 1024)),
    'PK-IT-002-Q030': String(2 ** (32 - 27) - 2),
    'PK-IT-002-Q041': String(fifoFaults([1, 2, 3, 1, 4, 2], 3)),
    'PK-IT-002-Q042': '2²⁰',
    'PK-IT-002-Q043': 'Time 7',
    'PK-IT-002-Q045': '192.168.10.64/26',
    'PK-IT-002-Q047': `${1500 * 8 / 12_000_000 * 1000} ms`,
    'PK-IT-002-Q050': `${30 * 24 * 60 / 1000} minutes`,
    'CK-HW-001-Q005': String(8),
    'CK-HW-001-Q041': `${(768 + 256) / 1024} MiB`,
    'CK-HW-001-Q042': String(Math.floor((8 - 2) / 1.5)),
    'CK-HW-001-Q043': (800 * 600 * 24 / 8).toLocaleString('en-US'),
    'CK-HW-001-Q045': `${2 ** 32 / 2 ** 30} GiB`,
    'CK-HW-001-Q050': `${200 / 25} seconds`,
    'CK-EMG-001-Q041': 'It hides poor spam recall in an imbalanced task',
    'CK-EMG-001-Q042': `${15 / 20 * 100}%`,
    'CK-EMG-001-Q043': `₹${3 * 5 * 2}`,
  };
  const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
  const factorial = (n: number) => range(1, n).reduce((a, b) => a * BigInt(b), 1n);
  const zeros = (value: bigint, base: bigint) => {
    let count = 0;
    while (value > 0n && value % base === 0n) { count++; value /= base; }
    return count;
  };
  const numberAnswers: (string | number)[] = [
    [29, 21, 27, 39].find((n) => divisors(n).length === 2)!,
    range(1, 10).find((n) => divisors(n).length > 2)!,
    (38 * 47) % 10,
    [123, 124, 125, 127].find((n) => n % 3 === 0)!,
    [316, 314, 318, 322].find((n) => n % 4 === 0)!,
    [135, 130, 132, 134].find((n) => n % 5 === 0 && n % 10 !== 0)!,
    [42, 44, 45, 49].find((n) => n % 2 === 0 && n % 3 === 0)!,
    [1016, 1018, 1020, 1022].find((n) => n % 8 === 0)!,
    127 % 9, [121, 123, 125, 127].find((n) => n % 11 === 0)!,
    range(1, 10).reduce((a, b) => a + b), 99 - 100, divisors(13).length, Math.abs(-17), 0,
    divisors(72).length, divisors(18).reduce((a, b) => a + b),
    range(1, 180).find((n) => Number.isInteger(Math.sqrt(180 * n)))!,
    divisors(72).find((n) => Number.isInteger(Math.round(Math.cbrt(72 / n))) && Math.round(Math.cbrt(72 / n)) ** 3 === 72 / n)!,
    String(7n ** 23n % 6n), String(3n ** 47n % 10n), zeros(factorial(25), 10n),
    (() => { let n = factorial(20), count = 0; while (n % 3n === 0n) { n /= 3n; count++; } return count; })(),
    range(1, 100).filter((n) => n % 7 === 0).length,
    range(1, 100).filter((n) => n % 4 === 0 || n % 6 === 0).length,
    range(0, 9).find((x) => (406 + x * 10) % 9 === 0)!,
    parseInt('101101', 2), (50).toString(7), '3/11',
    range(1, 19).filter((n) => gcd(n, 20) === 1).length,
    divisors(36).reduce((a, b) => a * b), divisors(60).filter((n) => n % 2 === 1).length,
    range(1, 20).find((n) => divisors(n).length === 3)!,
    range(1, 150).find((n) => n % 2 === 0 && n % 3 === 0 && n % 5 === 0 && n % 7 === 1)!,
    range(10, 99).find((n) => Math.floor(n / 10) + n % 10 === 9 && n - (n % 10 * 10 + Math.floor(n / 10)) === 27)!,
    range(1, 100).map(String).join('').length, (10 ** 4 + 10 ** 2 + 1) % 11,
    range(101, 399).filter((n) => Number.isInteger(Math.sqrt(n))).length,
    ((-23 % 5) + 5) % 5, Math.floor(999 / 17) * 17,
    range(1, 120).find((n) => n % 3 === 2 && n % 4 === 3 && n % 5 === 4)!,
    String(2n ** 100n % 13n), String(7n ** 20n % 100n).padStart(2, '0'),
    range(1, 120).find((n) => divisors(n).length === 12)!,
    1000 - Math.floor(Math.sqrt(1000)) ** 2, zeros(factorial(50) / factorial(20), 10n),
    zeros(factorial(10), 12n), range(1, 10).reduce((a, b) => a + b * b, 0) % 7,
    divisors(72).filter((a) => a < 72 / a).length,
    range(1000, 1200).find((n) => n % 6 === 5 && n % 8 === 5 && n % 9 === 5)!,
  ];
  numberAnswers.forEach((answer, i) => { expected[`QA-ARI-001-Q${String(i + 1).padStart(3, '0')}`] = String(answer); });
  const fraction = (n: number, d: number) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };
  const simplificationAnswers: (string | number)[] = [
    18+6*4, (18+6)*4, 72/8*3, 50-6*7, 5**2-3**2, Math.sqrt(144)+7,
    fraction(2*2+1,6), 0.25*0.8, Math.abs(-14+9), 3**3/9, 15/100*240, 12-(-8), 1/0.2,
    fraction(3*2+9,4), 125*16, 2**5*2**3/2**4, Math.sqrt(50)/Math.sqrt(2),
    (Math.sqrt(3)+Math.sqrt(2))*(Math.sqrt(3)-Math.sqrt(2)), fraction(6,5), fraction(10,7), Math.sqrt(0.0009), fraction(12,99),
    99**2, 1002*998, fraction(1+3,9), 4**1.5, Math.cbrt(-216), Math.sqrt(128+Math.sqrt(256)), 45/(3/2), (11-3)*4,
    Math.sqrt(3+2*Math.sqrt(2))*Math.sqrt(3-2*Math.sqrt(2)), 1/0.04, 0.2*0.3*500,
    fraction((2*4-3)*6,12*5), 7**0+0**7, 0.00032/0.008, 2.5*60+45, 1.25*0.8,
    35/49*21/15, Math.sqrt(225)/Math.cbrt(125),
    fraction(range(1,9).reduce((n,k)=>n+2520/(k*(k+1)),0),2520),
    range(2,9).reduce((v,k)=>v*(1+1/k),1), 37, 3**2-2, 3**2+2*10,
    (()=>{const x=Math.sqrt(7)+Math.sqrt(3),y=Math.sqrt(7)-Math.sqrt(3);return x/y+y/x;})(),
    fraction(5,12), (Math.sqrt(10+Math.sqrt(96))+Math.sqrt(10-Math.sqrt(96)))**2,
    fraction(5,8), (999999**2-1)/999998,
  ];
  simplificationAnswers.forEach((answer, i) => {
    expected[`QA-ARI-002-Q${String(i+1).padStart(3,'0')}`] = typeof answer === 'number' ? String(Number(answer.toPrecision(12))) : answer;
  });
  const errors: string[] = [];
  const questions = new Map(files.flatMap((f) => f.questions).map((q) => [q.question_id, q]));
  for (const [id, value] of Object.entries(expected)) {
    const q = questions.get(id);
    if (!q) { errors.push(`${id}: arithmetic verification item is missing.`); continue; }
    const options = ['a', 'b', 'c', 'd'].map((l) => q[`option_${l}_en` as 'option_a_en']);
    const normalized = options.map((o) => o.replace(/−/g, '-'));
    if (normalized.filter((o) => o === value).length !== 1 || normalized[q.correct_option.charCodeAt(0) - 65] !== value) errors.push(`${id}: calculated answer does not match the selected option (${value}).`);
  }
  return errors;
}

function fifoFaults(references: number[], capacity: number) {
  const frames: number[] = []; let faults = 0;
  for (const page of references) if (!frames.includes(page)) {
    faults++; if (frames.length === capacity) frames.shift(); frames.push(page);
  }
  return faults;
}
