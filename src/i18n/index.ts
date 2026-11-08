import type { Language } from '@/types/common';
import { enMessages } from '@/i18n/locales/en/common';
import { hiMessages } from '@/i18n/locales/hi/common';
import { hinglishMessages } from '@/i18n/locales/hinglish/common';
import type { Messages, TranslationKey } from '@/i18n/types';

const messagesByLanguage: Record<Language, Messages> = {
  en: enMessages,
  hi: hiMessages,
  hinglish: hinglishMessages,
};

export function translate(
  language: Language,
  key: TranslationKey | (string & {}),
  params?: Record<string, string | number>,
): string {
  const raw = messagesByLanguage[language][key as TranslationKey] ?? key;
  if (!params) return raw;
  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    raw,
  );
}

export { useTranslation } from '@/hooks/useTranslation';
export type { TranslationKey } from '@/i18n/types';

