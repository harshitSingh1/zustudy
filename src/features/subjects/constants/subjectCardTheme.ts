import type { SubjectColorKey } from '@/types/domain';

export interface SubjectCardThemeTokens {
  cardClass: string;
  iconWrapClass: string;
  pillClass: string;
}

export const SUBJECT_CARD_THEME: Record<SubjectColorKey, SubjectCardThemeTokens> = {
  sky: {
    cardClass:
      'border-sky-500/25 bg-gradient-to-br from-sky-500/10 via-surface to-indigo-500/5 hover:border-sky-500/50',
    iconWrapClass:
      'border-sky-500/35 bg-sky-500/15 text-sky-600 dark:text-sky-300 shadow-sm',
    pillClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  violet: {
    cardClass:
      'border-violet-500/25 bg-gradient-to-br from-violet-500/10 via-surface to-purple-500/5 hover:border-violet-500/50',
    iconWrapClass:
      'border-violet-500/35 bg-violet-500/15 text-violet-600 dark:text-violet-300 shadow-sm',
    pillClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
  },
  mint: {
    cardClass:
      'border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-surface to-teal-500/5 hover:border-emerald-500/50',
    iconWrapClass:
      'border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 shadow-sm',
    pillClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    cardClass:
      'border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-surface to-orange-500/5 hover:border-amber-500/50',
    iconWrapClass:
      'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300 shadow-sm',
    pillClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  pink: {
    cardClass:
      'border-pink-500/25 bg-gradient-to-br from-pink-500/10 via-surface to-rose-500/5 hover:border-pink-500/50',
    iconWrapClass:
      'border-pink-500/35 bg-pink-500/15 text-pink-600 dark:text-pink-300 shadow-sm',
    pillClass: 'bg-pink-500/12 text-pink-700 dark:text-pink-300',
  },
  rose: {
    cardClass:
      'border-rose-500/25 bg-gradient-to-br from-rose-500/10 via-surface to-pink-500/5 hover:border-rose-500/50',
    iconWrapClass:
      'border-rose-500/35 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-sm',
    pillClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  },
};

export function getSubjectCardTheme(colorKey?: SubjectColorKey): SubjectCardThemeTokens {
  if (colorKey && colorKey in SUBJECT_CARD_THEME) {
    return SUBJECT_CARD_THEME[colorKey];
  }
  return SUBJECT_CARD_THEME.sky;
}
