export const topics = ['tables', 'squares', 'cubes', 'squareRoots', 'cubeRoots'] as const;
export type Topic = typeof topics[number];
export const levels = ['easy', 'medium', 'hard'] as const;
export type Level = typeof levels[number];
export const endings = { easy: [0, 3], medium: [3, 6], hard: [6, 9] } as const;
export const tableSize = 12;
export const roundSize = 10;

// Accept native keyboard digits as well as ASCII digits.
export function digits(text: string) {
  return text.normalize('NFKC').replace(/[٠-٩۰-۹०-९]/g, char => {
    const code = char.charCodeAt(0);
    return String(code - (code >= 0x966 ? 0x966 : code >= 0x6f0 ? 0x6f0 : 0x660));
  });
}

export function getBases(from: string, to: string, level?: Level) {
  if (![from, to].every(value => /^\d{1,3}$/.test(value)) || +from > +to) return [];
  const [low, high] = level ? endings[level] : [0, 9];
  const bases: number[] = [];
  for (let n = +from; n <= +to; n++) {
    if (n % 10 >= low && n % 10 <= high) bases.push(n);
  }
  return bases;
}

export function fact(topic: Topic, n: number, factor = 1) {
  switch (topic) {
    case 'tables': return { prompt: `${n} × ${factor}`, answer: n * factor };
    case 'squares': return { prompt: `${n}²`, answer: n ** 2 };
    case 'cubes': return { prompt: `${n}³`, answer: n ** 3 };
    case 'squareRoots': return { prompt: `√${n ** 2}`, answer: n };
    case 'cubeRoots': return { prompt: `∛${n ** 3}`, answer: n };
  }
}

export type Fact = ReturnType<typeof fact>;

// Sample without replacement. Short ranges become short rounds.
export function makeRound(topic: Topic, bases: number[]) {
  const width = topic === 'tables' ? tableSize : 1;
  const pool = Array.from({ length: bases.length * width }, (_, i) => i);
  const result: Fact[] = [];
  while (pool.length && result.length < roundSize) {
    const index = Math.floor(Math.random() * pool.length);
    const id = pool[index];
    pool[index] = pool[pool.length - 1];
    pool.pop();
    result.push(fact(topic, bases[Math.floor(id / width)], id % width + 1));
  }
  return result;
}

export function workedExample(topic: Topic, n: number) {
  switch (topic) {
    case 'tables': return `${n} × 9 = ${n * 10} − ${n} = ${n * 9}`;
    case 'squares': {
      const tens = Math.floor(n / 10) * 10;
      const units = n % 10;
      return `${n}² = ${tens}² + 2 × ${tens} × ${units} + ${units}² = ${n ** 2}`;
    }
    case 'cubes': return `${n}³ = ${n ** 2} × ${n} = ${n ** 3}`;
    case 'squareRoots': return `√${n ** 2} = ${n}  ·  ${n} × ${n} = ${n ** 2}`;
    case 'cubeRoots': return `∛${n ** 3} = ${n}  ·  ${n}³ = ${n ** 3}`;
  }
}
