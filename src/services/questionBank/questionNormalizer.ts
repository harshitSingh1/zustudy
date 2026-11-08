import type { QuestionOption } from '@/types/domain';

/**
 * Generates a URL/taxonomy-safe slug from a human-readable label.
 * Preserves Unicode word characters (including Hindi Devanagari) where needed.
 */
export function slugifyTaxonomyName(input: string): string {
  const trimmed = (input || '').trim().toLowerCase();
  if (!trimmed) return 'item';
  const asciiSlug = trimmed
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s_-]+/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return asciiSlug || 'item';
}

/**
 * Deterministically normalizes question text for comparison, search, and duplicate detection:
 * - NFKC normalization (preserves Hindi Devanagari and mathematical symbols)
 * - Collapses whitespace
 * - Removes zero-width characters
 * - Lowercases Latin characters
 * - Strips trailing punctuation noise
 */
export function normalizeQuestionText(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;!?।]+$/g, '')
    .trim();
}

/**
 * Normalizes a list of question options into a sorted canonical signature
 * so option reordering does not disguise identical option sets.
 */
export function normalizeOptionsSignature(options: QuestionOption[]): string {
  if (!options || options.length === 0) return '';
  return options
    .map((o) => normalizeQuestionText(o.text))
    .filter(Boolean)
    .sort()
    .join('||');
}

/**
 * Safely splits a comma/semicolon-separated tag string or array into clean unique tags.
 */
export function normalizeTagList(input: string | string[] | undefined): string[] {
  if (!input) return [];
  const rawList = Array.isArray(input)
    ? input
    : input.split(/[,;|]+/);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of rawList) {
    const cleaned = String(item).trim().replace(/^#/, '');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned.slice(0, 60));
    }
  }
  return result;
}

/**
 * Computes a deterministic fingerprint for an import payload to prevent accidental duplicate retry imports.
 */
export function computeImportContentFingerprint(content: string): string {
  const normalized = (content || '').trim();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fp_${(hash >>> 0).toString(16)}_${normalized.length}`;
}
