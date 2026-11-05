import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="not-found-title"
      className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <p className="font-heading text-6xl font-bold text-primary">404</p>
      <h1 id="not-found-title" className="font-heading text-2xl font-bold text-foreground">
        {t('notFound.title')}
      </h1>
      <p className="text-muted">{t('notFound.description')}</p>
      <Link
        to={ROUTES.home}
        className="mt-2 rounded-lg bg-primary px-5 py-2.5 font-semibold text-background transition-transform hover:-translate-y-0.5"
      >
        {t('notFound.backHome')}
      </Link>
    </section>
  );
}
