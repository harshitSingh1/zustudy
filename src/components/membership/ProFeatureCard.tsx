import React from 'react';
import { ArrowRight, CheckCircle2, Crown, Lock } from 'lucide-react';
import { useTranslation } from '../../i18n';
import type { ProFeatureKey } from '../../services/membership/membershipTypes';
import { useMembershipStore } from '../../store/useMembershipStore';
import { ProBadge } from './ProBadge';

export interface ProFeatureCardProps {
  featureKey: ProFeatureKey;
  title: string;
  description: string;
  highlights?: readonly string[];
  ctaLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const ProFeatureCard: React.FC<ProFeatureCardProps> = ({
  featureKey,
  title,
  description,
  highlights = [],
  ctaLabel,
  onAction,
  className = '',
}) => {
  const { t } = useTranslation();
  const openProFeatureDialog = useMembershipStore(
    (state) => state.openProFeatureDialog
  );

  const handleTrigger = () => {
    if (onAction) {
      onAction();
      return;
    }
    openProFeatureDialog(featureKey, title);
  };

  return (
    <div
      data-testid={`pro-feature-card-${featureKey}`}
      className={`rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/[0.08] via-surface-elevated to-indigo-500/[0.08] p-5 shadow-xs ${className}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Crown className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="text-base font-extrabold text-text-primary">{title}</h3>
            <ProBadge size="xs" />
          </div>

          <p className="max-w-2xl text-xs leading-relaxed text-text-secondary sm:text-sm">
            {description}
          </p>

          {highlights.length > 0 ? (
            <ul className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
              {highlights.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs text-text-secondary"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={handleTrigger}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-amber-600 hover:to-orange-600 transition-all cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ctaLabel ?? t('membership.cta.explorePro')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
