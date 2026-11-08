import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
  ShieldCheck,
  Wand2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type { ScheduleOptimizationResult } from '@/types/domain';

interface ScheduleOptimizationSectionProps {
  optimizationResult: ScheduleOptimizationResult | null;
  protectManualDefault: boolean;
  onRunOptimization: (protectManualOverride?: boolean) => void;
  onToggleChangeSelection: (changeId: string) => void;
  onAcceptOptimization: () => Promise<void>;
  onDiscardOptimization: () => void;
}

export function ScheduleOptimizationSection({
  optimizationResult,
  protectManualDefault,
  onRunOptimization,
  onToggleChangeSelection,
  onAcceptOptimization,
  onDiscardOptimization,
}: ScheduleOptimizationSectionProps) {
  const { t } = useTranslation();
  const [protectManual, setProtectManual] = useState(protectManualDefault);
  const [isApplying, setIsApplying] = useState(false);

  const selectedCount =
    optimizationResult?.proposedChanges.filter((c) => c.selected).length ?? 0;

  async function handleConfirmApply() {
    setIsApplying(true);
    try {
      await onAcceptOptimization();
      notify.success(t('planner.optimize.appliedToast'));
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <div className="flex flex-col gap-6" data-testid="planner-optimization-section">
      {/* Control Header Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <SectionHeading
              title={t('planner.optimize.title')}
              description={t('planner.optimize.subtitle')}
            />

            <Button
              type="button"
              data-testid="run-schedule-optimization-button"
              leadingIcon={<Wand2 className="size-4" />}
              onClick={() => onRunOptimization(protectManual)}
            >
              {t('planner.optimize.runButton')}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-xs">
            <span className="flex items-center gap-2 font-medium text-foreground">
              <ShieldCheck aria-hidden="true" className="size-4 text-success" />
              {t('planner.optimize.safeguardsNote')}
            </span>

            <label className="flex items-center gap-2 font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                data-testid="optimize-protect-manual-checkbox"
                checked={protectManual}
                onChange={(e) => setProtectManual(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{t('planner.generate.protectManualLabel')}</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Optimization Results Preview */}
      {optimizationResult ? (
        <div
          data-testid="optimization-result-preview"
          className="flex flex-col gap-5 rounded-2xl border-2 border-primary/45 bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">{t('planner.preview.badge')}</Badge>
                <span className="text-xs text-foreground-soft numeric-tabular">
                  {t('planner.optimize.preservedSummary')
                    .replace('{manual}', String(optimizationResult.preservedManualCount))
                    .replace(
                      '{completed}',
                      String(optimizationResult.preservedCompletedCount),
                    )
                    .replace(
                      '{locked}',
                      String(optimizationResult.preservedLockedCount),
                    )}
                </span>
              </div>
              <h3 className="font-heading text-lg font-extrabold text-foreground">
                {t('planner.optimize.changesTitle').replace(
                  '{count}',
                  String(optimizationResult.proposedChanges.length),
                )}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="discard-optimization-button"
                leadingIcon={<X className="size-4" />}
                onClick={onDiscardOptimization}
              >
                {t('planner.optimize.discardButton')}
              </Button>

              {optimizationResult.proposedChanges.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  loading={isApplying}
                  disabled={selectedCount === 0}
                  data-testid="accept-optimization-button"
                  leadingIcon={<Check className="size-4" />}
                  onClick={() => void handleConfirmApply()}
                >
                  {t('planner.optimize.acceptSelectedButton').replace(
                    '{count}',
                    String(selectedCount),
                  )}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Detected Issues */}
          {optimizationResult.issuesDetected.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                {t('planner.optimize.issuesTitle').replace(
                  '{count}',
                  String(optimizationResult.issuesDetected.length),
                )}
              </h4>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {optimizationResult.issuesDetected.map((issue) => (
                  <div
                    key={issue.id}
                    className={cn(
                      'flex items-start gap-2.5 rounded-xl border p-3 text-xs',
                      issue.severity === 'warning'
                        ? 'border-warning/40 bg-warning/10'
                        : 'border-border bg-background/60',
                    )}
                  >
                    {issue.severity === 'warning' ? (
                      <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-warning"
                      />
                    ) : (
                      <Info
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-primary"
                      />
                    )}
                    <div>
                      <span className="block font-bold text-foreground">
                        {issue.title}
                      </span>
                      <p className="mt-0.5 text-foreground-soft">{issue.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Proposed Changes (Before vs After with Individual Checkboxes) */}
          {optimizationResult.proposedChanges.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="size-6 text-success" />}
              title={t('planner.optimize.noIssuesTitle')}
              description={t('planner.optimize.noIssuesDesc')}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {optimizationResult.proposedChanges.map((change) => {
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === change.colorKey) ??
                  SUBJECT_COLORS[0];

                return (
                  <div
                    key={change.id}
                    data-testid={`optimization-change-card-${change.id}`}
                    className={cn(
                      'flex flex-col gap-3 rounded-xl border p-4 transition-colors',
                      change.selected
                        ? 'border-primary/40 bg-background/70'
                        : 'border-border bg-background/30 opacity-65',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid={`toggle-optimization-change-${change.id}`}
                          checked={change.selected}
                          onChange={() => onToggleChangeSelection(change.id)}
                          className="mt-1 size-4 accent-primary"
                        />
                        <span
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-lg border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon iconKey={change.iconKey} className="size-4" />
                        </span>
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-heading text-sm font-bold text-foreground">
                              {change.subjectName}
                            </span>
                            {change.topicTitle ? (
                              <Badge variant="outline">{change.topicTitle}</Badge>
                            ) : null}
                            <Badge variant="primary" className="text-[10px]">
                              {change.changeType.replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="text-xs text-foreground-soft">{change.reason}</p>
                        </div>
                      </label>
                    </div>

                    {/* Before vs After Schedule Comparison Bar */}
                    <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface p-3 text-xs sm:grid-cols-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground-subtle">
                          {t('planner.optimize.beforeLabel')}
                        </span>
                        <span className="font-medium text-foreground-soft numeric-tabular">
                          {change.beforeSummary}
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5">
                        <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                          <ArrowRight className="size-3" />
                          {t('planner.optimize.afterLabel')}
                        </span>
                        <span className="font-bold text-foreground numeric-tabular">
                          {change.afterSummary}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
