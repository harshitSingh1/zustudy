import { useMemo } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import type { PasswordStrength } from '@/features/auth/types/auth';
import { cn } from '@/lib/utils/cn';

function assessStrength(password: string): PasswordStrength {
  if (password.length < 8) {
    return 'too-short';
  }
  let score = 0;
  if (password.length >= 10) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (score <= 1) return 'weak';
  if (score === 2) return 'fair';
  if (score === 3) return 'good';
  return 'strong';
}

const strengthConfig: Record<PasswordStrength, { bars: number; labelKey: 'auth.password.weak' | 'auth.password.fair' | 'auth.password.good' | 'auth.password.strong' | null; barColor: string }> = {
  'too-short': { bars: 0, labelKey: null, barColor: 'bg-danger' },
  weak: { bars: 1, labelKey: 'auth.password.weak', barColor: 'bg-danger' },
  fair: { bars: 2, labelKey: 'auth.password.fair', barColor: 'bg-warning' },
  good: { bars: 3, labelKey: 'auth.password.good', barColor: 'bg-primary' },
  strong: { bars: 4, labelKey: 'auth.password.strong', barColor: 'bg-success' },
};

interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

export function PasswordStrengthIndicator({ password, className }: PasswordStrengthIndicatorProps) {
  const { t } = useTranslation();
  const strength = useMemo(() => assessStrength(password), [password]);
  const config = strengthConfig[strength];

  if (!password) {
    return null;
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)} aria-live="polite">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-micro ease-standard',
              index < config.bars ? config.barColor : 'bg-surface-hover',
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-foreground-subtle">
          {strength === 'too-short'
            ? t('auth.password.tooShort')
            : config.labelKey
              ? t(config.labelKey)
              : ''}
        </span>
      </div>
    </div>
  );
}
