import { format, isValid, parseISO } from 'date-fns';

export type DateInput = Date | string | number | null | undefined;

const EMPTY_VALUE = '—';

export function toValidDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  return isValid(date) ? date : null;
}

export function formatDate(value: DateInput, pattern = 'd MMM yyyy'): string {
  const date = toValidDate(value);
  return date ? format(date, pattern) : EMPTY_VALUE;
}

export function formatTime(value: DateInput): string {
  return formatDate(value, 'HH:mm');
}

export function formatDuration(milliseconds: number): string {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return '0m';
  }

  const totalMinutes = Math.floor(milliseconds / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}
