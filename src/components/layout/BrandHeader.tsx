import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';

export function BrandHeader() {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center px-4 md:px-6">
        <Link
          to={ROUTES.home}
          className="flex items-center gap-2 rounded-md font-heading text-lg font-bold text-foreground transition-opacity hover:opacity-80"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-background">
            <GraduationCap aria-hidden size={18} />
          </span>
          {t('app.name')}
        </Link>
      </div>
    </header>
  );
}
