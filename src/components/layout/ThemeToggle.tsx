import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { usePreferenceStore } from '@/store/usePreferenceStore';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { t } = useTranslation();
  const theme = usePreferenceStore((state) => state.preference.theme ?? 'light');
  const toggleTheme = usePreferenceStore((state) => state.toggleTheme);

  const isDark = theme === 'dark';
  const actionLabel = isDark
    ? t('shell.theme.switchToLight')
    : t('shell.theme.switchToDark');
  const currentModeLabel = isDark
    ? t('shell.theme.darkActive')
    : t('shell.theme.lightActive');

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      data-testid="theme-toggle"
      aria-label={actionLabel}
      aria-pressed={isDark}
      title={`${actionLabel} (${currentModeLabel})`}
      onClick={() => void toggleTheme()}
      className={cn(
        'text-foreground-soft hover:text-foreground',
        className,
      )}
    >
      {isDark ? (
        <Sun aria-hidden="true" className="size-4 text-achievement" />
      ) : (
        <Moon aria-hidden="true" className="size-4 text-primary" />
      )}
    </Button>
  );
}
