import type { Language } from '@/types/common';
import { enMessages } from '@/i18n/locales/en/common';
import { hiMessages } from '@/i18n/locales/hi/common';
import type { Messages, TranslationKey } from '@/i18n/types';

const messagesByLanguage: Record<Language, Messages> = {
  en: enMessages,
  hi: hiMessages,
};

export function translate(language: Language, key: TranslationKey): string {
  return messagesByLanguage[language][key];
}

export type { TranslationKey } from '@/i18n/types';
