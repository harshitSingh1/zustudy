/**
 * Module 2: Seeded Random Number Generator (Mulberry32)
 * Deterministic given a seed, while producing fresh sequences across sessions.
 */

export interface SeededRng {
  readonly initialSeed: number;
  nextFloat(): number;
  nextInt(minInclusive: number, maxInclusive: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  chance(probability: number): boolean;
  deriveSeed(salt: number): number;
}

export function hashStringToSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

let sessionNonce = 0;

export function createFreshSessionSeed(): number {
  sessionNonce = (sessionNonce + 1) >>> 0;
  const timePart = Date.now() & 0xffffffff;
  const perfPart =
    typeof performance !== 'undefined'
      ? Math.floor(performance.now() * 1000) & 0xffffffff
      : 0;
  const randomPart = Math.floor(Math.random() * 0xffffffff);
  const combined =
    (timePart ^
      Math.imul(perfPart, 2654435761) ^
      randomPart ^
      Math.imul(sessionNonce, 374761393)) >>>
    0;
  return combined === 0 ? 987654321 : combined;
}

export function createSeededRng(seed: number): SeededRng {
  const initialSeed = (seed >>> 0) || 1;
  let state = initialSeed;

  function nextFloat(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function nextInt(minInclusive: number, maxInclusive: number): number {
    const min = Math.ceil(Math.min(minInclusive, maxInclusive));
    const max = Math.floor(Math.max(minInclusive, maxInclusive));
    if (min === max) return min;
    return min + Math.floor(nextFloat() * (max - min + 1));
  }

  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array.');
    }
    return items[nextInt(0, items.length - 1)];
  }

  function shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = nextInt(0, i);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function chance(probability: number): boolean {
    if (probability <= 0) return false;
    if (probability >= 1) return true;
    return nextFloat() < probability;
  }

  function deriveSeed(salt: number): number {
    const mixed =
      (initialSeed ^ Math.imul(salt >>> 0, 2246822519) ^ state) >>> 0;
    return mixed === 0 ? 135792468 : mixed;
  }

  return {
    initialSeed,
    nextFloat,
    nextInt,
    pick,
    shuffle,
    chance,
    deriveSeed,
  };
}
