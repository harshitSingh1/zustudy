import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useTranslation } from '../../i18n';
import type { ProFeatureKey } from '../../services/membership/membershipTypes';
import { useMembershipStore } from '../../store/useMembershipStore';
import { ProBadge } from './ProBadge';

export interface UpgradePromptProps {
  featureKey: ProFeatureKey;
  title: string;
  description: string;
  ctaLabel?: string;
  compact?: boolean;
  className?: string;
}

export const UpgradePrompt: React.FC<UpgradePromptProps> = ({
  featureKey,
  title,
  description,
  ctaLabel,
  compact = false,
  className = '',
}) => {
  const { t } = useTranslation();
  const isPro = useMembershipStore((state) => state.entitlements.isPro);
  const openProFeatureDialog = useMembershipStore(
    (state) => state.openProFeatureDialog
  );

  if (isPro) {
    return null;
  }

  return (
    <div
      data-testid={`upgrade-prompt-${featureKey}`}
      className={`rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-indigo-500/10 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } ${className}`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
            <h4 className="text-sm font-bold text-text-primary">{title}</h4>
            <ProBadge size="xs" />
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openProFeatureDialog(featureKey, title)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:from-amber-600 hover:to-orange-600 transition-all cursor-pointer"
        >
          <span>{ctaLabel ?? t('membership.cta.explorePro')}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
