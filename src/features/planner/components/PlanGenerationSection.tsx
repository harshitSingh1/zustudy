import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  LockOpen,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { listDateKeysInRange } from '@/services/planner/availabilityCalculator';
import { calculateDurationMinutes } from '@/services/timetable/conflictDetector';
import {
  addDaysToDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useTimetableStore } from '@/store/useTimetableStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { canUsePlannerHorizon } from '@/services/membership/membershipGates';
import { ALL_PLANNER_HORIZONS } from '@/services/membership/membershipPolicy';
import { ProBadge } from '@/components/membership/ProBadge';
import { UpgradePrompt } from '@/components/membership/UpgradePrompt';
import type {
  ExpandedTimetableOccurrence,
  PlanningHorizonPreset,
  PlanningRequest,
  ProposedSchedulePlan,
  ProposedStudySession,
  SubjectPriorityScoreBreakdown,
  SubjectWithMetrics,
} from '@/types/domain';

interface PlanGenerationSectionProps {
  requestDraft: PlanningRequest;
  subjectsWithMetrics: SubjectWithMetrics[];
  priorityBreakdowns: SubjectPriorityScoreBreakdown[];
  savedOccurrences?: ExpandedTimetableOccurrence[];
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

function formatMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function formatDayTabParts(dateKey: string): {
  weekday: string;
  dayNum: string;
  monthShort: string;
  fullLabel: string;
} {
  try {
    const d = parseLocalDateKey(dateKey);
    return {
      weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: d.toLocaleDateString('en-IN', { day: 'numeric' }),
      monthShort: d.toLocaleDateString('en-IN', { month: 'short' }),
      fullLabel: d.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    };
  } catch {
    return {
      weekday: dateKey,
      dayNum: '',
      monthShort: '',
      fullLabel: dateKey,
    };
  }
}

export function PlanGenerationSection({
  requestDraft,
  subjectsWithMetrics,
  savedOccurrences = [],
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
  const navigate = useNavigate();

  const updateSessionOccurrence = useTimetableStore(
    (s) => s.updateSessionOccurrence,
  );
  const deleteSessionOccurrence = useTimetableStore(
    (s) => s.deleteSessionOccurrence,
  );
  const effectiveTier = useMembershipStore((s) => s.entitlements.effectiveTier);
  const isProMember = useMembershipStore((s) => s.entitlements.isPro);
  const openProFeatureDialog = useMembershipStore((s) => s.openProFeatureDialog);
  const [showLockedHorizonBanner, setShowLockedHorizonBanner] = useState(false);

  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editingSavedOccId, setEditingSavedOccId] = useState<string | null>(
    null,
  );
  const [savedEditSubjectId, setSavedEditSubjectId] = useState('');
  const [savedEditDate, setSavedEditDate] = useState('');
  const [savedEditStartTime, setSavedEditStartTime] = useState('');
  const [savedEditEndTime, setSavedEditEndTime] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [justSavedSuccess, setJustSavedSuccess] = useState(false);
  const [expandedWhySessionId, setExpandedWhySessionId] = useState<string | null>(
    null,
  );
  const [expandedSavedCardId, setExpandedSavedCardId] = useState<string | null>(
    null,
  );

  const activeSubjects = useMemo(
    () => subjectsWithMetrics.filter((s) => s.subject.isActive),
    [subjectsWithMetrics],
  );

  // Build the 7-day strip for "Your Weekly Study Plan"
  const weeklyDateKeys = useMemo(() => {
    const baseStart = requestDraft.startDate;
    return Array.from({ length: 7 }, (_, idx) => addDaysToDateKey(baseStart, idx));
  }, [requestDraft.startDate]);

  const [selectedWeeklyDate, setSelectedWeeklyDate] = useState<string>(
    requestDraft.startDate,
  );

  useEffect(() => {
    if (!weeklyDateKeys.includes(selectedWeeklyDate)) {
      const firstDayWithSaved = weeklyDateKeys.find((dKey) =>
        savedOccurrences.some((o) => o.date === dKey),
      );
      setSelectedWeeklyDate(firstDayWithSaved ?? weeklyDateKeys[0]);
    }
  }, [weeklyDateKeys, savedOccurrences, selectedWeeklyDate]);

  // Preview day filter ('all' or specific dateKey)
  const previewDateKeys = useMemo(() => {
    if (!proposedPlan) return [];
    return listDateKeysInRange(proposedPlan.startDate, proposedPlan.endDate);
  }, [proposedPlan]);

  const [selectedPreviewDay, setSelectedPreviewDay] = useState<string>('all');

  useEffect(() => {
    setSelectedPreviewDay('all');
  }, [proposedPlan?.batchId]);

  const selectedDaySavedOccurrences = useMemo(
    () =>
      savedOccurrences
        .filter((o) => o.date === selectedWeeklyDate && o.status !== 'skipped')
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [savedOccurrences, selectedWeeklyDate],
  );

  function handleToggleSubjectInclude(subjectId: string) {
    const current = new Set(requestDraft.includedSubjectIds);
    if (current.has(subjectId)) {
      if (current.size <= 1) return;
      current.delete(subjectId);
    } else {
      current.add(subjectId);
    }
    onUpdateDraft({ includedSubjectIds: Array.from(current) });
  }

  function handleSelectAllSubjects() {
    onUpdateDraft({
      includedSubjectIds: activeSubjects.map((s) => s.subject.id),
    });
  }

  function startEditingSession(session: ProposedStudySession) {
    setEditingSessionId(session.id);
    setEditDate(session.date);
    setEditStartTime(session.startTime);
    setEditEndTime(session.endTime);
  }

  function saveEditingSession(sessionId: string) {
    if (!editDate || !editStartTime || !editEndTime) return;
    onUpdateSessionTime(sessionId, editDate, editStartTime, editEndTime);
    setEditingSessionId(null);
  }

  function startEditingSavedOccurrence(occ: ExpandedTimetableOccurrence) {
    setEditingSavedOccId(occ.id);
    setSavedEditSubjectId(occ.subjectId);
    setSavedEditDate(occ.date);
    setSavedEditStartTime(occ.startTime);
    setSavedEditEndTime(occ.endTime);
  }

  async function saveEditingSavedOccurrence(occ: ExpandedTimetableOccurrence) {
    if (!savedEditDate || !savedEditStartTime || !savedEditEndTime) return;
    const duration = calculateDurationMinutes(
      savedEditStartTime,
      savedEditEndTime,
    );
    if (duration < 15) {
      notify.error(t('timetable.validation.invalidTimeRange'));
      return;
    }

    const matchedSub = activeSubjects.find(
      (s) => s.subject.id === savedEditSubjectId,
    )?.subject;

    try {
      await updateSessionOccurrence(
        occ,
        {
          subjectId: matchedSub?.id ?? occ.subjectId,
          subjectName: matchedSub?.name ?? occ.subjectName,
          iconKey: matchedSub?.iconKey ?? occ.iconKey,
          colorKey: matchedSub?.colorKey ?? occ.colorKey,
          title:
            matchedSub && matchedSub.id !== occ.subjectId
              ? matchedSub.name
              : occ.title,
          date: savedEditDate,
          startTime: savedEditStartTime,
          endTime: savedEditEndTime,
          plannedMinutes: duration,
        },
        occ.isRecurring ? 'single' : 'all',
      );
      setEditingSavedOccId(null);
      notify.success(t('timetable.toast.updated'));
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  async function handleDeleteSavedOccurrence(occ: ExpandedTimetableOccurrence) {
    try {
      await deleteSessionOccurrence(occ, occ.isRecurring ? 'single' : 'all');
      if (editingSavedOccId === occ.id) {
        setEditingSavedOccId(null);
      }
      notify.success(t('timetable.toast.deleted'));
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  async function handleConfirmAccept() {
    setIsSaving(true);
    try {
      await onAcceptPlan();
      setJustSavedSuccess(true);
      notify.success(t('planner.preview.savedToast'));
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsSaving(false);
    }
  }

  function handleReject() {
    onRejectPlan();
    notify.info(t('planner.preview.discardedToast'));
  }

  function handleGenerateClick() {
    setJustSavedSuccess(false);
    onGeneratePreview();
  }

  const selectedProposedSessionsCount =
    proposedPlan?.proposedSessions.filter((s) => s.selected).length ?? 0;

  const includedAllocations = useMemo(
    () =>
      proposedPlan?.subjectAllocations.filter(
        (alloc) => alloc.proposedNewMinutes > 0 || alloc.existingKeptMinutes > 0,
      ) ?? [],
    [proposedPlan],
  );

  return (
    <div className="flex flex-col gap-6" data-testid="planner-generation-section">
      {/* Celebratory Post-Save Confirmation Banner */}
      {justSavedSuccess && !proposedPlan ? (
        <div
          data-testid="planner-save-success-banner"
          className="relative overflow-hidden rounded-3xl border-2 border-success/45 bg-gradient-to-r from-emerald-500/15 via-cyan-500/10 to-violet-500/15 p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-success/20 text-success shadow-xs">
                <CheckCircle2 className="size-6" />
              </span>
              <div>
                <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                  {t('planner.preview.savedTitle')}
                </h2>
                <p className="text-xs font-medium text-foreground-soft sm:text-sm">
                  {t('planner.preview.savedSubtitle')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={ROUTES.timetable}
                data-testid="planner-saved-view-timetable-btn"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-card transition-transform hover:scale-[1.01]"
              >
                <CalendarCheck2 className="size-4" />
                <span>{t('planner.page.viewTimetable')}</span>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setJustSavedSuccess(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* SECTION B: YOUR WEEKLY STUDY PLAN */}
      <Card
        data-testid="planner-weekly-schedule-card"
        data-tour-target="planner.weekly-schedule"
        className="overflow-hidden border-2 border-border"
      >
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                {t('planner.weekly.title')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {savedOccurrences.length > 0
                  ? t('planner.overview.plannedTimeSub').replace(
                      '{sessions}',
                      String(savedOccurrences.length),
                    )
                  : t('planner.weekly.emptyDesc')}
              </p>
            </div>

            {savedOccurrences.length > 0 ? (
              <Badge variant="primary" className="numeric-tabular">
                {formatMinutes(
                  savedOccurrences.reduce((acc, o) => acc + o.plannedMinutes, 0),
                )}{' '}
                · {savedOccurrences.length} sessions
              </Badge>
            ) : null}
          </div>

          {/* 7 Compact Day Selectors */}
          <div
            className="grid grid-cols-7 gap-1.5 sm:gap-2.5"
            role="tablist"
            aria-label={t('planner.weekly.title')}
          >
            {weeklyDateKeys.map((dateKey) => {
              const parts = formatDayTabParts(dateKey);
              const dayOccurrences = savedOccurrences.filter(
                (o) => o.date === dateKey && o.status !== 'skipped',
              );
              const isSelected = selectedWeeklyDate === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`weekly-day-selector-${dateKey}`}
                  onClick={() => setSelectedWeeklyDate(dateKey)}
                  className={cn(
                    'group relative flex flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center transition-all',
                    isSelected
                      ? 'border-primary bg-primary/12 text-foreground shadow-xs'
                      : 'border-border bg-background/60 text-foreground-soft hover:border-primary/40 hover:bg-background',
                  )}
                >
                  <span
                    className={cn(
                      'text-[10px] font-bold uppercase tracking-wider',
                      isSelected ? 'text-primary' : 'text-foreground-subtle',
                    )}
                  >
                    {parts.weekday}
                  </span>
                  <span className="font-heading text-sm font-extrabold text-foreground sm:text-base numeric-tabular">
                    {parts.dayNum}
                  </span>

                  {/* Activity Indicator Dots */}
                  <div className="mt-0.5 flex h-2 items-center justify-center gap-1">
                    {dayOccurrences.length > 0 ? (
                      dayOccurrences.slice(0, 3).map((occ, idx) => {
                        const cMeta =
                          SUBJECT_COLORS.find((c) => c.key === occ.colorKey) ??
                          SUBJECT_COLORS[0];
                        return (
                          <span
                            key={`${occ.id}-${idx}`}
                            className="size-1.5 rounded-full"
                            style={{ backgroundColor: cMeta.hex }}
                          />
                        );
                      })
                    ) : (
                      <span className="size-1.5 rounded-full bg-border" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Weekly Content: Empty State vs Saved Day Sessions */}
          {savedOccurrences.length === 0 ? (
            <div
              data-testid="planner-weekly-empty-state"
              className="relative flex flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background/50 px-5 py-8 text-center sm:py-10"
            >
              {/* Animated Weekly Calendar Visual */}
              <div
                aria-hidden="true"
                className="relative flex h-16 w-28 items-center justify-center rounded-2xl border-2 border-primary/35 bg-gradient-to-br from-cyan-500/15 via-violet-500/15 to-pink-500/15 p-3 shadow-xs"
              >
                <div className="grid w-full grid-cols-3 gap-1.5">
                  <span className="h-2.5 rounded-sm bg-cyan-400/90 animate-pulse" />
                  <span className="h-2.5 rounded-sm bg-violet-400/90" />
                  <span className="h-2.5 rounded-sm bg-pink-400/90 animate-pulse" />
                  <span className="h-2.5 rounded-sm bg-emerald-400/85" />
                  <span className="h-2.5 rounded-sm bg-amber-400/90 animate-pulse" />
                  <span className="h-2.5 rounded-sm bg-cyan-400/80" />
                </div>
              </div>

              <div className="max-w-md space-y-1">
                <h3 className="font-heading text-lg font-extrabold text-foreground">
                  {t('planner.weekly.emptyTitle')}
                </h3>
                <p className="text-xs font-medium text-foreground-soft sm:text-sm">
                  {t('planner.weekly.emptyDesc')}
                </p>
              </div>

              <Button
                type="button"
                size="md"
                data-testid="weekly-empty-create-plan-btn"
                leadingIcon={<Sparkles className="size-4" />}
                onClick={handleGenerateClick}
              >
                {t('planner.page.generateCta')}
              </Button>
            </div>
          ) : selectedDaySavedOccurrences.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background/40 px-4 py-6 text-center">
              <p className="text-sm font-bold text-foreground">
                {t('planner.weekly.noDaySessionsTitle')}
              </p>
              <p className="text-xs text-foreground-soft">
                {t('planner.weekly.noDaySessionsDesc')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {selectedDaySavedOccurrences.map((occ, idx) => {
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === occ.colorKey) ??
                  SUBJECT_COLORS[0];
                const cardKey = `${occ.id}-${occ.date}-${occ.startTime}-${idx}`;
                const isExpanded = expandedSavedCardId === cardKey;

                return (
                  <div
                    key={cardKey}
                    data-testid={`saved-session-card-${occ.id}`}
                    onClick={() =>
                      setExpandedSavedCardId(isExpanded ? null : cardKey)
                    }
                    className="cursor-pointer rounded-2xl border-2 border-border bg-background/70 p-3.5 transition-all hover:border-primary/40"
                    style={{
                      borderLeftWidth: '5px',
                      borderLeftColor: colorMeta.hex,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-xl border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon
                            iconKey={occ.iconKey}
                            className="size-4"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-heading text-sm font-extrabold text-foreground">
                            {occ.subjectName}
                          </div>
                          {occ.topicTitle ? (
                            <p className="truncate text-xs font-medium text-foreground-soft">
                              {occ.topicTitle}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          data-testid={`edit-saved-session-${occ.id}`}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                          onClick={() => startEditingSavedOccurrence(occ)}
                          className="rounded-lg p-1.5 text-foreground-subtle transition-colors hover:bg-background hover:text-foreground"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`delete-saved-session-${occ.id}`}
                          title={t('common.delete')}
                          aria-label={t('common.delete')}
                          onClick={() => void handleDeleteSavedOccurrence(occ)}
                          className="rounded-lg p-1.5 text-danger transition-colors hover:bg-danger/10"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-soft numeric-tabular">
                      <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                        <Clock className="size-3.5 text-primary" />
                        {occ.startTime} – {occ.endTime}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">
                          {formatMinutes(occ.plannedMinutes)}
                        </span>
                        {occ.status !== 'completed' ? (
                          <Button
                            type="button"
                            size="xs"
                            data-testid={`planner-start-session-${occ.id}`}
                            leadingIcon={<Play className="size-3" />}
                            onClick={(e) => {
                              e.stopPropagation();
                              const params = new URLSearchParams();
                              params.set('subjectId', occ.subjectId);
                              params.set('sessionId', occ.id);
                              params.set('blockId', occ.id);
                              params.set('mode', 'countdown');
                              if (occ.plannedMinutes > 0) {
                                params.set(
                                  'plannedMinutes',
                                  String(occ.plannedMinutes),
                                );
                              }
                              if (occ.topicId) {
                                params.set('topicId', occ.topicId);
                              }
                              navigate(`${ROUTES.focus}?${params.toString()}`);
                            }}
                          >
                            {t('dashboard.timetable.startSession')}
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {editingSavedOccId === occ.id ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2.5 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-background p-2.5"
                      >
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] font-semibold text-foreground-soft">
                            {t('timetable.dialog.subjectLabel')}
                          </span>
                          <select
                            value={savedEditSubjectId}
                            onChange={(e) =>
                              setSavedEditSubjectId(e.target.value)
                            }
                            data-testid={`edit-saved-subject-${occ.id}`}
                            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {activeSubjects.map(({ subject }) => (
                              <option key={subject.id} value={subject.id}>
                                {subject.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Input
                          type="date"
                          label={t('planner.generate.startDate')}
                          value={savedEditDate}
                          onChange={(e) => setSavedEditDate(e.target.value)}
                          className="w-36"
                        />
                        <Input
                          type="time"
                          label="Start"
                          value={savedEditStartTime}
                          onChange={(e) =>
                            setSavedEditStartTime(e.target.value)
                          }
                          className="w-28"
                        />
                        <Input
                          type="time"
                          label="End"
                          value={savedEditEndTime}
                          onChange={(e) => setSavedEditEndTime(e.target.value)}
                          className="w-28"
                        />
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            data-testid={`save-edit-saved-${occ.id}`}
                            onClick={() =>
                              void saveEditingSavedOccurrence(occ)
                            }
                          >
                            {t('common.save')}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingSavedOccId(null)}
                          >
                            {t('common.cancel')}
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {isExpanded && occ.notes ? (
                      <p className="mt-2 border-t border-border/60 pt-2 text-xs text-foreground-soft">
                        {occ.notes}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SECTION C: SIMPLE PLAN CREATION / CUSTOMIZATION CARD */}
      <Card className="border-2 border-border">
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
                {t('planner.generate.configTitle')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('planner.generate.configSubtitle')}
              </p>
            </div>
          </div>

          {/* 1. Plan Duration Pills */}
          <div data-tour-target="planner.horizon" className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {t('planner.generate.horizonLabel')}
              </span>
              <span className="text-[11px] font-semibold text-foreground-soft">
                {isProMember
                  ? t('membership.usage.planner.pro')
                  : t('membership.usage.planner.free')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ALL_PLANNER_HORIZONS.map((preset) => {
                const active = requestDraft.horizonPreset === preset;
                const isAllowed = canUsePlannerHorizon(preset, effectiveTier);
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`horizon-preset-${preset}`}
                    data-pro-locked={!isAllowed ? 'true' : undefined}
                    onClick={() => {
                      if (!isAllowed) {
                        setShowLockedHorizonBanner(true);
                        openProFeatureDialog('extended_study_planner');
                        return;
                      }
                      setShowLockedHorizonBanner(false);
                      onSelectHorizonPreset(preset);
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer',
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                        : isAllowed
                          ? 'border-border bg-background text-foreground-soft hover:border-primary/40 hover:text-foreground'
                          : 'border-amber-500/35 bg-amber-500/[0.06] text-foreground-soft hover:border-amber-500/60',
                    )}
                  >
                    {!isAllowed ? (
                      <Lock
                        className="size-3.5 text-amber-500 shrink-0"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span>{t(`planner.generate.horizon.${preset}`)}</span>
                    {!isAllowed ? <ProBadge size="xs" showIcon={false} /> : null}
                  </button>
                );
              })}
            </div>

            {!isProMember && showLockedHorizonBanner ? (
              <UpgradePrompt
                compact
                featureKey="extended_study_planner"
                title={t('membership.prompt.planner.title')}
                description={t('membership.prompt.planner.description')}
              />
            ) : null}

            {requestDraft.horizonPreset === 'custom' && isProMember ? (
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  type="date"
                  label={t('planner.generate.startDate')}
                  data-testid="planner-start-date-input"
                  value={requestDraft.startDate}
                  onChange={(e) =>
                    onUpdateDraft({
                      horizonPreset: 'custom',
                      startDate: e.target.value,
                    })
                  }
                />
                <Input
                  type="date"
                  label={t('planner.generate.endDate')}
                  data-testid="planner-end-date-input"
                  value={requestDraft.endDate}
                  min={requestDraft.startDate}
                  onChange={(e) =>
                    onUpdateDraft({
                      horizonPreset: 'custom',
                      endDate: e.target.value,
                    })
                  }
                />
              </div>
            ) : null}
          </div>

          {/* 2. Subjects to Cover (Colourful Selectable Chips) */}
          <div
            data-tour="planner-subject-selection"
            data-tour-target="planner.subjects"
            className="flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {t('planner.generate.subjectsToIncludeLabel')} (
                {requestDraft.includedSubjectIds.length}/{activeSubjects.length})
              </span>
              {requestDraft.includedSubjectIds.length < activeSubjects.length ? (
                <button
                  type="button"
                  onClick={handleSelectAllSubjects}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  {t('planner.generate.selectAllSubjects')}
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {activeSubjects.map(({ subject }) => {
                const isSelected = requestDraft.includedSubjectIds.includes(
                  subject.id,
                );
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ??
                  SUBJECT_COLORS[0];

                return (
                  <button
                    key={subject.id}
                    type="button"
                    data-testid={`planner-include-subject-${subject.id}`}
                    aria-pressed={isSelected}
                    onClick={() => handleToggleSubjectInclude(subject.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold transition-all',
                      isSelected
                        ? 'border-primary/60 bg-primary/10 text-foreground shadow-xs'
                        : 'border-border bg-background/40 text-foreground-subtle opacity-65 hover:opacity-100',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-lg border',
                        colorMeta.badgeClass,
                      )}
                    >
                      <OnboardingIcon
                        iconKey={subject.iconKey}
                        className="size-3.5"
                      />
                    </span>
                    <span>{subject.name}</span>
                    {isSelected ? (
                      <Check
                        aria-hidden="true"
                        className="size-3.5 text-primary"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              size="md"
              data-testid="generate-plan-preview-button"
              data-tour-target="planner.generate-plan"
              leadingIcon={<Sparkles className="size-4" />}
              onClick={handleGenerateClick}
            >
              {proposedPlan
                ? t('planner.generate.regenerateButton')
                : t('planner.generate.generateButton')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SECTION D: GENERATED PLAN PREVIEW & SAVE TO TIMETABLE */}
      {proposedPlan ? (
        <div
          id="planner-preview-panel"
          data-testid="planner-proposed-preview"
          data-tour-target="planner.schedule-preview"
          className="scroll-mt-20 sm:scroll-mt-24 flex flex-col gap-5 rounded-3xl border-2 border-primary/50 bg-surface p-5 shadow-card sm:p-6"
        >
          {/* 1. Plan Summary Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" data-testid="preview-mode-badge">
                  {t('planner.preview.badge')}
                </Badge>
                <span className="text-xs font-bold text-foreground-soft numeric-tabular">
                  {proposedPlan.startDate} → {proposedPlan.endDate}
                </span>
              </div>
              <h3 className="font-heading text-xl font-extrabold text-foreground">
                {t('planner.preview.title')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('planner.preview.subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="regenerate-plan-preview-button"
                leadingIcon={<RefreshCw className="size-3.5" />}
                onClick={handleGenerateClick}
              >
                {t('planner.preview.regenerateButton')}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="reject-proposed-plan-button"
                leadingIcon={<X className="size-4" />}
                onClick={handleReject}
              >
                {t('planner.preview.rejectButton')}
              </Button>

              <Button
                type="button"
                size="md"
                loading={isSaving}
                disabled={selectedProposedSessionsCount === 0}
                data-testid="accept-proposed-plan-button"
                data-tour-target="planner.accept-plan"
                leadingIcon={<Check className="size-4" />}
                onClick={() => void handleConfirmAccept()}
                className="shadow-card"
              >
                {t('planner.preview.acceptButton')} (
                {selectedProposedSessionsCount})
              </Button>
            </div>
          </div>

          {/* Replacement Confirmation Notice (only when replacing previous auto-planned sessions) */}
          {proposedPlan.replacedGeneratedOccurrences.length > 0 ? (
            <div
              data-testid="preview-replace-confirmation-notice"
              className="flex items-center gap-2.5 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs font-semibold text-foreground"
            >
              <AlertTriangle className="size-4 shrink-0 text-warning" />
              <span>
                {t('planner.preview.replaceConfirmNotice').replace(
                  '{count}',
                  String(proposedPlan.replacedGeneratedOccurrences.length),
                )}
              </span>
            </div>
          ) : null}

          {proposedPlan.isInsufficientTime ? (
            <div
              data-testid="preview-insufficient-time-warning"
              className="flex items-center gap-2.5 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs font-semibold text-foreground"
            >
              <AlertTriangle className="size-4 shrink-0 text-warning" />
              <span>
                {proposedPlan.warnings.find((w) => w.kind === 'insufficient_time')
                  ?.message ??
                  'Daily study goal provides tight time per subject. Highest-priority subjects were prioritized.'}
              </span>
            </div>
          ) : null}

          {/* 3 Clean Summary Stats */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div
              data-testid="preview-total-after-save-summary"
              className="flex items-center justify-between rounded-2xl border border-primary/30 bg-primary/8 px-4 py-3"
            >
              <span className="text-xs font-bold text-foreground-soft">
                {t('planner.preview.totalStudyTime')}
              </span>
              <span className="font-heading text-lg font-extrabold text-primary numeric-tabular">
                {formatMinutes(proposedPlan.totalProposedNewMinutes)}
              </span>
            </div>

            <div
              data-testid="preview-new-proposed-summary"
              className="flex items-center justify-between rounded-2xl border border-border bg-background/60 px-4 py-3"
            >
              <span className="text-xs font-bold text-foreground-soft">
                {t('planner.preview.newProposedSessions')}
              </span>
              <span className="font-heading text-lg font-extrabold text-foreground numeric-tabular">
                {selectedProposedSessionsCount}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-background/60 px-4 py-3">
              <span className="text-xs font-bold text-foreground-soft">
                {t('planner.preview.subjectsCovered')}
              </span>
              <span className="font-heading text-lg font-extrabold text-foreground numeric-tabular">
                {includedAllocations.length}
              </span>
            </div>
          </div>

          {/* Hidden/Compact Safeguard Counters for Test & Accessibility Continuity */}
          <div className="sr-only">
            <span data-testid="preview-kept-existing-summary">
              {proposedPlan.keptExistingOccurrences.length}
            </span>
            <span data-testid="preview-replaced-generated-summary">
              {proposedPlan.replacedGeneratedOccurrences.length}
            </span>
          </div>

          {/* 2. Compact Subject Distribution Bar & Chips */}
          {proposedPlan.subjectAllocations.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {t('planner.preview.subjectAllocationTitle')}
              </h4>

              {/* Proportional Multi-Colour Progress Bar */}
              {proposedPlan.totalProposedNewMinutes > 0 ? (
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-background">
                  {proposedPlan.subjectAllocations.map((alloc) => {
                    if (alloc.proposedNewMinutes <= 0) return null;
                    const colorMeta =
                      SUBJECT_COLORS.find((c) => c.key === alloc.colorKey) ??
                      SUBJECT_COLORS[0];
                    const widthPct = Math.max(
                      6,
                      Math.round(
                        (alloc.proposedNewMinutes /
                          Math.max(1, proposedPlan.totalProposedNewMinutes)) *
                          100,
                      ),
                    );
                    return (
                      <div
                        key={alloc.subjectId}
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: colorMeta.hex,
                        }}
                        title={`${alloc.subjectName}: ${formatMinutes(alloc.proposedNewMinutes)}`}
                        className="h-full transition-all"
                      />
                    );
                  })}
                </div>
              ) : null}

              {/* Compact Subject Chips */}
              <div className="flex flex-wrap gap-2">
                {proposedPlan.subjectAllocations.map((alloc) => {
                  const colorMeta =
                    SUBJECT_COLORS.find((c) => c.key === alloc.colorKey) ??
                    SUBJECT_COLORS[0];

                  return (
                    <div
                      key={alloc.subjectId}
                      data-testid={`preview-subject-allocation-${alloc.subjectId}`}
                      className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background/70 px-3 py-1.5 text-xs"
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: colorMeta.hex }}
                      />
                      <span className="font-bold text-foreground">
                        {alloc.subjectName}
                      </span>
                      <span className="font-semibold text-foreground-soft numeric-tabular">
                        {formatMinutes(alloc.totalAllocatedMinutes)}
                      </span>
                      {proposedPlan.subjectAllocations.length > 1 ? (
                        <button
                          type="button"
                          data-testid={`preview-exclude-subject-${alloc.subjectId}`}
                          title={t('planner.preview.excludeSubjectAction').replace(
                            '{subject}',
                            alloc.subjectName,
                          )}
                          onClick={() =>
                            onExcludeSubjectFromPreview(alloc.subjectId)
                          }
                          className="ml-0.5 rounded-full p-0.5 text-foreground-subtle hover:bg-danger/15 hover:text-danger"
                        >
                          <X className="size-3" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 3. Daily Schedule Preview with Day Selector Pills */}
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {t('planner.preview.dailyScheduleTitle')}
              </h4>

              {/* Day Filter Strip */}
              {previewDateKeys.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewDay('all')}
                    className={cn(
                      'rounded-xl px-2.5 py-1 text-xs font-bold transition-colors',
                      selectedPreviewDay === 'all'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-background/70 text-foreground-soft hover:text-foreground',
                    )}
                  >
                    All ({proposedPlan.proposedSessions.length})
                  </button>
                  {previewDateKeys.map((dateKey) => {
                    const parts = formatDayTabParts(dateKey);
                    const countOnDay = proposedPlan.proposedSessions.filter(
                      (s) => s.date === dateKey,
                    ).length;
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => setSelectedPreviewDay(dateKey)}
                        className={cn(
                          'rounded-xl px-2.5 py-1 text-xs font-bold transition-colors numeric-tabular',
                          selectedPreviewDay === dateKey
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-background/70 text-foreground-soft hover:text-foreground',
                        )}
                      >
                        {parts.weekday} {parts.dayNum} ({countOnDay})
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {proposedPlan.proposedSessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-foreground-soft">
                {t('planner.preview.noProposedSessions')}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {proposedPlan.dailyAvailability
                  .filter(
                    (dayAvail) =>
                      selectedPreviewDay === 'all' ||
                      dayAvail.date === selectedPreviewDay,
                  )
                  .map((dayAvail) => {
                    const dayProposed = proposedPlan.proposedSessions.filter(
                      (s) => s.date === dayAvail.date,
                    );
                    const dayKept = proposedPlan.keptExistingOccurrences.filter(
                      (o) => o.date === dayAvail.date,
                    );

                    if (dayProposed.length === 0 && dayKept.length === 0) {
                      return null;
                    }

                    const parts = formatDayTabParts(dayAvail.date);
                    const dayTotalMinutes =
                      dayKept.reduce((sum, o) => sum + o.plannedMinutes, 0) +
                      dayProposed
                        .filter((s) => s.selected)
                        .reduce((sum, s) => sum + s.plannedMinutes, 0);

                    return (
                      <div
                        key={dayAvail.date}
                        data-testid={`preview-day-${dayAvail.date}`}
                        className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background/40 p-3.5 sm:p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                          <div className="flex items-center gap-2">
                            <Calendar
                              aria-hidden="true"
                              className="size-4 text-primary"
                            />
                            <span className="font-heading text-sm font-extrabold text-foreground">
                              {parts.fullLabel}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-foreground-soft numeric-tabular">
                            {formatMinutes(dayTotalMinutes)}
                          </span>
                        </div>

                        {/* Proposed Sessions for Day */}
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                          {dayProposed.map((session) => {
                            const colorMeta =
                              SUBJECT_COLORS.find(
                                (c) => c.key === session.colorKey,
                              ) ?? SUBJECT_COLORS[0];
                            const isEditing = editingSessionId === session.id;
                            const isWhyOpen =
                              expandedWhySessionId === session.id;

                            return (
                              <div
                                key={session.id}
                                data-testid={`proposed-session-card-${session.id}`}
                                className={cn(
                                  'flex flex-col justify-between gap-2.5 rounded-2xl border-2 p-3.5 transition-all',
                                  session.selected
                                    ? 'border-border bg-surface shadow-xs'
                                    : 'border-border/50 bg-surface/40 opacity-60',
                                )}
                                style={{
                                  borderLeftWidth: '5px',
                                  borderLeftColor: colorMeta.hex,
                                }}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <input
                                      type="checkbox"
                                      data-testid={`toggle-proposed-session-${session.id}`}
                                      checked={session.selected}
                                      onChange={() =>
                                        onToggleSessionSelection(session.id)
                                      }
                                      className="mt-1 size-4 accent-primary"
                                    />
                                    <span
                                      className={cn(
                                        'flex size-8 shrink-0 items-center justify-center rounded-xl border',
                                        colorMeta.badgeClass,
                                      )}
                                    >
                                      <OnboardingIcon
                                        iconKey={session.iconKey}
                                        className="size-4"
                                      />
                                    </span>

                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="truncate font-heading text-sm font-extrabold text-foreground">
                                          {session.subjectName}
                                        </span>
                                        {session.isLocked ? (
                                          <Badge
                                            variant="warning"
                                            className="text-[10px]"
                                          >
                                            {t('planner.preview.lockedBadge')}
                                          </Badge>
                                        ) : null}
                                      </div>

                                      {session.topicTitle ? (
                                        <p className="truncate text-xs font-medium text-foreground-soft">
                                          {session.topicTitle}
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>

                                  {/* Compact Contextual Actions */}
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      title={t('planner.preview.whyScheduled')}
                                      onClick={() =>
                                        setExpandedWhySessionId(
                                          isWhyOpen ? null : session.id,
                                        )
                                      }
                                      className={cn(
                                        'rounded-lg p-1.5 text-xs transition-colors',
                                        isWhyOpen
                                          ? 'bg-primary/15 text-primary'
                                          : 'text-foreground-subtle hover:bg-background hover:text-foreground',
                                      )}
                                    >
                                      <HelpCircle className="size-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      data-testid={`edit-proposed-session-${session.id}`}
                                      title={t('planner.preview.editTimeLabel')}
                                      onClick={() =>
                                        startEditingSession(session)
                                      }
                                      className="rounded-lg p-1.5 text-foreground-subtle hover:bg-background hover:text-foreground"
                                    >
                                      <Pencil className="size-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      data-testid={`lock-proposed-session-${session.id}`}
                                      title={
                                        session.isLocked
                                          ? t('planner.preview.unlockAction')
                                          : t('planner.preview.lockAction')
                                      }
                                      onClick={() =>
                                        onToggleSessionLock(session.id)
                                      }
                                      className="rounded-lg p-1.5 text-foreground-subtle hover:bg-background hover:text-foreground"
                                    >
                                      {session.isLocked ? (
                                        <Lock className="size-3.5 text-warning" />
                                      ) : (
                                        <LockOpen className="size-3.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      data-testid={`remove-proposed-session-${session.id}`}
                                      title={t('planner.preview.removeAction')}
                                      onClick={() =>
                                        onRemoveSession(session.id)
                                      }
                                      className="rounded-lg p-1.5 text-danger hover:bg-danger/10"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Session Time & Optional Break Indicator */}
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs numeric-tabular">
                                  <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                                    <Clock className="size-3.5 text-primary" />
                                    {session.startTime} – {session.endTime} ·{' '}
                                    {formatMinutes(session.plannedMinutes)}
                                  </span>

                                  {session.breakAfterMinutes > 0 ? (
                                    <span className="text-[11px] font-medium text-foreground-subtle">
                                      +
                                      {t(
                                        'planner.preview.breakIndicator',
                                      ).replace(
                                        '{min}',
                                        String(session.breakAfterMinutes),
                                      )}
                                    </span>
                                  ) : null}
                                </div>

                                {/* Tooltip / Expandable "Why is this session scheduled?" */}
                                <p
                                  data-testid={`proposed-session-explanation-${session.id}`}
                                  className={cn(
                                    'rounded-xl bg-background/80 px-3 py-2 text-[11px] text-foreground-soft',
                                    isWhyOpen ? 'block' : 'sr-only',
                                  )}
                                >
                                  {session.explanation}
                                </p>

                                {/* Inline Time Editor */}
                                {isEditing ? (
                                  <div className="mt-1 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-background p-2.5">
                                    <Input
                                      type="date"
                                      label={t('planner.generate.startDate')}
                                      value={editDate}
                                      onChange={(e) =>
                                        setEditDate(e.target.value)
                                      }
                                      className="w-36"
                                    />
                                    <Input
                                      type="time"
                                      label="Start"
                                      value={editStartTime}
                                      onChange={(e) =>
                                        setEditStartTime(e.target.value)
                                      }
                                      className="w-28"
                                    />
                                    <Input
                                      type="time"
                                      label="End"
                                      value={editEndTime}
                                      onChange={(e) =>
                                        setEditEndTime(e.target.value)
                                      }
                                      className="w-28"
                                    />
                                    <div className="flex items-center gap-1.5">
                                      <Button
                                        type="button"
                                        size="sm"
                                        data-testid={`save-edit-proposed-${session.id}`}
                                        onClick={() =>
                                          saveEditingSession(session.id)
                                        }
                                      >
                                        {t('common.save')}
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          setEditingSessionId(null)
                                        }
                                      >
                                        {t('common.cancel')}
                                      </Button>
                                    </div>
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
