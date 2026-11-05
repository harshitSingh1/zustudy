import { Sparkles } from 'lucide-react';
import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';

interface ModulePlaceholderProps {
  titleKey: TranslationKey;
}

export function ModulePlaceholder({ titleKey }: ModulePlaceholderProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const params = useParams();
  const paramEntries = Object.entries(params);

  return (
    <section
      aria-labelledby="module-placeholder-title"
      className="mx-auto flex min-h-[60dvh] max-w-2xl flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface px-3 py-1 text-sm text-muted">
        <Sparkles aria-hidden size={14} className="text-achievement" />
        {t('placeholder.badge')}
      </span>
      <h1 id="module-placeholder-title" className="font-heading text-3xl font-bold text-foreground md:text-4xl">
        {t(titleKey)}
      </h1>
      <p className="max-w-md text-muted">{t('placeholder.description')}</p>
      <p className="font-mono text-sm text-muted">{location.pathname}</p>
      {paramEntries.length > 0 && (
        <dl className="flex flex-wrap justify-center gap-2 text-sm">
          {paramEntries.map(([name, value]) => (
            <div key={name} className="rounded-md border border-border bg-surface px-3 py-1">
              <dt className="inline text-muted">{name}: </dt>
              <dd className="inline font-mono text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
