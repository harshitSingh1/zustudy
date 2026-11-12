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
  const dictionary = messagesByLanguage[language] ?? enMessages;
  const raw = dictionary[key as TranslationKey] ?? enMessages[key as TranslationKey];

  // If translation is missing: never display raw technical dot identifiers (e.g. 'pwa.key') to users.
  // Return empty string so caller fallbacks (t(k) || 'Human text') activate, or return key if plain text.
  const resolved = raw ?? (typeof key === 'string' && key.includes('.') ? '' : String(key));

  if (!params) return resolved;
  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    resolved,
  );
}

export { useTranslation } from '@/hooks/useTranslation';
export type { TranslationKey } from '@/i18n/types';

