import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HeartHandshake,
  RotateCcw,
  SkipForward,
  Sparkles,
  Split,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type {
  MissedSessionCandidate,
  MissedSessionRecoveryOverview,
  RecoverySessionProposal,
  RecoveryStrategy,
} from '@/types/domain';

interface MissedSessionRecoverySectionProps {
  recoveryOverview: MissedSessionRecoveryOverview;
  recoveryProposalsPreview: RecoverySessionProposal[] | null;
  todayKey: string;
  onProposeSingleRecovery: (
    candidate: MissedSessionCandidate,
    strategy: RecoveryStrategy,
    targetDate?: string,
  ) => RecoverySessionProposal | null;
  onGenerateBulkRecovery: () => void;
  onToggleProposalSelection: (proposalId: string) => void;
  onConfirmRecoveryProposals: () => Promise<void>;
  onClearRecoveryPreview: () => void;
  onSkipMissedSession: (candidate: MissedSessionCandidate) => Promise<void>;
  onDismissMissedSession: (candidate: MissedSessionCandidate) => Promise<void>;
}

export function MissedSessionRecoverySection({
  recoveryOverview,
  recoveryProposalsPreview,
  todayKey,
  onProposeSingleRecovery,
  onGenerateBulkRecovery,
  onToggleProposalSelection,
  onConfirmRecoveryProposals,
  onClearRecoveryPreview,
  onSkipMissedSession,
  onDismissMissedSession,
}: MissedSessionRecoverySectionProps) {
  const { t } = useTranslation();
  const [customDatesById, setCustomDatesById] = useState<Record<string, string>>({});
  const [isConfirming, setIsConfirming] = useState(false);

  const {
    actionableCandidates,
    totalOverdueCount,
    totalOutstandingMinutes,
    highPriorityOverdueCount,
    completedRecoveryCount,
    totalRecoveryScheduledCount,
    recoveryCompletionRate,
  } = recoveryOverview;

  function handleSelectStrategy(
    candidate: MissedSessionCandidate,
    strategy: RecoveryStrategy,
  ) {
    const chosenDate = customDatesById[candidate.occurrence.id] || todayKey;
    const proposal = onProposeSingleRecovery(
      candidate,
      strategy,
      strategy === 'selected_date' ? chosenDate : undefined,
    );
    if (!proposal) {
      notify.error(t('planner.recovery.noSlotFoundToast'));
    }
  }

  async function handleConfirmSaveRecovery() {
    setIsConfirming(true);
    try {
      await onConfirmRecoveryProposals();
      notify.success(t('planner.recovery.confirmedToast'));
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsConfirming(false);
    }
  }

  return (
    <div className="flex flex-col gap-6" data-testid="planner-recovery-section">
      {/* Encouraging Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/10 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
            <HeartHandshake aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h3 className="font-heading text-base font-extrabold text-foreground">
              {t('planner.recovery.bannerMessage')}
            </h3>
            <p className="mt-0.5 text-xs text-foreground-soft">
              {t('planner.recovery.subtitle')}
            </p>
          </div>
        </div>

        {actionableCandidates.length > 0 ? (
          <Button
            type="button"
            size="sm"
            data-testid="bulk-recover-all-button"
            leadingIcon={<Sparkles className="size-4" />}
            onClick={onGenerateBulkRecovery}
          >
            {t('planner.recovery.bulkRecoverButton').replace(
              '{count}',
              String(actionableCandidates.length),
            )}
          </Button>
        ) : null}
      </div>

      {/* Recovery Overview Metrics (Part E.14) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="recovery-metric-overdue-count">
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-foreground-subtle">
              {t('planner.recovery.metric.overdueCount')}
            </span>
            <span className="font-heading text-2xl font-extrabold text-foreground numeric-tabular">
              {totalOverdueCount}
            </span>
          </CardContent>
        </Card>

        <Card data-testid="recovery-metric-outstanding-time">
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-foreground-subtle">
              {t('planner.recovery.metric.outstandingTime')}
            </span>
            <span className="font-heading text-2xl font-extrabold text-foreground numeric-tabular">
              {formatDuration(totalOutstandingMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card data-testid="recovery-metric-high-priority">
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-foreground-subtle">
              {t('planner.recovery.metric.highPriority')}
            </span>
            <span className="font-heading text-2xl font-extrabold text-warning numeric-tabular">
              {highPriorityOverdueCount}
            </span>
          </CardContent>
        </Card>

        <Card data-testid="recovery-metric-completion-rate">
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-foreground-subtle">
              {t('planner.recovery.metric.completionRate')}
            </span>
            <span className="font-heading text-2xl font-extrabold text-success numeric-tabular">
              {recoveryCompletionRate}%
            </span>
            <span className="text-[11px] text-foreground-soft numeric-tabular">
              {t('planner.recovery.metric.completionRateSub')
                .replace('{completed}', String(completedRecoveryCount))
                .replace('{total}', String(totalRecoveryScheduledCount))}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Recovery Preview Confirmation Card (When user selects single or bulk recovery) */}
      {recoveryProposalsPreview && recoveryProposalsPreview.length > 0 ? (
        <section
          data-testid="recovery-proposals-preview"
          aria-label={t('planner.recovery.previewModalTitle')}
          className="flex flex-col gap-4 rounded-2xl border-2 border-primary/45 bg-surface p-5 shadow-card"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
            <div>
              <Badge variant="primary">{t('planner.preview.badge')}</Badge>
              <h3 className="mt-1 font-heading text-lg font-extrabold text-foreground">
                {t('planner.recovery.previewModalTitle')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('planner.recovery.previewModalDesc')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="cancel-recovery-preview-button"
                leadingIcon={<X className="size-4" />}
                onClick={onClearRecoveryPreview}
              >
                {t('subjects.form.cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                loading={isConfirming}
                data-testid="confirm-recovery-preview-button"
                leadingIcon={<Check className="size-4" />}
                onClick={() => void handleConfirmSaveRecovery()}
              >
                {t('planner.recovery.confirmRecoveryButton')}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {recoveryProposalsPreview.map((proposal) => (
              <label
                key={proposal.id}
                data-testid={`recovery-proposal-item-${proposal.missedCandidate.occurrence.id}`}
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center cursor-pointer',
                  proposal.selected
                    ? 'border-primary/40 bg-background/70'
                    : 'border-border bg-background/30 opacity-60',
                )}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={proposal.selected}
                    onChange={() => onToggleProposalSelection(proposal.id)}
                    className="mt-1 size-4 accent-primary"
                  />
                  <div>
                    <span className="font-heading text-sm font-bold text-foreground">
                      {proposal.missedCandidate.subjectName}
                      {proposal.missedCandidate.topicTitle
                        ? ` – ${proposal.missedCandidate.topicTitle}`
                        : ''}
                    </span>
                    <p className="mt-0.5 text-xs text-foreground-soft">
                      {proposal.explanation}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {proposal.proposedSessions.map((s) => (
                    <Badge key={s.id} variant="primary" className="numeric-tabular">
                      {s.date} · {s.startTime}–{s.endTime} ({s.plannedMinutes}m)
                    </Badge>
                  ))}
                </div>
              </label>
            ))}
          </div>
        </section>
      ) : null}

      {/* Overdue Sessions List */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
          <SectionHeading
            title={t('planner.recovery.title')}
            description={t('planner.recovery.subtitle')}
          />

          {actionableCandidates.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="size-6 text-success" />}
              title={t('planner.recovery.emptyTitle')}
              description={t('planner.recovery.emptyDesc')}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {actionableCandidates.map((candidate) => {
                const { occurrence } = candidate;
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === candidate.colorKey) ??
                  SUBJECT_COLORS[0];
                const customDateVal =
                  customDatesById[occurrence.id] || todayKey;

                return (
                  <div
                    key={occurrence.id}
                    data-testid={`missed-session-card-${occurrence.id}`}
                    className="flex flex-col gap-3.5 rounded-xl border border-border bg-background/50 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <span
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon
                            iconKey={candidate.iconKey}
                            className="size-5"
                          />
                        </span>

                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-heading text-sm font-bold text-foreground sm:text-base">
                              {candidate.subjectName}
                            </h4>
                            {candidate.topicTitle ? (
                              <Badge variant="outline">{candidate.topicTitle}</Badge>
                            ) : null}
                            <Badge
                              variant={
                                candidate.priority === 'high' ? 'primary' : 'default'
                              }
                            >
                              {candidate.priority}
                            </Badge>
                            <Badge variant="warning" className="numeric-tabular">
                              <AlertCircle className="size-3" />
                              {t('planner.recovery.daysOverdue').replace(
                                '{days}',
                                String(candidate.daysOverdue),
                              )}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3.5 text-warning" />
                              {t('planner.recovery.originalSlot')
                                .replace('{date}', candidate.originalDate)
                                .replace('{start}', candidate.originalStartTime)
                                .replace('{end}', candidate.originalEndTime)}
                            </span>
                            <span>·</span>
                            <span className="font-semibold text-foreground">
                              {formatDuration(candidate.plannedMinutes * 60_000)}
                            </span>
                            {candidate.examNames.length > 0 ? (
                              <>
                                <span>·</span>
                                <span>{candidate.examNames.join(', ')}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Intentional Skip & Dismiss */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          data-testid={`skip-missed-session-${occurrence.id}`}
                          leadingIcon={<SkipForward className="size-3.5" />}
                          onClick={() =>
                            void onSkipMissedSession(candidate).then(() => {
                              notify.info(t('planner.recovery.skippedToast'));
                            })
                          }
                        >
                          {t('planner.recovery.skipIntentionally')}
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          data-testid={`dismiss-missed-session-${occurrence.id}`}
                          onClick={() =>
                            void onDismissMissedSession(candidate).then(() => {
                              notify.info(t('planner.recovery.dismissedToast'));
                            })
                          }
                        >
                          {t('planner.recovery.dismissSuggestion')}
                        </Button>
                      </div>
                    </div>

                    {/* Recovery Action Buttons (Part E.13) */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      <Button
                        type="button"
                        size="xs"
                        data-testid={`recover-next-available-${occurrence.id}`}
                        leadingIcon={<RotateCcw className="size-3.5" />}
                        onClick={() =>
                          handleSelectStrategy(candidate, 'next_available')
                        }
                      >
                        {t('planner.recovery.strategy.next_available')}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        data-testid={`recover-preferred-period-${occurrence.id}`}
                        onClick={() =>
                          handleSelectStrategy(candidate, 'preferred_period')
                        }
                      >
                        {t('planner.recovery.strategy.preferred_period')}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        data-testid={`recover-tomorrow-${occurrence.id}`}
                        onClick={() => handleSelectStrategy(candidate, 'tomorrow')}
                      >
                        {t('planner.recovery.strategy.tomorrow')}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        data-testid={`recover-next-week-${occurrence.id}`}
                        onClick={() => handleSelectStrategy(candidate, 'next_week')}
                      >
                        {t('planner.recovery.strategy.next_week')}
                      </Button>

                      {candidate.plannedMinutes >= 40 ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          data-testid={`recover-split-${occurrence.id}`}
                          leadingIcon={<Split className="size-3.5" />}
                          onClick={() =>
                            handleSelectStrategy(candidate, 'split_sessions')
                          }
                        >
                          {t('planner.recovery.strategy.split_sessions')}
                        </Button>
                      ) : null}

                      {/* Move to Selected Date */}
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="date"
                          aria-label={t('planner.recovery.strategy.selected_date')}
                          min={todayKey}
                          value={customDateVal}
                          onChange={(e) =>
                            setCustomDatesById((prev) => ({
                              ...prev,
                              [occurrence.id]: e.target.value,
                            }))
                          }
                          className="h-7 w-34 text-xs"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          data-testid={`recover-selected-date-${occurrence.id}`}
                          leadingIcon={<Calendar className="size-3.5" />}
                          onClick={() =>
                            handleSelectStrategy(candidate, 'selected_date')
                          }
                        >
                          {t('planner.recovery.strategy.selected_date')}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
