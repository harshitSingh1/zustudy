import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';

export function AuthDivider({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">{t('auth.or')}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
