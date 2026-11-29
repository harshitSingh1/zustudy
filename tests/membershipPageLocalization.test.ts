import { describe, expect, it } from 'vitest';
import { enCommerce } from '@/i18n/locales/en/commerce';
import { hiCommerce } from '@/i18n/locales/hi/commerce';
import { hinglishCommerce } from '@/i18n/locales/hinglish/commerce';
import { computeProPeriodWindow } from '@/services/commerce/calendarDuration';
describe('Membership dashboard localization and stacking', () => {
  it('translates every new Pro dashboard label in all three languages', () => {
    const keys = Object.keys(enCommerce).filter(key => key.startsWith('commerce.pro.')) as (keyof typeof enCommerce)[];
    expect(keys.length).toBeGreaterThan(20);
    for (const key of keys) {
      expect(hiCommerce[key].trim()).not.toBe('');
      expect(hinglishCommerce[key].trim()).not.toBe('');
    }
  });
  it('appends three successive plans to the previous expiration', () => {
    const now = new Date('2026-11-29T00:00:00Z');
    let expiry = '2027-11-22T00:00:00.000Z';
    for (const months of [1, 3, 12]) {
      const period = computeProPeriodWindow({ existingTier: 'pro', existingStatus: 'active', existingExpiresAt: expiry, durationMonths: months, now });
      expect(period.startsAt).toBe(expiry);
      expiry = period.endsAt;
    }
    expect(expiry).toBe('2029-03-22T00:00:00.000Z');
  });
});
