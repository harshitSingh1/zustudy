/**
 * Server-Authoritative Community Discussion Anti-Abuse & Moderation Pipeline
 * Supports English, Hindi, and Hinglish abuse/bullying detection with
 * evasion normalization (leetspeak, repeated chars, inserted punctuation)
 * while strictly protecting normal academic and study-related vocabulary.
 */

// Normalized banned patterns (roots of slurs, severe profanities, and targeted abuse)
const PROHIBITED_ROOT_PATTERNS: RegExp[] = [
  // English vulgarities / slurs / severe harassment
  /\bf+u+c+k+\b/i,
  /\bs+h+i+t+\b/i,
  /\bb+i+t+c+h+\b/i,
  /\bb+a+s+t+a+r+d+\b/i,
  /\ba+s+s+h+o+l+e+\b/i,
  /\bd+i+c+k+h+e+a+d+\b/i,
  /\bc+u+n+t+\b/i,
  /\bw+h+o+r+e+\b/i,
  /\bs+l+u+t+\b/i,
  /\bk+i+l+l+\s+y+o+u+r+s+e+l+f+\b/i,
  /\bk+y+s+\b/i,
  /\bd+i+e+\s+b+i+t+c+h+\b/i,
  /\bi+d+i+o+t+\b/i,
  /\bd+u+m+b+a+s+s+\b/i,

  // Hindi & Hinglish abusive terms / slurs / harassments
  /\bc+h+u+t+i+y+a+\b/i,
  /\bc+h+u+t+i+y+e+\b/i,
  /\bb+h+o+s+d+i+\b/i,
  /\bb+h+o+s+a+d+i+k+e+\b/i,
  /\bb+s+d+k+\b/i,
  /\bm+a+d+a+r+c+h+o+d+\b/i,
  /\bm+c+\b/i,
  /\bb+e+h+e+n+c+h+o+d+\b/i,
  /\bb+c+\b/i,
  /\bg+a+a+n+d+u+\b/i,
  /\bg+a+n+d+u+\b/i,
  /\bl+a+u+d+a+\b/i,
  /\bl+o+d+a+\b/i,
  /\br+a+n+d+i+\b/i,
  /\bk+a+m+i+n+e+\b/i,
  /\bk+u+t+t+a+\b/i,
  /\bk+u+t+t+e+\b/i,
  /\bk+u+t+t+e+\s+k+e+\s+b+a+c+c+h+e+\b/i,
  /\bh+a+r+a+m+i+\b/i,
  /\bh+a+r+a+m+z+a+d+e+\b/i,
  /\bs+a+a+l+e+\s+k+u+t+t+e+\b/i,
];

// Academic / safe word exceptions that naive sub-matchers could mistakenly flag
const PROTECTED_SAFE_WORDS = new Set([
  'class',
  'classes',
  'classic',
  'classical',
  'pass',
  'passed',
  'passage',
  'passport',
  'assign',
  'assignment',
  'assist',
  'assistant',
  'assess',
  'assessment',
  'assume',
  'assumption',
  'discuss',
  'discussion',
  'mass',
  'compass',
  'document',
  'grass',
  'bass',
]);

/**
 * Normalizes input text to catch punctuation-inserted bypasses:
 * e.g., "f.u.c.k", "b@stard", "ch*tiya", "m_c"
 */
function normalizeObfuscatedText(text: string): string {
  let normalized = text.toLowerCase();

  // Common leetspeak substitutions
  normalized = normalized
    .replace(/[@]/g, 'a')
    .replace(/[$]/g, 's')
    .replace(/[0]/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/[3]/g, 'e');

  // Strip non-letter spacing/punctuation between letters, e.g. "f-u-c-k" or "b.a.s.t.a.r.d" -> "fuck", "bastard"
  let prev = '';
  while (prev !== normalized) {
    prev = normalized;
    normalized = normalized.replace(/([a-z])[\s._*~^#-]+([a-z])/gi, '$1$2');
  }

  // Collapse 3+ repeated characters down to 2, e.g. "fuuuuck" -> "fuuck"
  normalized = normalized.replace(/(.)\1{2,}/g, '$1$1');

  return normalized;
}

export interface ModerationResult {
  isAllowed: boolean;
  allowed: boolean;
  violationReason?: string;
  reason?: string;
  cleanedText: string;
  sanitized: string;
}

/**
 * Validates text against the anti-abuse moderation pipeline.
 * Rejects hateful, vulgar, or bullying text before persistence.
 */
export function validateCommunityMessageContent(
  rawContent: string,
): ModerationResult {
  const trimmed = rawContent.trim();
  if (!trimmed) {
    return {
      isAllowed: false,
      allowed: false,
      violationReason: 'Message cannot be empty.',
      reason: 'Message cannot be empty.',
      cleanedText: '',
      sanitized: '',
    };
  }

  if (trimmed.length > 2000) {
    return {
      isAllowed: false,
      allowed: false,
      violationReason: 'Message cannot exceed 2,000 characters.',
      reason: 'Message cannot exceed 2,000 characters.',
      cleanedText: trimmed.slice(0, 2000),
      sanitized: trimmed.slice(0, 2000),
    };
  }

  // Tokenize and check individual safe words
  const words = trimmed.toLowerCase().split(/\s+/);
  const normalized = normalizeObfuscatedText(trimmed);

  for (const pattern of PROHIBITED_ROOT_PATTERNS) {
    if (pattern.test(trimmed) || pattern.test(normalized)) {
      // Check if it's actually an innocent protected word
      const matchesProtectedWord = words.some((w) =>
        PROTECTED_SAFE_WORDS.has(w),
      );
      if (!matchesProtectedWord) {
        return {
          isAllowed: false,
          allowed: false,
          violationReason:
            'Your message could not be sent because it violates community respect guidelines.',
          reason:
            'Your message could not be sent because it violates community respect guidelines.',
          cleanedText: trimmed,
          sanitized: trimmed,
        };
      }
    }
  }

  return {
    isAllowed: true,
    allowed: true,
    cleanedText: trimmed,
    sanitized: trimmed,
  };
}

// In-memory rate limiter: max 5 messages per 10 seconds per user
const userRecentMessageTimestamps = new Map<string, number[]>();

export function checkMessageRateLimit(
  userId: string,
  nowMs: number = Date.now(),
): { isRateLimited: boolean; allowed: boolean; retryAfterSeconds: number; error?: string } {
  const windowMs = 10_000;
  const maxMessages = 5;

  const timestamps = userRecentMessageTimestamps.get(userId) ?? [];
  const validTimestamps = timestamps.filter((t) => nowMs - t < windowMs);

  if (validTimestamps.length >= maxMessages) {
    const oldestInWindow = validTimestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (nowMs - oldestInWindow)) / 1000),
    );
    return {
      isRateLimited: true,
      allowed: false,
      retryAfterSeconds,
      error: `Please wait ${retryAfterSeconds}s before sending another message.`,
    };
  }

  validTimestamps.push(nowMs);
  userRecentMessageTimestamps.set(userId, validTimestamps);
  return { isRateLimited: false, allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimitsForTests(): void {
  userRecentMessageTimestamps.clear();
}
