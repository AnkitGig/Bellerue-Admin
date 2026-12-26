import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
// English text is the key; missing translations fall back to English.
export function useUiText() {
  const { t } = useTranslation();
  return useCallback((text: string): string => t(text, { keySeparator: false, nsSeparator: false, defaultValue: text }), [t]);
}
