export const topics = ['tables', 'squares', 'cubes', 'squareRoots', 'cubeRoots'] as const;
export type Topic = typeof topics[number];
export const levels = ['easy', 'medium', 'hard', 'custom'] as const;
export type Level = typeof levels[number];
export const endings = { easy: [0, 4], medium: [3, 7], hard: [6, 9] } as const;
export const allDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export const tableSize = 10;
export const defaultRoundSize = 10;

// Accept native keyboard digits as well as ASCII digits.
export function digits(text: string) {
  return text.normalize('NFKC').replace(/[٠-٩۰-۹०-९]/g, char => {
    const code = char.charCodeAt(0);
    return String(code - (code >= 0x966 ? 0x966 : code >= 0x6f0 ? 0x6f0 : 0x660));
  });
}

export function getBases(from: string, to: string) {
  if (![from, to].every(value => /^\d{1,3}$/.test(value)) || +from > +to) return [];
  return Array.from({ length: +to - +from + 1 }, (_, i) => +from + i);
}

const tableFactors = Array.from({ length: tableSize }, (_, i) => i + 1);

export function practicePool(
  topic: Topic, range: number[], level: Level = 'custom', selected: readonly number[] = allDigits,
  requested: number | 'all' = defaultRoundSize,
) {
  const allowed = level === 'custom' ? selected
    : allDigits.filter(d => d >= endings[level][0] && d <= endings[level][1]);
  const matches = (n: number) => allowed.includes(n % 10);

  // Tables filter only the right-hand factor. Digit 0 selects ×10.
  const bases = topic === 'tables' ? range : range.filter(matches);
  const factors = topic === 'tables' ? tableFactors.filter(matches) : [1];
  const available = bases.length * factors.length;
  const limit = requested === 'all' ? available : requested;
  const count = Number.isInteger(limit) && limit > 0 ? Math.min(limit, available) : 0;
  return { topic, bases, factors, available, count };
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
export function makeRound({ topic, bases, factors, count }: ReturnType<typeof practicePool>) {
  const width = factors.length;
  const pool = Array.from({ length: bases.length * width }, (_, i) => i);
  const result: Fact[] = [];
  while (result.length < count) {
    const index = Math.floor(Math.random() * pool.length);
    const id = pool[index];
    pool[index] = pool[pool.length - 1];
    pool.pop();
    result.push(fact(topic, bases[Math.floor(id / width)], factors[id % width]));
  }
  return result;
}

// Use different nearby values even for zero, one and very small answers.
export function makeChoices(answer: number) {
  const step = 10 ** Math.max(0, String(answer).length - 2);
  const offsets = [-10, -5, -2, -1, 1, 2, 5, 10];
  const choices = [answer];
  while (choices.length < 4) {
    const [offset] = offsets.splice(Math.floor(Math.random() * offsets.length), 1);
    const alternative = answer + offset * step;
    if (alternative >= 0) choices.push(alternative);
  }
  const position = Math.floor(Math.random() * choices.length);
  [choices[0], choices[position]] = [choices[position], choices[0]];
  return choices;
}
