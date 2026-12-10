'use client';

import { useLocale } from './i18n/LanguageProvider';

export function SkipLink() {
  const { t } = useLocale();
  return (
    <a href="#menu" className="skip-link">
      {t.a11y.skipToMenu}
    </a>
  );
}
