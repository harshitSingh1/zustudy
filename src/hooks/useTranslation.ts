import { useCallback } from 'react';
import { translate, type TranslationKey } from '@/i18n';
import { usePreferenceStore } from '@/store/usePreferenceStore';

export function useTranslation() {
  const language = usePreferenceStore((state) => state.preference.interfaceLanguage);
  const t = useCallback((key: TranslationKey) => translate(language, key), [language]);
  return { t, language };
}
