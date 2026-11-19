import React from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { useTranslation } from '../../i18n';

export interface ProBadgeProps {
  variant?: 'default' | 'subtle' | 'collection' | 'active';
  size?: 'xs' | 'sm' | 'md';
  label?: string;
  showIcon?: boolean;
  className?: string;
}

export const ProBadge: React.FC<ProBadgeProps> = ({
  variant = 'default',
  size = 'xs',
  label,
  showIcon = true,
  className = '',
}) => {
  const { t } = useTranslation();

  const resolvedLabel =
    label ??
    (variant === 'collection'
      ? t('membership.badge.proCollection')
      : t('membership.badge.pro'));

  const sizeClasses: Record<'xs' | 'sm' | 'md', string> = {
    xs: 'px-2 py-0.5 text-[10px] gap-1',
    sm: 'px-2.5 py-0.5 text-[11px] gap-1.5',
    md: 'px-3 py-1 text-xs gap-1.5',
  };

  const variantClasses: Record<
    'default' | 'subtle' | 'collection' | 'active',
    string
  > = {
    default:
      'bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-400/50 dark:border-amber-400/40 shadow-2xs',
    subtle:
      'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25',
    collection:
      'bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-amber-500/20 text-indigo-700 dark:text-amber-200 border border-indigo-400/40 dark:border-amber-400/40',
    active:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
  };

  const iconSize = size === 'xs' ? 'h-2.5 w-2.5' : size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  return (
    <span
      data-testid="pro-badge"
      className={`inline-flex items-center rounded-full font-extrabold uppercase tracking-wider select-none ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
    >
      {showIcon ? (
        variant === 'collection' ? (
          <Sparkles className={`${iconSize} shrink-0`} aria-hidden="true" />
        ) : (
          <Crown className={`${iconSize} shrink-0`} aria-hidden="true" />
        )
      ) : null}
      <span>{resolvedLabel}</span>
    </span>
  );
};
