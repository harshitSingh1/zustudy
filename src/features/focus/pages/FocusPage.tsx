import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/components/ui/notify';
import {
  FocusCompletionDialog,
  type PostCompletionAction,
} from '@/features/focus/components/FocusCompletionDialog';
import { FocusControlsBar } from '@/features/focus/components/FocusControlsBar';
import { FocusRecoveryBanner } from '@/features/focus/components/FocusRecoveryBanner';
import { FocusSetupPanel } from '@/features/focus/components/FocusSetupPanel';
import { FocusTimerDial } from '@/features/focus/components/FocusTimerDial';
import { AmbientSoundController } from '@/features/gamification/components/AmbientSoundController';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { computeTimerSnapshot } from '@/services/focus/timerEngine';
import { timetableBlocksStore } from '@/services/repositories';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useFocusStore } from '@/store/useFocusStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type {
  ExpandedTimetableOccurrence,
  FocusTimerMode,
  SubjectWithMetrics,
  TimetableSessionBlock,
  TimetableSessionType,
} from '@/types/domain';

export function resolvePlannedSetupForSubject(params: {
  subjectItem?: SubjectWithMetrics | null;
  masterBlocks: TimetableSessionBlock[];
  urlSessionId?: string | null;
  urlPlannedMinutes?: number | null;
}): {
  matchedOcc?: ExpandedTimetableOccurrence | TimetableSessionBlock;
  plannedMinutes: number | null;
} {
  const { subjectItem, masterBlocks, urlSessionId, urlPlannedMinutes } = params;
  const todayKey = formatLocalDateKey(new Date());
  const occurrences =
    masterBlocks.length > 0
      ? expandBlocksForDateRange(
          masterBlocks,
          addDaysToDateKey(todayKey, -7),
          addDaysToDateKey(todayKey, 14),
        )
      : [];

  if (urlSessionId) {
    const matchedOcc =
      occurrences.find(
        (occ) => occ.id === urlSessionId || occ.masterBlockId === urlSessionId,
      ) ?? masterBlocks.find((b) => b.id === urlSessionId);
    if (matchedOcc) {
      return {
        matchedOcc,
        plannedMinutes:
          matchedOcc.plannedMinutes > 0
            ? matchedOcc.plannedMinutes
            : urlPlannedMinutes ?? null,
      };
    }
  }

  if (urlPlannedMinutes && urlPlannedMinutes > 0) {
    return {
      plannedMinutes: urlPlannedMinutes,
    };
  }

  if (subjectItem) {
    const todaySubjectOccurrences = occurrences.filter(
      (occ) =>
        occ.date === todayKey &&
        occ.subjectId === subjectItem.subject.id &&
        occ.status !== 'skipped',
    );
    const activeTodayOcc =
      todaySubjectOccurrences.find(
        (occ) => occ.status === 'in_progress' || occ.status === 'planned',
      ) ?? todaySubjectOccurrences[0];

    if (activeTodayOcc && activeTodayOcc.plannedMinutes > 0) {
      return {
        matchedOcc: activeTodayOcc,
        plannedMinutes: activeTodayOcc.plannedMinutes,
      };
    }

    if (subjectItem.plannedMinutesToday > 0) {
      return {
        plannedMinutes: subjectItem.plannedMinutesToday,
      };
    }

    if (
      subjectItem.subject.targetSource === 'planner' &&
      subjectItem.subject.dailyTargetMinutes > 0
    ) {
      return {
        plannedMinutes: subjectItem.subject.dailyTargetMinutes,
      };
    }
  }

  return { plannedMinutes: null };
}

export function FocusPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Stores
  const activeTimer = useFocusStore((s) => s.activeTimer);
  const recoveredBannerVisible = useFocusStore((s) => s.recoveredBannerVisible);
  const completionDialogOpen = useFocusStore((s) => s.completionDialogOpen);
  const preferences = useFocusStore((s) => s.preferences);
  const externalTabActive = useFocusStore((s) => s.externalTabActive);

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
  const savePreferences = useFocusStore((s) => s.savePreferences);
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
  const [countdownMinutes, setCountdownMinutes] = useState(25);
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

  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const hasSeededPreferencesRef = useRef(false);

  const effectiveMasterBlocks = useMemo(() => {
    if (masterBlocks.length > 0) return masterBlocks;
    return timetableBlocksStore.read() ?? [];
  }, [masterBlocks]);

  // Load modules on mount
  useEffect(() => {
    void loadSubjects();
    void loadTimetable();
    void loadFocusModule();
  }, [loadSubjects, loadTimetable, loadFocusModule]);

  // Resolve URL parameters (?subjectId=..., ?sessionId=... or ?blockId=..., ?plannedMinutes=..., ?topicId=..., ?mode=...)
  // and seed defaults from preferences only when no planned duration is active.
  useEffect(() => {
    const urlSubjectId = searchParams.get('subjectId');
    const urlTopicId = searchParams.get('topicId');
    const urlSessionId =
      searchParams.get('sessionId') ?? searchParams.get('blockId');
    const urlMode = searchParams.get('mode');
    const rawPlannedParam = Number(
      searchParams.get('plannedMinutes') ?? searchParams.get('duration'),
    );
    const urlPlannedMinutes =
      Number.isFinite(rawPlannedParam) &&
      rawPlannedParam >= 1 &&
      rawPlannedParam <= 360
        ? Math.round(rawPlannedParam)
        : null;

    const explicitValidMode: FocusTimerMode | null =
      urlMode === 'stopwatch' ||
      urlMode === 'countdown' ||
      urlMode === 'pomodoro'
        ? urlMode
        : null;

    if (explicitValidMode) {
      setMode(explicitValidMode);
    }

    if (urlPlannedMinutes) {
      setCountdownMinutes(urlPlannedMinutes);
      if (!explicitValidMode) {
        setMode('countdown');
      }
    }

    const fallbackSubject =
      subjectsWithMetrics.find((s) => s.subject.id === urlSubjectId) ??
      subjectsWithMetrics[0];

    const resolvedPlanned = resolvePlannedSetupForSubject({
      subjectItem: fallbackSubject,
      masterBlocks: effectiveMasterBlocks,
      urlSessionId,
      urlPlannedMinutes,
    });

    if (resolvedPlanned.matchedOcc) {
      const matchedOcc = resolvedPlanned.matchedOcc;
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
      if (resolvedPlanned.plannedMinutes && resolvedPlanned.plannedMinutes > 0) {
        setCountdownMinutes(resolvedPlanned.plannedMinutes);
        if (!explicitValidMode) {
          setMode('countdown');
        }
      }
      return;
    }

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
          if (
            !resolvedPlanned.plannedMinutes &&
            topicMatch.estimatedMinutes > 0 &&
            !explicitValidMode
          ) {
            setCountdownMinutes(topicMatch.estimatedMinutes);
          }
        }
      }

      if (resolvedPlanned.plannedMinutes && resolvedPlanned.plannedMinutes > 0) {
        setCountdownMinutes(resolvedPlanned.plannedMinutes);
        if (!explicitValidMode) {
          setMode('countdown');
        }
        return;
      }
    }

    if (
      preferences &&
      !hasSeededPreferencesRef.current &&
      !urlSessionId &&
      !urlPlannedMinutes
    ) {
      hasSeededPreferencesRef.current = true;
      if (!explicitValidMode) {
        setMode(preferences.defaultMode);
      }
      setCountdownMinutes(preferences.defaultCountdownMinutes);
    }
  }, [subjectsWithMetrics, effectiveMasterBlocks, searchParams, preferences]);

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

  const isTimerActive = Boolean(activeTimer && activeTimer.status !== 'idle');
  const isTimerPaused =
    activeTimer?.status === 'paused' ||
    activeTimer?.status === 'interrupted' ||
    activeTimer?.status === 'break_paused';

  // Escape key to exit Focus Mode (prompts confirmation when session is active)
  useEffect(() => {
    function handleEscKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      if (completionDialogOpen || exitConfirmOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (isTimerActive) {
        e.preventDefault();
        setExitConfirmOpen(true);
      }
    }
    window.addEventListener('keydown', handleEscKey);
    return () => window.removeEventListener('keydown', handleEscKey);
  }, [isTimerActive, completionDialogOpen, exitConfirmOpen]);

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

  async function handleUpdatePomodoroMinutes(
    focusMinutes: number,
    shortBreakMinutes: number,
  ) {
    if (!preferences) return;
    await savePreferences({
      pomodoro: {
        ...preferences.pomodoro,
        focusDurationMinutes: focusMinutes,
        shortBreakMinutes,
      },
    });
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
    }
  }

  function handleExitClick() {
    if (isTimerActive && activeTimer?.status !== 'completed') {
      setExitConfirmOpen(true);
    } else {
      navigate(ROUTES.dashboard);
    }
  }

  const canStart =
    Boolean(currentSubjectItem) &&
    !(mode === 'countdown' && Boolean(customDurationError));

  return (
    <PageContainer className="flex flex-col items-center justify-center py-4 sm:py-6">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
        {/* Compact Top Bar: Exit Focus + Focus Mode Title + Sound Popover */}
        <header className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="focus-exit-button"
            leadingIcon={<ArrowLeft className="size-4" />}
            onClick={handleExitClick}
            className="rounded-xl font-bold"
          >
            {t('focus.action.exitFocus')}
          </Button>

          <h1 className="font-heading text-lg font-black tracking-tight text-slate-900 sm:text-xl dark:text-white">
            {t('focus.pageTitle')}
          </h1>

          <div data-tour-target="focus.ambient-sound">
            <AmbientSoundController variant="popover" />
          </div>
        </header>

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
                  const mins = Math.max(
                    1,
                    Math.round(saved.activeMs / 60_000),
                  );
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

        {/* Centerpiece Circular Timer Dial */}
        <div data-tour-target="focus.timer-dial">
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
          />
        </div>

        {/* STATE 1 ONLY: Compact Mode & Subject Setup Panel (Disappears during Active Focus) */}
        {!isTimerActive && (
          <div data-tour-target="focus.setup-panel">
            <FocusSetupPanel
              disabled={false}
              subjectsWithMetrics={subjectsWithMetrics}
              selectedSubjectId={
                selectedSubjectId || currentSubjectItem?.subject.id || ''
              }
              onSelectSubjectId={(subjId) => {
                setSelectedSubjectId(subjId);
                setSelectedTopicId('');
                const nextSubjItem = subjectsWithMetrics.find(
                  (item) => item.subject.id === subjId,
                );
                const nextPlanned = resolvePlannedSetupForSubject({
                  subjectItem: nextSubjItem,
                  masterBlocks: effectiveMasterBlocks,
                });
                if (nextPlanned.matchedOcc) {
                  setLinkedTimetableSessionId(nextPlanned.matchedOcc.id);
                  setLinkedTimetableLabel(
                    `${nextPlanned.matchedOcc.date} · ${nextPlanned.matchedOcc.startTime}–${nextPlanned.matchedOcc.endTime} (${nextPlanned.matchedOcc.plannedMinutes}m)`,
                  );
                } else {
                  setLinkedTimetableSessionId(undefined);
                  setLinkedTimetableLabel(undefined);
                }
                if (nextPlanned.plannedMinutes && nextPlanned.plannedMinutes > 0) {
                  setCountdownMinutes(nextPlanned.plannedMinutes);
                  setMode('countdown');
                }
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
              onUpdatePomodoroMinutes={(focusMin, shortMin) =>
                void handleUpdatePomodoroMinutes(focusMin, shortMin)
              }
            />
          </div>
        )}

        {/* Primary Action Controls (Start Focusing / Pause / Resume / Finish / Skip Break) */}
        <div data-tour-target="focus.timer-controls">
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
        </div>
      </div>

      {/* STATE 3: Compact Session Finished Dialog */}
      <FocusCompletionDialog
        open={completionDialogOpen}
        onOpenChange={setCompletionDialogOpen}
        activeTimer={activeTimer}
        snapshot={snapshot}
        onConfirmSave={handlePostCompletionSave}
      />

      {/* Exit Confirmation Dialog when leaving an active session */}
      <Dialog open={exitConfirmOpen} onOpenChange={setExitConfirmOpen}>
        <DialogContent
          data-testid="focus-exit-confirm-dialog"
          className="max-w-sm rounded-3xl"
        >
          <DialogHeader>
            <DialogTitle>{t('focus.exitConfirm.title')}</DialogTitle>
            <DialogDescription>
              {isTimerPaused
                ? t('focus.exitConfirm.descPaused')
                : t('focus.exitConfirm.descRunning')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              size="md"
              data-testid="focus-exit-finish-save-button"
              onClick={() => {
                setExitConfirmOpen(false);
                void openFinishSummary();
              }}
            >
              {t('focus.exitConfirm.finishAndExit')}
            </Button>
            <Button
              type="button"
              size="md"
              variant="secondary"
              data-testid="focus-exit-keep-running-button"
              onClick={() => {
                setExitConfirmOpen(false);
                navigate(ROUTES.dashboard);
              }}
            >
              {isTimerPaused
                ? t('focus.exitConfirm.keepPaused')
                : t('focus.exitConfirm.keepRunning')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setExitConfirmOpen(false)}
            >
              {t('focus.exitConfirm.stay')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

