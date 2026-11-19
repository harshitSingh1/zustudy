import React, { useEffect } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Crown, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { ROUTES } from '../../lib/constants/routes';
import { PRO_FEATURE_CATALOG } from '../../services/membership/membershipPolicy';
import { useMembershipStore } from '../../store/useMembershipStore';
import { ProBadge } from './ProBadge';

export const ProFeatureDialog: React.FC = () => {
  const { t } = useTranslation();
  const inRouter = useInRouterContext();
  const activeDialogFeature = useMembershipStore(
    (state) => state.activeDialogFeature
  );
  const activeDialogContextTitle = useMembershipStore(
    (state) => state.activeDialogContextTitle
  );
  const closeProFeatureDialog = useMembershipStore(
    (state) => state.closeProFeatureDialog
  );
  const entitlements = useMembershipStore((state) => state.entitlements);

  useEffect(() => {
    if (!activeDialogFeature) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeProFeatureDialog();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDialogFeature, closeProFeatureDialog]);

  if (!activeDialogFeature) {
    return null;
  }

  const catalogItem =
    PRO_FEATURE_CATALOG[activeDialogFeature] ??
    PRO_FEATURE_CATALOG.full_topic_question_bank;

  const comparisonRows = [
    {
      label: t('membership.comparison.topicQuestions.label'),
      free: t('membership.comparison.topicQuestions.free'),
      pro: t('membership.comparison.topicQuestions.pro'),
      highlight: activeDialogFeature === 'full_topic_question_bank',
    },
    {
      label: t('membership.comparison.planner.label'),
      free: t('membership.comparison.planner.free'),
      pro: t('membership.comparison.planner.pro'),
      highlight: activeDialogFeature === 'extended_study_planner',
    },
    {
      label: t('membership.comparison.knockout.label'),
      free: t('membership.comparison.knockout.free'),
      pro: t('membership.comparison.knockout.pro'),
      highlight: false,
    },
    {
      label: t('membership.comparison.speedMath.label'),
      free: t('membership.comparison.speedMath.free'),
      pro: t('membership.comparison.speedMath.pro'),
      highlight: activeDialogFeature === 'endless_survival',
    },
    {
      label: t('membership.comparison.studyRooms.label'),
      free: t('membership.comparison.studyRooms.free'),
      pro: t('membership.comparison.studyRooms.pro'),
      highlight:
        activeDialogFeature === 'private_study_rooms' ||
        activeDialogFeature === 'multi_study_rooms',
    },
    {
      label: t('membership.comparison.analytics.label'),
      free: t('membership.comparison.analytics.free'),
      pro: t('membership.comparison.analytics.pro'),
      highlight: activeDialogFeature === 'advanced_analytics',
    },
    {
      label: t('membership.comparison.insights.label'),
      free: t('membership.comparison.insights.free'),
      pro: t('membership.comparison.insights.pro'),
      highlight: activeDialogFeature === 'advanced_insights',
    },
    {
      label: t('membership.comparison.cosmetics.label'),
      free: t('membership.comparison.cosmetics.free'),
      pro: t('membership.comparison.cosmetics.pro'),
      highlight: activeDialogFeature === 'pro_cosmetics',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-feature-dialog-title"
      data-testid="pro-feature-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeProFeatureDialog();
        }
      }}
    >
      <div className="dialog-scrollbar relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border-strong bg-surface p-6 text-foreground shadow-2xl sm:p-7">
        {/* Close Button */}
        <button
          type="button"
          onClick={closeProFeatureDialog}
          aria-label={t('membership.cta.closeDialog')}
          className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-elevated text-foreground-soft hover:bg-surface-hover hover:text-foreground transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="space-y-3 pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-500">
              <Crown className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {t('membership.dialog.eyebrow')}
            </span>
            <ProBadge size="xs" />
          </div>

          <h2
            id="pro-feature-dialog-title"
            className="text-xl font-extrabold text-text-primary sm:text-2xl"
          >
            {activeDialogContextTitle || t(catalogItem.titleKey)}
          </h2>

          <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
            {t(catalogItem.descriptionKey)}
          </p>
        </div>

        {/* Highlights for the active feature */}
        <div className="mt-5 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('membership.dialog.highlightsHeading')}</span>
          </div>
          <ul className="space-y-2">
            {catalogItem.highlightKeys.map((hKey) => (
              <li
                key={hKey}
                className="flex items-start gap-2.5 text-xs font-medium text-text-primary sm:text-sm"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                  aria-hidden="true"
                />
                <span>{t(hKey)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Free vs Pro Comparison Table */}
        <div className="mt-6">
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-text-secondary">
            {t('membership.dialog.comparisonHeading')}
          </h3>

          <div className="overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-elevated text-[11px] font-extrabold uppercase tracking-wider text-foreground-soft">
                  <th className="px-3.5 py-2.5">
                    {t('membership.comparison.featureCol')}
                  </th>
                  <th className="px-3.5 py-2.5">
                    {t('membership.comparison.freeCol')}
                  </th>
                  <th className="px-3.5 py-2.5 text-amber-600 dark:text-amber-400">
                    {t('membership.comparison.proCol')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {comparisonRows.map((row) => (
                  <tr
                    key={row.label}
                    className={
                      row.highlight
                        ? 'bg-amber-500/10 font-semibold'
                        : 'bg-surface'
                    }
                  >
                    <td className="px-3.5 py-2.5 font-semibold text-foreground">
                      {row.label}
                    </td>
                    <td className="px-3.5 py-2.5 text-foreground-soft">
                      {row.free}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-amber-700 dark:text-amber-300">
                      {row.pro}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Fair Play Guarantee Banner */}
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3.5 text-xs text-emerald-900 dark:text-emerald-200">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">{t('membership.dialog.fairnessNote')}</p>
            <p className="text-[11px] opacity-90">
              {entitlements.isPro
                ? t('membership.dialog.statusBanner.pro')
                : t('membership.dialog.statusBanner.free')}
            </p>
          </div>
        </div>

        {/* Footer actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeProFeatureDialog}
            className="inline-flex items-center justify-center rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
          >
            {entitlements.isPro
              ? t('membership.cta.closeDialog')
              : t('membership.cta.continueFree')}
          </button>
          {inRouter && (
            <Link
              to={ROUTES.membership}
              onClick={closeProFeatureDialog}
              data-testid="pro-dialog-view-plans-link"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {entitlements.isPro
                  ? t('commerce.membership.extendPro')
                  : t('commerce.membership.eyebrow')}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
