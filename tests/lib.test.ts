import { describe, expect, it } from 'vitest';
import { cn } from '@/lib/utils/cn';
import { createId } from '@/lib/utils/ids';
import { getErrorMessageKey } from '@/lib/utils/errors';
import { RepositoryError } from '@/services/repositories/errors';
import { formatDate, formatDuration } from '@/lib/date/format';
import { translate } from '@/i18n';
import { enMessages } from '@/i18n/locales/en/common';

describe('cn', () => {
  it('merges conflicting Tailwind classes and drops falsy values', () => {
    expect(cn('p-2', false, 'p-4', 'text-foreground')).toBe('p-4 text-foreground');
  });
});

describe('createId', () => {
  it('returns unique non-empty identifiers', () => {
    const first = createId();
    const second = createId();
    expect(first).not.toBe(second);
    expect(first.length).toBeGreaterThan(0);
  });
});

describe('formatDuration', () => {
  it('formats milliseconds into compact labels', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(45 * 60_000)).toBe('45m');
    expect(formatDuration(2 * 3_600_000)).toBe('2h');
    expect(formatDuration((2 * 60 + 5) * 60_000)).toBe('2h 5m');
  });
});

describe('formatDate', () => {
  it('returns a dash for invalid input', () => {
    expect(formatDate('not-a-date')).toBe('—');
  });

  it('formats valid ISO dates', () => {
    expect(formatDate('2025-03-14T00:00:00Z', 'yyyy-MM-dd')).toBe('2025-03-14');
  });
});

describe('translate', () => {
  it('returns the Hindi string for Hindi and the English string otherwise while keeping ZUSTUDY brand name consistent', () => {
    expect(translate('en', 'app.name')).toBe('ZUSTUDY');
    expect(translate('hi', 'app.name')).toBe('ZUSTUDY');
    expect(translate('hi', 'nav.dashboard')).not.toBe(enMessages['nav.dashboard']);
  });
});

describe('getErrorMessageKey', () => {
  it('maps repository error codes to message keys', () => {
    expect(getErrorMessageKey(new RepositoryError('storage', 'full'))).toBe('errors.storage');
  });

  it('falls back to the unknown message for other errors', () => {
    expect(getErrorMessageKey(new Error('boom'))).toBe('errors.unknown');
  });
});
