/**
 * Module 9: Answer Calculator & Equivalence Normalizer
 * Provides exact arithmetic helpers, fraction reduction, and safe answer verification.
 */

import type { ExpectedAnswerType, GeneratedMathQuestion } from '@/types/iqArena';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x === 0 ? 1 : x;
}

export function simplifyFraction(
  numerator: number,
  denominator: number,
): { numerator: number; denominator: number; formatted: string; value: number } {
  if (denominator === 0) {
    throw new Error('Division by zero in fraction.');
  }
  const sign = numerator * denominator < 0 ? -1 : 1;
  const absNum = Math.abs(Math.round(numerator));
  const absDen = Math.abs(Math.round(denominator));
  const divisor = gcd(absNum, absDen);
  const reducedNum = sign * (absNum / divisor);
  const reducedDen = absDen / divisor;
  const formatted =
    reducedDen === 1 ? `${reducedNum}` : `${reducedNum}/${reducedDen}`;

  return {
    numerator: reducedNum,
    denominator: reducedDen,
    formatted,
    value: reducedNum / reducedDen,
  };
}

export function formatCleanNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value - Math.round(value)) < 1e-9) {
    return String(Math.round(value));
  }
  // Up to 4 decimal places without trailing zeros
  const fixed = Number(value.toFixed(4));
  return String(fixed);
}

export function buildAcceptedRepresentations(params: {
  numericValue: number;
  answerType: ExpectedAnswerType;
  reducedFraction?: { numerator: number; denominator: number };
}): { expectedAnswer: string; accepted: string[] } {
  const { numericValue, answerType, reducedFraction } = params;
  const set = new Set<string>();

  if (answerType === 'fraction' && reducedFraction) {
    const simplified = simplifyFraction(
      reducedFraction.numerator,
      reducedFraction.denominator,
    );
    set.add(simplified.formatted);
    const decStr = formatCleanNumber(simplified.value);
    // If terminating decimal (denominator of form 2^a * 5^b), also accept decimal representation
    let d = simplified.denominator;
    while (d % 2 === 0) d /= 2;
    while (d % 5 === 0) d /= 5;
    if (d === 1) {
      set.add(decStr);
    }
    return {
      expectedAnswer: simplified.formatted,
      accepted: Array.from(set),
    };
  }

  if (answerType === 'percentage') {
    const clean = formatCleanNumber(numericValue);
    set.add(`${clean}%`);
    set.add(clean);
    return {
      expectedAnswer: `${clean}%`,
      accepted: Array.from(set),
    };
  }

  const clean = formatCleanNumber(numericValue);
  set.add(clean);

  // If clean decimal has an exact simple fraction form (e.g. 0.5 -> 1/2, 0.25 -> 1/4, 0.75 -> 3/4, 0.125 -> 1/8)
  if (!Number.isInteger(numericValue)) {
    const scaled = Math.round(numericValue * 1000);
    if (Math.abs(scaled / 1000 - numericValue) < 1e-9) {
      const frac = simplifyFraction(scaled, 1000);
      if (frac.denominator <= 20) {
        set.add(frac.formatted);
      }
    }
  }

  return {
    expectedAnswer: clean,
    accepted: Array.from(set),
  };
}

/**
 * Normalizes a raw student input string and parses its mathematical numeric value
 * and simplified representation.
 */
export function parseStudentAnswerInput(rawInput: string): {
  normalizedText: string;
  numericValue: number | null;
  isPercentage: boolean;
  isFraction: boolean;
  simplifiedFractionText: string | null;
} {
  const trimmed = rawInput
    .trim()
    .replace(/,/g, '')
    .replace(/\s+/g, '')
    .replace(/^=/, '');

  if (!trimmed) {
    return {
      normalizedText: '',
      numericValue: null,
      isPercentage: false,
      isFraction: false,
      simplifiedFractionText: null,
    };
  }

  const isPercentage = trimmed.endsWith('%');
  const core = isPercentage ? trimmed.slice(0, -1) : trimmed;

  if (core.includes('/')) {
    const parts = core.split('/');
    if (parts.length === 2) {
      const num = Number(parts[0]);
      const den = Number(parts[1]);
      if (
        Number.isFinite(num) &&
        Number.isFinite(den) &&
        den !== 0 &&
        Number.isInteger(num) &&
        Number.isInteger(den)
      ) {
        const simplified = simplifyFraction(num, den);
        return {
          normalizedText: isPercentage
            ? `${simplified.formatted}%`
            : simplified.formatted,
          numericValue: simplified.value,
          isPercentage,
          isFraction: true,
          simplifiedFractionText: simplified.formatted,
        };
      }
    }
    return {
      normalizedText: trimmed,
      numericValue: null,
      isPercentage,
      isFraction: true,
      simplifiedFractionText: null,
    };
  }

  const parsed = Number(core);
  if (!Number.isFinite(parsed)) {
    return {
      normalizedText: trimmed,
      numericValue: null,
      isPercentage,
      isFraction: false,
      simplifiedFractionText: null,
    };
  }

  const clean = formatCleanNumber(parsed);
  return {
    normalizedText: isPercentage ? `${clean}%` : clean,
    numericValue: parsed,
    isPercentage,
    isFraction: false,
    simplifiedFractionText: null,
  };
}

/**
 * Verifies whether a student's submitted answer matches a generated question's expected answer.
 */
export function verifyStudentMathAnswer(
  question: Pick<
    GeneratedMathQuestion,
    'expectedAnswer' | 'acceptedRepresentations' | 'numericValue' | 'answerType'
  >,
  rawUserInput: string,
): boolean {
  const parsed = parseStudentAnswerInput(rawUserInput);
  if (!parsed.normalizedText) return false;

  // 1. Direct normalized representation match
  for (const accepted of question.acceptedRepresentations) {
    const normAccepted = accepted.replace(/\s+/g, '');
    if (parsed.normalizedText === normAccepted) {
      return true;
    }
    if (
      parsed.simplifiedFractionText &&
      parsed.simplifiedFractionText === normAccepted
    ) {
      return true;
    }
  }

  // 2. Exact numeric equivalence check when mathematically appropriate
  if (parsed.numericValue !== null && Number.isFinite(question.numericValue)) {
    if (question.answerType === 'percentage') {
      return Math.abs(parsed.numericValue - question.numericValue) < 1e-7;
    }
    if (question.answerType === 'fraction') {
      // Accept equivalent reduced fraction or exact terminating decimal
      return Math.abs(parsed.numericValue - question.numericValue) < 1e-7;
    }
    return Math.abs(parsed.numericValue - question.numericValue) < 1e-7;
  }

  return false;
}

/**
 * Independent arithmetic expression parser (shunting-yard evaluator)
 * used by Question Validator to independently verify BODMAS and basic arithmetic expressions.
 */
export function independentEvaluateArithmeticExpression(
  expression: string,
): number | null {
  const sanitized = expression
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');

  if (!/^[0-9+\-*/().]+$/.test(sanitized)) {
    return null;
  }

  const tokens: string[] = [];
  let i = 0;
  while (i < sanitized.length) {
    const ch = sanitized[i];
    if (
      (ch >= '0' && ch <= '9') ||
      ch === '.' ||
      (ch === '-' &&
        (i === 0 || '+-*/('.includes(sanitized[i - 1])) &&
        i + 1 < sanitized.length &&
        sanitized[i + 1] >= '0' &&
        sanitized[i + 1] <= '9')
    ) {
      let numStr = ch;
      i += 1;
      while (
        i < sanitized.length &&
        ((sanitized[i] >= '0' && sanitized[i] <= '9') || sanitized[i] === '.')
      ) {
        numStr += sanitized[i];
        i += 1;
      }
      tokens.push(numStr);
    } else if ('+-*/()'.includes(ch)) {
      tokens.push(ch);
      i += 1;
    } else {
      return null;
    }
  }

  const outputQueue: (number | string)[] = [];
  const opStack: string[] = [];
  const precedence: Record<string, number> = {
    '+': 1,
    '-': 1,
    '*': 2,
    '/': 2,
  };

  for (const token of tokens) {
    if (!'+-*/()'.includes(token)) {
      const val = Number(token);
      if (!Number.isFinite(val)) return null;
      outputQueue.push(val);
    } else if ('+-*/'.includes(token)) {
      while (
        opStack.length > 0 &&
        opStack[opStack.length - 1] !== '(' &&
        precedence[opStack[opStack.length - 1]] >= precedence[token]
      ) {
        outputQueue.push(opStack.pop()!);
      }
      opStack.push(token);
    } else if (token === '(') {
      opStack.push(token);
    } else if (token === ')') {
      while (opStack.length > 0 && opStack[opStack.length - 1] !== '(') {
        outputQueue.push(opStack.pop()!);
      }
      if (opStack.length === 0) return null;
      opStack.pop();
    }
  }

  while (opStack.length > 0) {
    const op = opStack.pop()!;
    if (op === '(' || op === ')') return null;
    outputQueue.push(op);
  }

  const evalStack: number[] = [];
  for (const item of outputQueue) {
    if (typeof item === 'number') {
      evalStack.push(item);
    } else {
      if (evalStack.length < 2) return null;
      const b = evalStack.pop()!;
      const a = evalStack.pop()!;
      if (item === '+') evalStack.push(a + b);
      else if (item === '-') evalStack.push(a - b);
      else if (item === '*') evalStack.push(a * b);
      else if (item === '/') {
        if (Math.abs(b) < 1e-12) return null;
        evalStack.push(a / b);
      }
    }
  }

  if (evalStack.length !== 1 || !Number.isFinite(evalStack[0])) {
    return null;
  }
  return evalStack[0];
}
