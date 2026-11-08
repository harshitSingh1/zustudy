import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  History,
  Maximize2,
  Minimize2,
  Plus,
  Settings2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { notify } from '@/components/ui/notify';
import { Textarea } from '@/components/ui/textarea';
import {
  FocusCompletionDialog,
  type PostCompletionAction,
} from '@/features/focus/components/FocusCompletionDialog';
import { FocusControlsBar } from '@/features/focus/components/FocusControlsBar';
import { FocusRecoveryBanner } from '@/features/focus/components/FocusRecoveryBanner';
import { FocusSessionHistorySection } from '@/features/focus/components/FocusSessionHistorySection';
import { FocusSettingsDialog } from '@/features/focus/components/FocusSettingsDialog';
import { FocusSetupPanel } from '@/features/focus/components/FocusSetupPanel';
import { FocusTimerDial } from '@/features/focus/components/FocusTimerDial';
import { AmbientSoundController } from '@/features/gamification/components/AmbientSoundController';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { computeTimerSnapshot } from '@/services/focus/timerEngine';
import { VIRTUAL_STUDY_ENVIRONMENTS } from '@/services/gamification/rewardEngine';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useFocusStore } from '@/store/useFocusStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type { FocusTimerMode, TimetableSessionType } from '@/types/domain';

export function FocusPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Stores
  const activeTimer = useFocusStore((s) => s.activeTimer);
  const recoveredBannerVisible = useFocusStore((s) => s.recoveredBannerVisible);
  const completionDialogOpen = useFocusStore((s) => s.completionDialogOpen);
  const preferences = useFocusStore((s) => s.preferences);
  const filteredSessions = useFocusStore((s) => s.filteredSessions);
  const historyFilter = useFocusStore((s) => s.historyFilter);
  const historySummary = useFocusStore((s) => s.historySummary);
  const isDistractionFree = useFocusStore((s) => s.isDistractionFree);
  const externalTabActive = useFocusStore((s) => s.externalTabActive);
  const personalization = useGamificationStore((s) => s.profile);
  const activeStudyEnv =
    VIRTUAL_STUDY_ENVIRONMENTS.find(
      (e) => e.id === personalization.equippedEnvironmentId,
    ) ?? VIRTUAL_STUDY_ENVIRONMENTS[0]!;

  const loadFocusModule = useFocusStore((s) => s.loadFocusModule);
  const startSession = useFocusStore((s) => s.startSession);
  const pauseSession = useFocusStore((s) => s.pauseSession);
  const resumeSession = useFocusStore((s) => s.resumeSession);
  const startBreak = useFocusStore((s) => s.startBreak);
  const pauseBreak = useFocusStore((s) => s.pauseBreak);
  const resumeBreak = useFocusStore((s) => s.resumeBreak);
  const finishBreakAndResumeFocus = useFocusStore(
    (s) => s.finishBreakAndResumeFocus,
  );
  const tickCheckCompletion = useFocusStore((s) => s.tickCheckCompletion);
  const heartbeatActiveTimer = useFocusStore((s) => s.heartbeatActiveTimer);
  const openFinishSummary = useFocusStore((s) => s.openFinishSummary);
  const saveAndFinishActiveSession = useFocusStore(
    (s) => s.saveAndFinishActiveSession,
  );
  const discardActiveSession = useFocusStore((s) => s.discardActiveSession);
  const updateNotesDraft = useFocusStore((s) => s.updateNotesDraft);
  const savePreferences = useFocusStore((s) => s.savePreferences);
  const setHistoryFilter = useFocusStore((s) => s.setHistoryFilter);
  const resetHistoryFilter = useFocusStore((s) => s.resetHistoryFilter);
  const updateRecordedSession = useFocusStore((s) => s.updateRecordedSession);
  const deleteRecordedSession = useFocusStore((s) => s.deleteRecordedSession);
  const logManualStudySession = useFocusStore((s) => s.logManualStudySession);
  const setDistractionFree = useFocusStore((s) => s.setDistractionFree);
  const setCompletionDialogOpen = useFocusStore(
    (s) => s.setCompletionDialogOpen,
  );

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const masterBlocks = useTimetableStore((s) => s.masterBlocks);
  const loadTimetable = useTimetableStore((s) => s.loadTimetable);

  // Local Setup State (used when timer is idle)
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [mode, setMode] = useState<FocusTimerMode>('pomodoro');
  const [countdownMinutes, setCountdownMinutes] = useState(45);
  const [customMinutesInput, setCustomMinutesInput] = useState('');
  const [customDurationError, setCustomDurationError] = useState<string | null>(
    null,
  );
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionType, setSessionType] = useState<TimetableSessionType>('study');
  const [linkedTimetableSessionId, setLinkedTimetableSessionId] = useState<
    string | undefined
  >(undefined);
  const [linkedTimetableLabel, setLinkedTimetableLabel] = useState<
    string | undefined
  >(undefined);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualLogOpen, setManualLogOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Load modules on mount
  useEffect(() => {
    void loadSubjects();
    void loadTimetable();
    void loadFocusModule();
  }, [loadSubjects, loadTimetable, loadFocusModule]);

  // Seed default mode & countdown from preferences when loaded
  useEffect(() => {
    if (!preferences) return;
    const urlMode = searchParams.get('mode');
    if (
      urlMode === 'stopwatch' ||
      urlMode === 'countdown' ||
      urlMode === 'pomodoro'
    ) {
      setMode(urlMode);
    } else {
      setMode(preferences.defaultMode);
    }
    setCountdownMinutes(preferences.defaultCountdownMinutes);
  }, [preferences, searchParams]);

  // Resolve URL parameters (?subjectId=..., ?sessionId=... or ?blockId=..., ?topicId=..., ?mode=...)
  useEffect(() => {
    if (subjectsWithMetrics.length === 0) return;

    const urlSubjectId = searchParams.get('subjectId');
    const urlTopicId = searchParams.get('topicId');
    const urlSessionId =
      searchParams.get('sessionId') ?? searchParams.get('blockId');
    const urlMode = searchParams.get('mode');

    if (
      urlMode === 'stopwatch' ||
      urlMode === 'countdown' ||
      urlMode === 'pomodoro'
    ) {
      setMode(urlMode);
    }

    if (urlSessionId && masterBlocks.length > 0) {
      const todayKey = formatLocalDateKey(new Date());
      const occurrences = expandBlocksForDateRange(
        masterBlocks,
        addDaysToDateKey(todayKey, -7),
        addDaysToDateKey(todayKey, 14),
      );
      const matchedOcc =
        occurrences.find(
          (occ) => occ.id === urlSessionId || occ.masterBlockId === urlSessionId,
        ) ?? masterBlocks.find((b) => b.id === urlSessionId);

      if (matchedOcc) {
        setSelectedSubjectId(matchedOcc.subjectId);
        setSelectedTopicId(matchedOcc.topicId ?? urlTopicId ?? '');
        setSessionTitle(
          matchedOcc.title ||
            matchedOcc.topicTitle ||
            matchedOcc.subjectName,
        );
        setSessionType(matchedOcc.sessionType ?? 'study');
        setLinkedTimetableSessionId(matchedOcc.id);
        setLinkedTimetableLabel(
          `${matchedOcc.date} · ${matchedOcc.startTime}–${matchedOcc.endTime} (${matchedOcc.plannedMinutes}m)`,
        );
        if (matchedOcc.plannedMinutes > 0) {
          setCountdownMinutes(matchedOcc.plannedMinutes);
          if (!urlMode) {
            setMode('countdown');
          }
        }
        return;
      }
    }

    const fallbackSubject =
      subjectsWithMetrics.find((s) => s.subject.id === urlSubjectId) ??
      subjectsWithMetrics[0];

    if (fallbackSubject) {
      setSelectedSubjectId((prev) =>
        urlSubjectId ? fallbackSubject.subject.id : prev || fallbackSubject.subject.id,
      );
      if (urlTopicId) {
        setSelectedTopicId(urlTopicId);
        const topicMatch = fallbackSubject.topics.find(
          (tp) => tp.id === urlTopicId,
        );
        if (topicMatch) {
          setSessionTitle(`${fallbackSubject.subject.name}: ${topicMatch.name}`);
          if (topicMatch.estimatedMinutes > 0 && !urlMode) {
            setCountdownMinutes(topicMatch.estimatedMinutes);
          }
        }
      }
    }
  }, [subjectsWithMetrics, masterBlocks, searchParams]);

  // High-precision wall-clock ticker + visibilitychange sync
  useEffect(() => {
    if (!activeTimer) return;

    setNowMs(Date.now());

    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      void tickCheckCompletion(currentNow);
    }, 250);

    const heartbeat = window.setInterval(() => {
      void heartbeatActiveTimer(Date.now());
    }, 5000);

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        const wakeNow = Date.now();
        setNowMs(wakeNow);
        void tickCheckCompletion(wakeNow);
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(interval);
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [activeTimer, tickCheckCompletion, heartbeatActiveTimer]);

  const snapshot = useMemo(() => {
    if (!activeTimer) return null;
    return computeTimerSnapshot(activeTimer, nowMs);
  }, [activeTimer, nowMs]);

  const currentSubjectItem =
    subjectsWithMetrics.find((item) => item.subject.id === selectedSubjectId) ??
    subjectsWithMetrics[0] ??
    null;

  const currentTopicItem = currentSubjectItem?.topics.find(
    (tp) => tp.id === selectedTopicId,
  );

  function handleSelectPresetMinutes(preset: number) {
    setCountdownMinutes(preset);
    setCustomMinutesInput('');
    setCustomDurationError(null);
  }

  function handleChangeCustomMinutes(val: string) {
    setCustomMinutesInput(val);
    if (val.trim() === '') {
      setCustomDurationError(null);
      return;
    }
    const parsed = Number(val);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 360) {
      setCustomDurationError(t('focus.setup.customDurationError'));
    } else {
      setCustomDurationError(null);
      setCountdownMinutes(Math.round(parsed));
    }
  }

  async function handleStartSession() {
    if (!currentSubjectItem) return;
    if (mode === 'countdown' && customDurationError) {
      notify.error(customDurationError);
      return;
    }

    const plannedMinutes =
      mode === 'pomodoro'
        ? preferences?.pomodoro.focusDurationMinutes ?? 25
        : mode === 'countdown'
          ? countdownMinutes
          : linkedTimetableSessionId
            ? countdownMinutes
            : 0;

    await startSession({
      mode,
      subjectId: currentSubjectItem.subject.id,
      subjectName: currentSubjectItem.subject.name,
      subjectColorKey: currentSubjectItem.subject.colorKey,
      subjectIconKey: currentSubjectItem.subject.iconKey,
      topicId: currentTopicItem?.id,
      topicTitle: currentTopicItem?.name,
      timetableSessionId: linkedTimetableSessionId,
      sessionTitle:
        sessionTitle.trim() ||
        (currentTopicItem
          ? `${currentSubjectItem.subject.name}: ${currentTopicItem.name}`
          : currentSubjectItem.subject.name),
      sessionType,
      plannedMinutes,
    });
  }

  async function handlePostCompletionSave(options: {
    notes: string;
    markTimetableCompleted: boolean;
    nextAction: PostCompletionAction;
  }) {
    const saved = await saveAndFinishActiveSession({
      notes: options.notes,
      markTimetableCompleted: options.markTimetableCompleted,
    });

    if (saved) {
      const mins = Math.max(1, Math.round(saved.activeMs / 60_000));
      notify.success(
        t('focus.completion.toastSaved').replace('{min}', String(mins)),
      );
    }

    if (options.nextAction === 'dashboard') {
      navigate(ROUTES.dashboard);
    } else if (options.nextAction === 'timetable') {
      navigate(ROUTES.timetable);
    } else if (options.nextAction === 'same_subject' && saved) {
      setSelectedSubjectId(saved.subjectId);
      setSelectedTopicId(saved.topicId ?? '');
      setLinkedTimetableSessionId(undefined);
      setLinkedTimetableLabel(undefined);
    } else if (options.nextAction === 'another_subject') {
      const other = subjectsWithMetrics.find(
        (s) => s.subject.id !== saved?.subjectId,
      );
      if (other) {
        setSelectedSubjectId(other.subject.id);
        setSelectedTopicId('');
      }
      setLinkedTimetableSessionId(undefined);
      setLinkedTimetableLabel(undefined);
    }
  }

  const isTimerActive = Boolean(activeTimer && activeTimer.status !== 'idle');
  const canStart =
    Boolean(currentSubjectItem) &&
    !(mode === 'countdown' && Boolean(customDurationError));

  return (
    <PageContainer className="flex flex-col gap-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="focus-exit-button"
            leadingIcon={<ArrowLeft className="size-4" />}
            onClick={() => navigate(ROUTES.dashboard)}
          >
            {t('focus.action.exitFocus')}
          </Button>
          {!isDistractionFree ? (
            <div>
              <h1 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                {t('focus.pageTitle')}
              </h1>
              <p className="text-xs text-foreground-soft">
                {t('focus.pageSubtitle')} • Space: {activeStudyEnv.name}
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="focus-distraction-free-toggle"
            leadingIcon={
              isDistractionFree ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )
            }
            onClick={() => setDistractionFree(!isDistractionFree)}
          >
            {isDistractionFree
              ? t('focus.action.distractionFreeOff')
              : t('focus.action.distractionFreeOn')}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="focus-open-settings-button"
            leadingIcon={<Settings2 className="size-4" />}
            onClick={() => setSettingsOpen(true)}
          >
            {t('focus.action.openSettings')}
          </Button>

          {!isDistractionFree ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-testid="focus-open-manual-log-button"
                leadingIcon={<Plus className="size-4" />}
                onClick={() => setManualLogOpen(true)}
              >
                {t('focus.action.logManual')}
              </Button>

              <Link
                to={ROUTES.focusHistory}
                data-testid="focus-open-history-link"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <History className="size-4" />
                {t('focus.action.openHistory')}
              </Link>
            </>
          ) : null}
        </div>
      </div>

      {/* Active Virtual Study Environment & Optional Ambient Sound Bar */}
      <AmbientSoundController
        defaultPreset={activeStudyEnv.ambientSoundPreset}
        compact={isDistractionFree}
      />

      {/* Multi-Tab Synchronization Notice */}
      {externalTabActive ? (
        <div
          role="status"
          data-testid="focus-multi-tab-banner"
          className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs font-medium text-foreground"
        >
          <AlertCircle className="size-4 shrink-0 text-primary" />
          <span>{t('focus.multiTab.banner')}</span>
        </div>
      ) : null}

      {/* Interrupted / Refreshed Session Recovery Banner */}
      {recoveredBannerVisible && activeTimer && snapshot ? (
        <FocusRecoveryBanner
          activeTimer={activeTimer}
          snapshot={snapshot}
          onResume={() => void resumeSession()}
          onFinishAndSave={(overrideActiveMs) => {
            void saveAndFinishActiveSession({
              overrideActiveMs,
              status: 'completed',
            }).then((saved) => {
              if (saved) {
                const mins = Math.max(1, Math.round(saved.activeMs / 60_000));
                notify.success(
                  t('focus.completion.toastSaved').replace(
                    '{min}',
                    String(mins),
                  ),
                );
              }
            });
          }}
          onDiscard={() => void discardActiveSession()}
        />
      ) : null}

      {/* Main Focus Workspace Grid */}
      <div
        className={
          isDistractionFree
            ? 'mx-auto flex w-full max-w-2xl flex-col gap-6'
            : 'grid grid-cols-1 gap-6 lg:grid-cols-12'
        }
      >
        {/* Left/Center Column: Precision Timer Dial + Controls + Quick Notes */}
        <div
          className={
            isDistractionFree
              ? 'flex flex-col gap-5'
              : 'flex flex-col gap-5 lg:col-span-7'
          }
        >
          <FocusTimerDial
            activeTimer={activeTimer}
            snapshot={snapshot}
            previewMode={mode}
            previewSubjectName={
              currentSubjectItem?.subject.name ?? 'Select Subject'
            }
            previewSubjectColorKey={
              currentSubjectItem?.subject.colorKey ?? 'sky'
            }
            previewSubjectIconKey={
              currentSubjectItem?.subject.iconKey ?? 'BookOpen'
            }
            previewTopicTitle={currentTopicItem?.name}
            previewSessionTitle={sessionTitle}
            previewTargetMinutes={
              mode === 'pomodoro'
                ? preferences?.pomodoro.focusDurationMinutes ?? 25
                : countdownMinutes
            }
            previewPomodoroCycles={
              preferences?.pomodoro.sessionsBeforeLongBreak ?? 4
            }
            todayTimerMinutes={historySummary?.todayTimerMinutes ?? 0}
          />

          <FocusControlsBar
            activeTimer={activeTimer}
            snapshot={snapshot}
            canStart={canStart}
            onStart={() => void handleStartSession()}
            onPause={() => void pauseSession()}
            onResume={() => void resumeSession()}
            onStartBreak={() => void startBreak()}
            onPauseBreak={() => void pauseBreak()}
            onResumeBreak={() => void resumeBreak()}
            onFinishBreakEarly={() => void finishBreakAndResumeFocus()}
            onFinishSession={() => void openFinishSummary()}
            onResetSession={() => void discardActiveSession()}
          />

          {/* Quick Session Notes during active session */}
          {activeTimer ? (
            <Card data-testid="focus-live-notes-card">
              <CardContent className="flex flex-col gap-2 p-4">
                <label
                  htmlFor="focus-live-notes-textarea"
                  className="text-xs font-semibold text-foreground"
                >
                  {t('focus.dial.notesLabel')}
                </label>
                <Textarea
                  id="focus-live-notes-textarea"
                  data-testid="focus-live-notes-textarea"
                  rows={2}
                  placeholder={t('focus.dial.notesPlaceholder')}
                  value={activeTimer.notes}
                  onChange={(e) => void updateNotesDraft(e.target.value)}
                />
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Right Column: Session Configuration Panel (hidden in distraction-free mode) */}
        {!isDistractionFree ? (
          <div className="flex flex-col gap-5 lg:col-span-5">
            <FocusSetupPanel
              disabled={isTimerActive}
              subjectsWithMetrics={subjectsWithMetrics}
              selectedSubjectId={
                selectedSubjectId || currentSubjectItem?.subject.id || ''
              }
              onSelectSubjectId={(subjId) => {
                setSelectedSubjectId(subjId);
                setSelectedTopicId('');
              }}
              selectedTopicId={selectedTopicId}
              onSelectTopicId={setSelectedTopicId}
              mode={mode}
              onSelectMode={setMode}
              countdownMinutes={countdownMinutes}
              customMinutesInput={customMinutesInput}
              customDurationError={customDurationError}
              onSelectPresetMinutes={handleSelectPresetMinutes}
              onChangeCustomMinutes={handleChangeCustomMinutes}
              sessionTitle={sessionTitle}
              onChangeSessionTitle={setSessionTitle}
              sessionType={sessionType}
              onChangeSessionType={setSessionType}
              linkedTimetableSessionId={linkedTimetableSessionId}
              linkedTimetableLabel={linkedTimetableLabel}
              onUnlinkTimetableSession={() => {
                setLinkedTimetableSessionId(undefined);
                setLinkedTimetableLabel(undefined);
                const next = new URLSearchParams(searchParams);
                next.delete('sessionId');
                next.delete('blockId');
                setSearchParams(next, { replace: true });
              }}
              preferences={preferences}
            />
          </div>
        ) : null}
      </div>

      {/* Inline Session History Section (when not in distraction-free mode) */}
      {!isDistractionFree ? (
        <section
          aria-label={t('focus.history.pageTitle')}
          className="flex flex-col gap-4 border-t border-border pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-foreground">
                {t('focus.history.pageTitle')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('focus.history.pageSubtitle')}
              </p>
            </div>
          </div>

          <FocusSessionHistorySection
            sessions={filteredSessions}
            summary={historySummary}
            filter={historyFilter}
            subjectsWithMetrics={subjectsWithMetrics}
            onFilterChange={setHistoryFilter}
            onResetFilter={resetHistoryFilter}
            onUpdateSession={updateRecordedSession}
            onDeleteSession={deleteRecordedSession}
            onLogManualSession={logManualStudySession}
            manualDialogOpen={manualLogOpen}
            onManualDialogOpenChange={setManualLogOpen}
          />
        </section>
      ) : null}

      {/* Completion Summary Dialog */}
      <FocusCompletionDialog
        open={completionDialogOpen}
        onOpenChange={setCompletionDialogOpen}
        activeTimer={activeTimer}
        snapshot={snapshot}
        onConfirmSave={handlePostCompletionSave}
      />

      {/* Timer Preferences Dialog */}
      <FocusSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        preferences={preferences}
        onSavePreferences={savePreferences}
      />
    </PageContainer>
  );
}
