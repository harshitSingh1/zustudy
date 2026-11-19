import type { PlanCode } from './commerceTypes';

export const PLAN_DURATION_MONTHS: Record<PlanCode, number> = {
  pro_monthly: 1,
  pro_quarterly: 3,
  pro_annual: 12,
};

/**
 * Adds exact calendar months in UTC, clamping day-of-month cleanly for month-end
 * dates and leap years (e.g. Jan 31 + 1 month -> Feb 28 or Feb 29 in leap year;
 * Feb 29, 2028 + 12 months -> Feb 28, 2029).
 */
export function addCalendarMonthsUtc(baseDateInput: Date | string, monthsToAdd: number): Date {
  const base = typeof baseDateInput === 'string' ? new Date(baseDateInput) : new Date(baseDateInput.getTime());
  if (Number.isNaN(base.getTime())) {
    throw new Error('Invalid base date for calendar month calculation');
  }
  if (!Number.isInteger(monthsToAdd) || monthsToAdd <= 0) {
    throw new Error('monthsToAdd must be a positive integer');
  }

  const startYear = base.getUTCFullYear();
  const startMonth = base.getUTCMonth();
  const startDay = base.getUTCDate();
  const hours = base.getUTCHours();
  const minutes = base.getUTCMinutes();
  const seconds = base.getUTCSeconds();
  const ms = base.getUTCMilliseconds();

  const totalMonths = startYear * 12 + startMonth + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;

  // Day 0 of (targetMonth + 1) yields the last day of targetMonth
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(startDay, daysInTargetMonth);

  return new Date(Date.UTC(targetYear, targetMonth, clampedDay, hours, minutes, seconds, ms));
}

/**
 * Computes the new subscription window.
 * If the user currently has an active Pro entitlement whose expiresAt is in the future,
 * duration is appended directly onto existingExpiresAt so remaining days are never lost.
 */
export function computeProPeriodWindow(params: {
  existingTier: 'free' | 'pro';
  existingStatus: string;
  existingExpiresAt: string | null;
  durationMonths: number;
  now?: Date;
}): { startsAt: string; endsAt: string; wasExtended: boolean } {
  const now = params.now ?? new Date();
  const existingEnd = params.existingExpiresAt ? new Date(params.existingExpiresAt) : null;

  const canExtend =
    params.existingTier === 'pro' &&
    params.existingStatus === 'active' &&
    existingEnd !== null &&
    !Number.isNaN(existingEnd.getTime()) &&
    existingEnd.getTime() > now.getTime();

  const anchor = canExtend && existingEnd ? existingEnd : now;
  const endsAtDate = addCalendarMonthsUtc(anchor, params.durationMonths);

  return {
    startsAt: anchor.toISOString(),
    endsAt: endsAtDate.toISOString(),
    wasExtended: canExtend,
  };
}
