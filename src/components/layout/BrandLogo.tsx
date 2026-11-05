import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

interface BrandLogoProps {
  collapsed: boolean;
  className?: string;
}

export function BrandLogo({ collapsed, className }: BrandLogoProps) {
  const { t } = useTranslation();

  return (
    <Link
      to={ROUTES.dashboard}
      className={cn(
        'flex items-center gap-2.5 rounded-lg font-heading font-bold text-foreground transition-opacity hover:opacity-80',
        collapsed && 'justify-center',
        className,
      )}
      aria-label={t('app.name')}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-focus text-background shadow-glow-primary">
        <GraduationCap aria-hidden="true" className="size-5" />
      </span>
      {!collapsed && (
        <span className="flex flex-col leading-tight">
          <span className="text-base">{t('app.name')}</span>
          <span className="text-xs font-normal text-foreground-subtle">{t('shell.appSubtitle')}</span>
        </span>
      )}
    </Link>
  );
}
