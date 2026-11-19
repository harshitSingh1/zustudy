import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { useTranslation } from '../../i18n';
import type { ProFeatureKey } from '../../services/membership/membershipTypes';
import { useMembershipStore } from '../../store/useMembershipStore';
import { ProBadge } from './ProBadge';

export interface ProLockOverlayProps {
  featureKey: ProFeatureKey;
  title: string;
  description: string;
  ctaLabel?: string;
  children?: React.ReactNode;
  className?: string;
}

export const ProLockOverlay: React.FC<ProLockOverlayProps> = ({
  featureKey,
  title,
  description,
  ctaLabel,
  children,
  className = '',
}) => {
  const { t } = useTranslation();
  const openProFeatureDialog = useMembershipStore(
    (state) => state.openProFeatureDialog
  );

  return (
    <div
      data-testid={`pro-lock-overlay-${featureKey}`}
      className={`relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.06] via-surface-elevated to-indigo-500/[0.06] p-5 ${className}`}
    >
      {children ? (
        <div className="pointer-events-none select-none opacity-45">{children}</div>
      ) : null}

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h4 className="text-sm font-bold text-text-primary">{title}</h4>
            <ProBadge size="xs" />
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openProFeatureDialog(featureKey, title)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-amber-600 hover:to-orange-600 transition-all cursor-pointer"
        >
          <span>{ctaLabel ?? t('membership.cta.explorePro')}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
