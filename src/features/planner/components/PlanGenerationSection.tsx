import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Info,
  Lock,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import {
  STUDY_PERIOD_OPTIONS,
  SUBJECT_COLORS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type {
  PlanningHorizonPreset,
  PlanningRequest,
  ProposedSchedulePlan,
  ProposedStudySession,
  RevisionFrequencyPreference,
  StudyPeriodKey,
  SubjectPriorityScoreBreakdown,
  SubjectWithMetrics,
} from '@/types/domain';

interface PlanGenerationSectionProps {
  requestDraft: PlanningRequest;
  subjectsWithMetrics: SubjectWithMetrics[];
  priorityBreakdowns: SubjectPriorityScoreBreakdown[];
  proposedPlan: ProposedSchedulePlan | null;
  onUpdateDraft: (updates: Partial<PlanningRequest>) => void;
  onSelectHorizonPreset: (preset: PlanningHorizonPreset) => void;
  onGeneratePreview: () => void;
  onToggleSessionSelection: (sessionId: string) => void;
  onRemoveSession: (sessionId: string) => void;
  onToggleSessionLock: (sessionId: string) => void;
  onUpdateSessionTime: (
    sessionId: string,
    newDate: string,
    newStartTime: string,
    newEndTime: string,
  ) => void;
  onExcludeSubjectFromPreview: (subjectId: string) => void;
  onAcceptPlan: () => Promise<void>;
  onRejectPlan: () => void;
}

export function PlanGenerationSection({
  requestDraft,
  subjectsWithMetrics,
  priorityBreakdowns,
  proposedPlan,
  onUpdateDraft,
  onSelectHorizonPreset,
  onGeneratePreview,
  onToggleSessionSelection,
  onRemoveSession,
  onToggleSessionLock,
  onUpdateSessionTime,
  onExcludeSubjectFromPreview,
  onAcceptPlan,
  onRejectPlan,
}: PlanGenerationSectionProps) {
  const { t } = useTranslation();
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const activeSubjects = subjectsWithMetrics.filter((s) => s.subject.isActive);
  const includedSet = new Set(requestDraft.includedSubjectIds);

  function handleToggleSubject(subjectId: string) {
    const next = new Set(requestDraft.includedSubjectIds);
    if (next.has(subjectId)) {
      next.delete(subjectId);
    } else {
      next.add(subjectId);
    }
    onUpdateDraft({ includedSubjectIds: Array.from(next) });
  }

  function handleTogglePeriod(periodKey: StudyPeriodKey) {
    const next = new Set(requestDraft.preferredPeriods);
    if (next.has(periodKey)) {
      next.delete(periodKey);
    } else {
      next.add(periodKey);
    }
    onUpdateDraft({ preferredPeriods: Array.from(next) });
  }

  function handleStartEditingSession(session: ProposedStudySession) {
    setEditingSessionId(session.id);
    setEditDate(session.date);
    setEditStartTime(session.startTime);
    setEditEndTime(session.endTime);
  }

  function handleSaveSessionTime(sessionId: string) {
    if (!editDate || !editStartTime || !editEndTime || editEndTime <= editStartTime) {
      notify.error(t('errors.validation'));
      return;
    }
    onUpdateSessionTime(sessionId, editDate, editStartTime, editEndTime);
    setEditingSessionId(null);
  }

  async function handleConfirmSavePlan() {
    setIsSaving(true);
    try {
      await onAcceptPlan();
      notify.success(t('planner.preview.savedToast'));
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsSaving(false);
    }
  }

  // Group proposed sessions by date for the daily preview
  const proposedDates = proposedPlan
    ? Array.from(
        new Set([
          ...proposedPlan.proposedSessions.map((s) => s.date),
          ...proposedPlan.keptExistingOccurrences.map((o) => o.date),
        ]),
      ).sort()
    : [];

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Plan Generation Setup Form */}
      <Card data-testid="planner-generation-config-card">
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <SectionHeading
            title={t('planner.generate.configTitle')}
            description={t('planner.generate.configSubtitle')}
          />

          {/* Horizon Preset Buttons */}
          <div className="flex flex-col gap-2">
            <Label>{t('planner.generate.horizonLabel')}</Label>
            <div className="flex flex-wrap items-center gap-2">
              {(
                ['today', 'tomorrow', 'next_7_days', 'custom'] as PlanningHorizonPreset[]
              ).map((preset) => {
                const active = requestDraft.horizonPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`horizon-preset-${preset}`}
                    onClick={() => onSelectHorizonPreset(preset)}
                    className={cn(
                      'rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-background/60 text-foreground-soft hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    {t(`planner.generate.horizon.${preset}` as Parameters<typeof t>[0])}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Range + Numeric Controls */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-start-date">{t('planner.generate.startDate')}</Label>
              <Input
                id="planner-start-date"
                data-testid="planner-start-date-input"
                type="date"
                value={requestDraft.startDate}
                onChange={(e) =>
                  onUpdateDraft({
                    horizonPreset: 'custom',
                    startDate: e.target.value,
                    endDate:
                      e.target.value > requestDraft.endDate
                        ? e.target.value
                        : requestDraft.endDate,
                  })
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-end-date">{t('planner.generate.endDate')}</Label>
              <Input
                id="planner-end-date"
                data-testid="planner-end-date-input"
                type="date"
                min={requestDraft.startDate}
                value={requestDraft.endDate}
                onChange={(e) =>
                  onUpdateDraft({
                    horizonPreset: 'custom',
                    endDate: e.target.value,
                  })
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-daily-target">
                {t('planner.generate.dailyTargetLabel')}
              </Label>
              <Input
                id="planner-daily-target"
                data-testid="planner-daily-target-input"
                type="number"
                min={30}
                max={720}
                step={15}
                value={requestDraft.dailyStudyTargetMinutes}
                onChange={(e) =>
                  onUpdateDraft({
                    dailyStudyTargetMinutes: Math.max(
                      30,
                      Math.min(720, Number(e.target.value) || 60),
                    ),
                  })
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-session-duration">
                {t('planner.generate.sessionDurationLabel')}
              </Label>
              <Input
                id="planner-session-duration"
                data-testid="planner-session-duration-input"
                type="number"
                min={20}
                max={180}
                step={5}
                value={requestDraft.preferredSessionDurationMinutes}
                onChange={(e) =>
                  onUpdateDraft({
                    preferredSessionDurationMinutes: Math.max(
                      20,
                      Math.min(180, Number(e.target.value) || 45),
                    ),
                  })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-break-duration">
                {t('planner.generate.breakDurationLabel')}
              </Label>
              <Input
                id="planner-break-duration"
                type="number"
                min={0}
                max={45}
                step={5}
                value={requestDraft.breakDurationMinutes}
                onChange={(e) =>
                  onUpdateDraft({
                    breakDurationMinutes: Math.max(
                      0,
                      Math.min(45, Number(e.target.value) || 0),
                    ),
                  })
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-max-subjects">
                {t('planner.generate.maxSubjectsPerDayLabel')}
              </Label>
              <Input
                id="planner-max-subjects"
                type="number"
                min={1}
                max={8}
                step={1}
                value={requestDraft.maxSubjectsPerDay}
                onChange={(e) =>
                  onUpdateDraft({
                    maxSubjectsPerDay: Math.max(
                      1,
                      Math.min(8, Number(e.target.value) || 3),
                    ),
                  })
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="planner-revision-frequency">
                {t('planner.generate.revisionFrequencyLabel')}
              </Label>
              <select
                id="planner-revision-frequency"
                value={requestDraft.revisionFrequency}
                onChange={(e) =>
                  onUpdateDraft({
                    revisionFrequency: e.target.value as RevisionFrequencyPreference,
                  })
                }
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="low">
                  {t('planner.generate.revisionFrequency.low')}
                </option>
                <option value="balanced">
                  {t('planner.generate.revisionFrequency.balanced')}
                </option>
                <option value="high">
                  {t('planner.generate.revisionFrequency.high')}
                </option>
              </select>
            </div>
          </div>

          {/* Preferred Study Periods */}
          <div className="flex flex-col gap-2">
            <Label>{t('planner.generate.preferredPeriodsLabel')}</Label>
            <div className="flex flex-wrap gap-2">
              {STUDY_PERIOD_OPTIONS.map((period) => {
                const selected = requestDraft.preferredPeriods.includes(period.key);
                return (
                  <button
                    key={period.key}
                    type="button"
                    onClick={() => handleTogglePeriod(period.key)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-background/60 text-foreground-soft hover:text-foreground',
                    )}
                  >
                    {t(period.labelKey)} ({t(period.timeHintKey)})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subjects to Include */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>{t('planner.generate.subjectsToIncludeLabel')}</Label>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() =>
                  onUpdateDraft({
                    includedSubjectIds: activeSubjects.map((s) => s.subject.id),
                  })
                }
              >
                {t('planner.generate.selectAllSubjects')}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {activeSubjects.map((item) => {
                const { subject } = item;
                const isSelected = includedSet.has(subject.id);
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ??
                  SUBJECT_COLORS[0];

                return (
                  <button
                    key={subject.id}
                    type="button"
                    data-testid={`planner-include-subject-${subject.id}`}
                    onClick={() => handleToggleSubject(subject.id)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors',
                      isSelected
                        ? 'border-primary/50 bg-primary/10'
                        : 'border-border bg-background/40 opacity-70 hover:opacity-100',
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-lg border',
                          colorMeta.badgeClass,
                        )}
                      >
                        <OnboardingIcon iconKey={subject.iconKey} className="size-4" />
                      </span>
                      <div className="truncate">
                        <span className="block truncate text-xs font-bold text-foreground">
                          {subject.name}
                        </span>
                        <span className="text-[11px] text-foreground-soft numeric-tabular">
                          {subject.dailyTargetMinutes}m / day · {subject.priority}
                        </span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded border text-xs',
                        isSelected
                          ? 'border-primary bg-primary text-background'
                          : 'border-border bg-surface',
                      )}
                    >
                      {isSelected ? <Check className="size-3.5" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preservation & Revision Checkboxes */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={requestDraft.includeRevisionSessions}
                onChange={(e) =>
                  onUpdateDraft({ includeRevisionSessions: e.target.checked })
                }
                className="size-4 accent-primary"
              />
              <span>{t('planner.generate.includeRevisionLabel')}</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={requestDraft.includeNeedsRevisionTopics}
                onChange={(e) =>
                  onUpdateDraft({ includeNeedsRevisionTopics: e.target.checked })
                }
                className="size-4 accent-primary"
              />
              <span>{t('planner.generate.includeNeedsRevisionLabel')}</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={requestDraft.replaceExistingGenerated}
                onChange={(e) =>
                  onUpdateDraft({ replaceExistingGenerated: e.target.checked })
                }
                className="size-4 accent-primary"
              />
              <span>{t('planner.generate.replaceGeneratedLabel')}</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={requestDraft.protectManualSessions}
                onChange={(e) =>
                  onUpdateDraft({ protectManualSessions: e.target.checked })
                }
                className="size-4 accent-primary"
              />
              <span>{t('planner.generate.protectManualLabel')}</span>
            </label>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button
              type="button"
              data-testid="generate-plan-preview-button"
              leadingIcon={<Sparkles className="size-4" />}
              onClick={onGeneratePreview}
            >
              {proposedPlan
                ? t('planner.generate.regenerateButton')
                : t('planner.generate.generateButton')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. Proposed Schedule Preview (Critical Requirement: Preview Before Saving) */}
      {proposedPlan ? (
        <section
          id="planner-preview-panel"
          data-testid="planner-proposed-preview"
          aria-label={t('planner.preview.title')}
          className="flex flex-col gap-5 rounded-2xl border-2 border-primary/45 bg-surface p-5 shadow-card sm:p-6"
        >
          {/* Preview Banner & Confirmation Actions */}
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">{t('planner.preview.badge')}</Badge>
                <span className="text-xs text-foreground-soft numeric-tabular">
                  {proposedPlan.startDate} → {proposedPlan.endDate}
                </span>
              </div>
              <h3 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                {t('planner.preview.title')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('planner.preview.subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="reject-proposed-plan-button"
                leadingIcon={<X className="size-4" />}
                onClick={() => {
                  onRejectPlan();
                  notify.info(t('planner.preview.discardedToast'));
                }}
              >
                {t('planner.preview.rejectButton')}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="regenerate-proposed-plan-button"
                leadingIcon={<RefreshCw className="size-4" />}
                onClick={onGeneratePreview}
              >
                {t('planner.preview.regenerateButton')}
              </Button>

              <Button
                type="button"
                size="sm"
                loading={isSaving}
                data-testid="accept-proposed-plan-button"
                leadingIcon={<Check className="size-4" />}
                onClick={() => void handleConfirmSavePlan()}
              >
                {t('planner.preview.acceptButton')}
              </Button>
            </div>
          </div>

          {/* Warnings / Scheduling Notes */}
          {proposedPlan.warnings.length > 0 ? (
            <div
              data-testid="planner-preview-warnings"
              className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3.5"
            >
              {proposedPlan.warnings.map((warn) => (
                <div
                  key={warn.id}
                  className="flex items-start gap-2 text-xs text-foreground"
                >
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-warning"
                  />
                  <span>{warn.message}</span>
                </div>
              ))}
            </div>
          ) : null}

          {/* Existing vs Proposed Comparison Cards */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('planner.preview.comparisonTitle')}
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <span className="text-xs text-foreground-soft">
                  {t('planner.preview.keptSessions')}
                </span>
                <p className="mt-1 font-heading text-base font-bold text-foreground numeric-tabular">
                  {proposedPlan.keptExistingOccurrences.length} sessions ·{' '}
                  {formatDuration(proposedPlan.totalExistingKeptMinutes * 60_000)}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background/60 p-3">
                <span className="text-xs text-foreground-soft">
                  {t('planner.preview.replacedSessions')}
                </span>
                <p className="mt-1 font-heading text-base font-bold text-foreground numeric-tabular">
                  {proposedPlan.replacedGeneratedOccurrences.length} sessions
                </p>
              </div>

              <div className="rounded-xl border border-primary/35 bg-primary/10 p-3">
                <span className="text-xs font-semibold text-primary">
                  {t('planner.preview.newProposedSessions')}
                </span>
                <p
                  data-testid="preview-new-proposed-summary"
                  className="mt-1 font-heading text-base font-bold text-foreground numeric-tabular"
                >
                  {proposedPlan.proposedSessions.filter((s) => s.selected).length}{' '}
                  sessions ·{' '}
                  {formatDuration(proposedPlan.totalProposedNewMinutes * 60_000)}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background/60 p-3">
                <span className="text-xs text-foreground-soft">
                  {t('planner.preview.totalAfterSave')}
                </span>
                <p className="mt-1 font-heading text-base font-bold text-foreground numeric-tabular">
                  {formatDuration(proposedPlan.totalPlannedMinutesAfterSave * 60_000)} /{' '}
                  {formatDuration(proposedPlan.totalTargetMinutes * 60_000)}
                </p>
              </div>
            </div>
          </div>

          {/* Subject Allocation Summary with Explainability & Exclude Action */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('planner.preview.subjectAllocationTitle')}
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {proposedPlan.subjectAllocations.map((alloc) => {
                const pct =
                  alloc.targetMinutesInPeriod > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (alloc.totalAllocatedMinutes / alloc.targetMinutesInPeriod) *
                            100,
                        ),
                      )
                    : 100;

                return (
                  <div
                    key={alloc.subjectId}
                    data-testid={`preview-subject-allocation-${alloc.subjectId}`}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-border bg-background/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-sm font-bold text-foreground">
                            {alloc.subjectName}
                          </span>
                          <Badge variant="outline">
                            {t('planner.priority.scoreBadge').replace(
                              '{score}',
                              String(alloc.priorityScore),
                            )}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-foreground-soft">
                          {alloc.explanation}
                        </p>
                      </div>

                      {proposedPlan.subjectAllocations.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          data-testid={`preview-exclude-subject-${alloc.subjectId}`}
                          onClick={() => onExcludeSubjectFromPreview(alloc.subjectId)}
                        >
                          {t('planner.preview.excludeSubjectAction').replace(
                            '{subject}',
                            alloc.subjectName,
                          )}
                        </Button>
                      ) : null}
                    </div>

                    {alloc.topicsCovered.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {alloc.topicsCovered.map((topicName) => (
                          <Badge key={topicName} variant="default" className="text-[10px]">
                            {topicName}
                          </Badge>
                        ))}
                      </div>
                    ) : null}

                    <ProgressBar
                      label={`${formatDuration(alloc.totalAllocatedMinutes * 60_000)} / ${formatDuration(alloc.targetMinutesInPeriod * 60_000)}`}
                      value={pct}
                      max={100}
                      size="sm"
                      tone={pct >= 80 ? 'success' : 'primary'}
                      valueText={`${pct}%`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Proposed Daily Schedule List */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('planner.preview.dailyScheduleTitle')}
            </h4>

            {proposedPlan.proposedSessions.length === 0 ? (
              <div className="rounded-xl border border-border bg-background/60 p-6 text-center text-sm text-foreground-soft">
                {t('planner.preview.noProposedSessions')}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {proposedDates.map((dateKey) => {
                  const dayProposed = proposedPlan.proposedSessions.filter(
                    (s) => s.date === dateKey,
                  );
                  const dayKept = proposedPlan.keptExistingOccurrences.filter(
                    (o) => o.date === dateKey,
                  );

                  if (dayProposed.length === 0 && dayKept.length === 0) {
                    return null;
                  }

                  return (
                    <div
                      key={dateKey}
                      data-testid={`preview-day-${dateKey}`}
                      className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/40 p-4"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="font-heading text-sm font-bold text-foreground numeric-tabular">
                          {dateKey}
                        </span>
                        <span className="text-xs text-foreground-soft numeric-tabular">
                          {dayProposed.filter((s) => s.selected).length} new ·{' '}
                          {dayKept.length} existing protected
                        </span>
                      </div>

                      {/* Existing Protected Sessions on this Date */}
                      {dayKept.map((kept) => (
                        <div
                          key={kept.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-3 py-2 text-xs opacity-85"
                        >
                          <div className="flex items-center gap-2">
                            <Lock aria-hidden="true" className="size-3.5 text-foreground-subtle" />
                            <span className="font-semibold text-foreground">
                              {kept.title || kept.subjectName}
                            </span>
                            <Badge variant="outline">
                              {t('planner.preview.keptSessions')}
                            </Badge>
                          </div>
                          <span className="text-foreground-soft numeric-tabular">
                            {kept.startTime} – {kept.endTime} ({kept.plannedMinutes}m)
                          </span>
                        </div>
                      ))}

                      {/* Proposed Sessions on this Date */}
                      {dayProposed.map((session) => {
                        const isEditing = editingSessionId === session.id;
                        const colorMeta =
                          SUBJECT_COLORS.find((c) => c.key === session.colorKey) ??
                          SUBJECT_COLORS[0];

                        return (
                          <div
                            key={session.id}
                            data-testid={`proposed-session-card-${session.id}`}
                            className={cn(
                              'flex flex-col gap-2 rounded-xl border p-3.5 transition-colors',
                              session.selected
                                ? 'border-primary/35 bg-surface'
                                : 'border-border bg-background/30 opacity-60',
                            )}
                          >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                              <div className="flex items-start gap-3">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${session.title}`}
                                  checked={session.selected}
                                  onChange={() => onToggleSessionSelection(session.id)}
                                  className="mt-1 size-4 accent-primary"
                                />

                                <span
                                  className={cn(
                                    'flex size-9 shrink-0 items-center justify-center rounded-lg border',
                                    colorMeta.badgeClass,
                                  )}
                                >
                                  <OnboardingIcon
                                    iconKey={session.iconKey}
                                    className="size-4"
                                  />
                                </span>

                                <div className="flex flex-col gap-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-heading text-sm font-bold text-foreground">
                                      {session.title}
                                    </span>
                                    <Badge variant="primary" className="text-[10px]">
                                      {t(
                                        `timetable.sessionType.${session.sessionType}` as Parameters<
                                          typeof t
                                        >[0],
                                      )}
                                    </Badge>
                                    {session.isPreferredSlot ? (
                                      <Badge variant="success" className="text-[10px]">
                                        {t('planner.preview.preferredSlotBadge')}
                                      </Badge>
                                    ) : null}
                                    {session.isLocked ? (
                                      <Badge variant="warning" className="text-[10px]">
                                        {t('planner.preview.lockedBadge')}
                                      </Badge>
                                    ) : null}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
                                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                                      <Clock className="size-3.5 text-primary" />
                                      {session.startTime} – {session.endTime}
                                    </span>
                                    <span>·</span>
                                    <span>{session.plannedMinutes}m</span>
                                    {session.breakAfterMinutes > 0 ? (
                                      <>
                                        <span>·</span>
                                        <span>
                                          {t('planner.preview.breakIndicator').replace(
                                            '{min}',
                                            String(session.breakAfterMinutes),
                                          )}
                                        </span>
                                      </>
                                    ) : null}
                                  </div>

                                  {/* Explainability Reason */}
                                  <p
                                    data-testid={`proposed-session-explanation-${session.id}`}
                                    className="mt-0.5 flex items-start gap-1.5 text-xs text-foreground-soft"
                                  >
                                    <Info
                                      aria-hidden="true"
                                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                                    />
                                    <span>{session.explanation}</span>
                                  </p>
                                </div>
                              </div>

                              {/* Session Controls: Edit Time, Lock, Remove */}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  data-testid={`edit-proposed-session-${session.id}`}
                                  leadingIcon={<Pencil className="size-3.5" />}
                                  onClick={() => handleStartEditingSession(session)}
                                >
                                  {t('planner.preview.editTimeLabel')}
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  data-testid={`lock-proposed-session-${session.id}`}
                                  leadingIcon={
                                    session.isLocked ? (
                                      <Unlock className="size-3.5" />
                                    ) : (
                                      <Lock className="size-3.5" />
                                    )
                                  }
                                  onClick={() => onToggleSessionLock(session.id)}
                                >
                                  {session.isLocked
                                    ? t('planner.preview.unlockAction')
                                    : t('planner.preview.lockAction')}
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  data-testid={`remove-proposed-session-${session.id}`}
                                  leadingIcon={<Trash2 className="size-3.5 text-danger" />}
                                  onClick={() => onRemoveSession(session.id)}
                                >
                                  {t('planner.preview.removeAction')}
                                </Button>
                              </div>
                            </div>

                            {/* Inline Time Editor */}
                            {isEditing ? (
                              <div className="mt-2 flex flex-wrap items-end gap-2 rounded-lg border border-border bg-background/80 p-3">
                                <div className="flex flex-col gap-1">
                                  <Label htmlFor={`edit-date-${session.id}`}>Date</Label>
                                  <Input
                                    id={`edit-date-${session.id}`}
                                    type="date"
                                    value={editDate}
                                    onChange={(e) => setEditDate(e.target.value)}
                                    className="h-8 w-36 text-xs"
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <Label htmlFor={`edit-start-${session.id}`}>Start</Label>
                                  <Input
                                    id={`edit-start-${session.id}`}
                                    type="time"
                                    value={editStartTime}
                                    onChange={(e) => setEditStartTime(e.target.value)}
                                    className="h-8 w-28 text-xs"
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <Label htmlFor={`edit-end-${session.id}`}>End</Label>
                                  <Input
                                    id={`edit-end-${session.id}`}
                                    type="time"
                                    value={editEndTime}
                                    onChange={(e) => setEditEndTime(e.target.value)}
                                    className="h-8 w-28 text-xs"
                                  />
                                </div>
                                <Button
                                  type="button"
                                  size="xs"
                                  onClick={() => handleSaveSessionTime(session.id)}
                                >
                                  {t('subjects.form.saveUpdate')}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => setEditingSessionId(null)}
                                >
                                  {t('subjects.form.cancel')}
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* 3. Explainable Subject Priority Breakdown Card */}
      {priorityBreakdowns.length > 0 ? (
        <Card data-testid="planner-priority-breakdown-card">
          <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
            <SectionHeading
              title={t('planner.priority.title')}
              description={t('planner.priority.subtitle')}
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {priorityBreakdowns.map((item) => {
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === item.colorKey) ??
                  SUBJECT_COLORS[0];

                return (
                  <div
                    key={item.subjectId}
                    data-testid={`priority-score-card-${item.subjectId}`}
                    className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-lg border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon iconKey={item.iconKey} className="size-4" />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="font-heading text-sm font-bold text-foreground">
                              {item.subjectName}
                            </h4>
                            {item.isPrimaryExamSubject ? (
                              <Badge variant="primary" className="text-[10px]">
                                {t('planner.priority.primaryExamBadge')}
                              </Badge>
                            ) : item.isSecondaryExamSubject ? (
                              <Badge variant="outline" className="text-[10px]">
                                {t('planner.priority.secondaryExamBadge')}
                              </Badge>
                            ) : null}
                          </div>
                          <span className="text-xs text-foreground-soft numeric-tabular">
                            {t('planner.priority.targetVsPlanned')
                              .replace(
                                '{planned}',
                                formatDuration(item.existingPlannedMinutes * 60_000),
                              )
                              .replace(
                                '{target}',
                                formatDuration(item.periodTargetMinutes * 60_000),
                              )}
                          </span>
                        </div>
                      </div>

                      <Badge variant="primary" className="numeric-tabular">
                        {t('planner.priority.scoreBadge').replace(
                          '{score}',
                          String(item.totalScore),
                        )}
                      </Badge>
                    </div>

                    <p className="text-xs leading-relaxed text-foreground-soft">
                      {item.primaryExplanation}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-foreground-subtle numeric-tabular">
                      <span>
                        {t('planner.priority.incompleteTopics').replace(
                          '{count}',
                          String(item.incompleteTopicsCount),
                        )}
                      </span>
                      <span>·</span>
                      <span>
                        {t('planner.priority.needsRevisionTopics').replace(
                          '{count}',
                          String(item.needsRevisionTopicsCount),
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
