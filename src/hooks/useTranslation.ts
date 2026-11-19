import { useCallback } from 'react';
import { translate } from '@/i18n/translate';
import type { TranslationKey } from '@/i18n/types';
import { usePreferenceStore } from '@/store/usePreferenceStore';

export function useTranslation() {
  const language = usePreferenceStore((state) => state.preference.interfaceLanguage);
  const t = useCallback(
    (
      key: TranslationKey | (string & {}),
      params?: Record<string, string | number>,
    ) => translate(language, key, params),
    [language],
  );
  return { t, language };
}
