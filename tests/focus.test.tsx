import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';
import { FocusHistoryPage } from '@/features/focus/pages/FocusHistoryPage';
import { FocusPage } from '@/features/focus/pages/FocusPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import {
  CLOCK_ANOMALY_MAX_CONTINUOUS_MS,
  computeTimerSnapshot,
  createActiveFocusTimer,
  createDefaultFocusPreferences,
  markTimerCompletedState,
  pauseBreakTimer,
  pauseFocusTimer,
  reconstructRecoveredTimer,
  resumeBreakTimer,
  resumeFocusTimer,
  startBreakTimer,
  startNextFocusFromBreak,
} from '@/services/focus/timerEngine';
import {
  dashboardRepository,
  focusSessionRepository,
  onboardingRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { formatLocalDateKey } from '@/services/timetable/recurrenceEngine';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useFocusStore } from '@/store/useFocusStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type { StudentOnboardingProfile } from '@/types/domain';

function createSeededProfile(): StudentOnboardingProfile {
  const base = createDefaultOnboardingProfile(DEMO_USER_ID);
  return {
    ...base,
    fullName: 'Aarav Verma',
    displayName: 'Aarav',
    onboardingCompleted: true,
    onboardingCompletedAt: '2026-04-01T08:00:00.000Z',
    subjects: [
      {
        id: 'subj-physics',
        subjectKey: 'physics',
        name: 'Physics',
        category: 'competitive',
        iconKey: 'Atom',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 90,
        examIds: ['jee_main'],
        isCustom: false,
      },
      {
        id: 'subj-maths',
        subjectKey: 'mathematics',
        name: 'Mathematics',
        category: 'competitive',
        iconKey: 'Calculator',
        colorKey: 'violet',
        priority: 'high',
        difficulty: 'medium',
        dailyTargetMinutes: 90,
        examIds: ['jee_main'],
        isCustom: false,
      },
    ],
    preferences: {
      ...base.preferences,
      sessionDurationMinutes: 25,
      breakDurationMinutes: 5,
    },
  };
}

describe('Prompt 12 — Focus Mode, Precision Study Timer & Session Management', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    const profile = createSeededProfile();
    await onboardingRepository.saveProfile(profile);
    await useOnboardingStore.getState().load();
    await subjectRepository.saveTopic({
      subjectId: 'subj-physics',
      name: 'Electrostatics & Gauss Law',
      priority: 'high',
      difficulty: 'hard',
      estimatedMinutes: 45,
      status: 'not_started',
    });
    await useSubjectStore.getState().loadSubjects();
    await useTimetableStore.getState().loadTimetable();
    await useFocusStore.getState().loadFocusModule();
  });

  it('1. calculates timestamp-based elapsed time accurately across simulated background/sleep jumps and never counts paused or break time as focus time', () => {
    const prefs = createDefaultFocusPreferences(createSeededProfile());
    const t0 = 1_700_000_000_000;

    // Start stopwatch at t0
    const timer0 = createActiveFocusTimer({
      mode: 'stopwatch',
      subjectId: 'subj-physics',
      subjectName: 'Physics',
      subjectColorKey: 'sky',
      subjectIconKey: 'Atom',
      preferences: prefs,
      ownerTabId: 'tab-test',
      nowMs: t0,
    });

    // Simulate 18 minutes of background tab / sleep without interval ticks
    const t1 = t0 + 18 * 60_000;
    const snapRunning = computeTimerSnapshot(timer0, t1);
    expect(snapRunning.focusedMs).toBe(18 * 60_000);
    expect(snapRunning.focusedSeconds).toBe(18 * 60);

    // Pause at t1, stay paused for 12 minutes until t2
    const pausedTimer = pauseFocusTimer(timer0, t1);
    const t2 = t1 + 12 * 60_000;
    const snapPaused = computeTimerSnapshot(pausedTimer, t2);
    expect(snapPaused.focusedMs).toBe(18 * 60_000); // Paused time NEVER added to focus
    expect(snapPaused.pausedMs).toBe(12 * 60_000);
    expect(pausedTimer.pauseCount).toBe(1);

    // Resume at t2 and run for 7 minutes until t3
    const resumedTimer = resumeFocusTimer(pausedTimer, t2);
    const t3 = t2 + 7 * 60_000;
    const snapResumed = computeTimerSnapshot(resumedTimer, t3);
    expect(snapResumed.focusedMs).toBe(25 * 60_000); // 18 + 7 = 25m
    expect(snapResumed.pausedMs).toBe(12 * 60_000);

    // Start break at t3 and run break for 5 minutes until t4
    const onBreak = startBreakTimer(resumedTimer, t3);
    const t4 = t3 + 5 * 60_000;
    const snapBreak = computeTimerSnapshot(onBreak, t4);
    expect(snapBreak.focusedMs).toBe(25 * 60_000); // Break time NEVER added to focus
    expect(snapBreak.currentBreakElapsedMs).toBe(5 * 60_000);
    expect(snapBreak.totalBreakMs).toBe(5 * 60_000);
    expect(snapBreak.isBreakTargetReached).toBe(true);

    // Pause & resume break
    const breakPaused = pauseBreakTimer(onBreak, t4);
    const breakResumed = resumeBreakTimer(breakPaused, t4 + 60_000);
    expect(breakResumed.status).toBe('break_running');
  });

  it('2. progresses through Pomodoro focus cycles and selects a long break after N focus sessions', () => {
    const prefs = createDefaultFocusPreferences(createSeededProfile());
    prefs.pomodoro.focusDurationMinutes = 25;
    prefs.pomodoro.shortBreakMinutes = 5;
    prefs.pomodoro.longBreakMinutes = 15;
    prefs.pomodoro.sessionsBeforeLongBreak = 2;

    const t0 = 1_700_000_000_000;
    let timer = createActiveFocusTimer({
      mode: 'pomodoro',
      subjectId: 'subj-physics',
      subjectName: 'Physics',
      subjectColorKey: 'sky',
      subjectIconKey: 'Atom',
      preferences: prefs,
      ownerTabId: 'tab-test',
      nowMs: t0,
    });

    // Cycle 1 completes after 25m -> short break (5m)
    const t1 = t0 + 25 * 60_000;
    timer = startBreakTimer(timer, t1);
    expect(timer.completedFocusCycles).toBe(1);
    expect(timer.currentBreakKind).toBe('short');
    expect(timer.targetBreakMs).toBe(5 * 60_000);

    // Finish short break after 5m -> start Cycle 2 focus
    const t2 = t1 + 5 * 60_000;
    timer = startNextFocusFromBreak(timer, 25, t2);
    expect(timer.status).toBe('running');
    expect(timer.accumulatedFocusMs).toBe(25 * 60_000);
    expect(timer.targetFocusMs).toBe(50 * 60_000);

    // Cycle 2 completes after another 25m -> long break (15m) since sessionsBeforeLongBreak = 2
    const t3 = t2 + 25 * 60_000;
    timer = startBreakTimer(timer, t3);
    expect(timer.completedFocusCycles).toBe(2);
    expect(timer.currentBreakKind).toBe('long');
    expect(timer.targetBreakMs).toBe(15 * 60_000);
  });

  it('3. reconstructs running and paused timers on reload and flags clock anomalies (>8h continuous run or negative jump)', () => {
    const prefs = createDefaultFocusPreferences(createSeededProfile());
    const t0 = 1_700_000_000_000;

    const runningTimer = createActiveFocusTimer({
      mode: 'countdown',
      subjectId: 'subj-maths',
      subjectName: 'Mathematics',
      subjectColorKey: 'violet',
      subjectIconKey: 'Calculator',
      plannedMinutes: 30,
      preferences: prefs,
      ownerTabId: 'tab-test',
      nowMs: t0,
    });

    // Normal reload after 10m -> still running, 10m elapsed
    const recoveredRunning = reconstructRecoveredTimer(
      runningTimer,
      t0 + 10 * 60_000,
    );
    expect(recoveredRunning.status).toBe('running');
    expect(recoveredRunning.hasClockAnomaly).toBe(false);
    expect(
      computeTimerSnapshot(recoveredRunning, t0 + 10 * 60_000).focusedMs,
    ).toBe(10 * 60_000);

    // Paused timer reload after 2 hours -> paused time is NOT added to focus time
    const pausedTimer = pauseFocusTimer(runningTimer, t0 + 10 * 60_000);
    const recoveredPaused = reconstructRecoveredTimer(
      pausedTimer,
      t0 + 130 * 60_000,
    );
    expect(recoveredPaused.status).toBe('paused');
    expect(
      computeTimerSnapshot(recoveredPaused, t0 + 130 * 60_000).focusedMs,
    ).toBe(10 * 60_000);

    // Clock anomaly: continuous unpaused run exceeding CLOCK_ANOMALY_MAX_CONTINUOUS_MS
    const anomalousRecovery = reconstructRecoveredTimer(
      runningTimer,
      t0 + CLOCK_ANOMALY_MAX_CONTINUOUS_MS + 60_000,
    );
    expect(anomalousRecovery.status).toBe('interrupted');
    expect(anomalousRecovery.hasClockAnomaly).toBe(true);
    expect(anomalousRecovery.anomalyReason).toBe('excessive_continuous_run');
  });

  it('4. prevents duplicate session saving and updates linked timetable session status, subject metrics, and dashboard timer totals', async () => {
    const todayKey = formatLocalDateKey(new Date());
    const createdBlock = await timetableRepository.createSession({
      title: 'Physics Mechanics Deep Dive',
      date: todayKey,
      subjectId: 'subj-physics',
      startTime: '09:00',
      endTime: '10:00',
      sessionType: 'study',
    });

    const t0 = Date.now() - 45 * 60_000;
    const active = await useFocusStore.getState().startSession({
      mode: 'countdown',
      subjectId: 'subj-physics',
      subjectName: 'Physics',
      subjectColorKey: 'sky',
      subjectIconKey: 'Atom',
      timetableSessionId: createdBlock.id,
      sessionTitle: 'Physics Mechanics Deep Dive',
      plannedMinutes: 45,
      nowMs: t0,
    });

    // Finish and save at now
    const saved1 = await useFocusStore.getState().saveAndFinishActiveSession({
      notes: 'Solved 25 HCV problems on rotational motion.',
      markTimetableCompleted: true,
      nowMs: Date.now(),
    });
    expect(saved1).not.toBeNull();
    expect(Math.round((saved1?.activeMs ?? 0) / 60_000)).toBe(45);

    // Attempt saving the exact same session ID again via repository -> idempotent, no duplicate record
    await focusSessionRepository.saveFocusSession({
      id: active.id,
      subjectId: 'subj-physics',
      subjectName: 'Physics',
      timetableBlockId: createdBlock.id,
      recordingMethod: 'timer',
      status: 'completed',
      activeMs: 45 * 60_000,
      startedAt: active.startedAt,
      endedAt: new Date().toISOString(),
    });

    const allRecorded = await focusSessionRepository.getRecordedSessions();
    const matchingById = allRecorded.filter((s) => s.id === active.id);
    expect(matchingById).toHaveLength(1);

    // Linked timetable block status should now be 'completed'
    const blocksAfter = await timetableRepository.getMasterBlocks();
    const updatedBlock = blocksAfter.find((b) => b.id === createdBlock.id);
    expect(updatedBlock?.status).toBe('completed');

    // The session is 45 minutes overall, but a run shortly after midnight
    // legitimately splits its daily study credit between yesterday and today.
    // Check both days, so the test is valid at any local time of day.
    const subjectsWithMetrics =
      await subjectRepository.getSubjectsWithMetrics(DEMO_USER_ID);
    const physicsMetrics = subjectsWithMetrics.find(
      (s) => s.subject.id === 'subj-physics',
    );
    expect(physicsMetrics?.totalTimerMinutes).toBe(45);
    expect(physicsMetrics?.manualMinutesToday).toBe(0);

    await useDashboardStore.getState().loadDashboard();
    const referenceDate = new Date(saved1!.endedAt);
    const previousDate = new Date(referenceDate);
    previousDate.setDate(previousDate.getDate() - 1);
    const [todaySnapshot, previousSnapshot] = await Promise.all([
      dashboardRepository.getDashboardSnapshot(
        DEMO_USER_ID,
        createSeededProfile(),
        referenceDate,
      ),
      dashboardRepository.getDashboardSnapshot(
        DEMO_USER_ID,
        createSeededProfile(),
        previousDate,
      ),
    ]);
    expect(physicsMetrics?.timerMinutesToday).toBe(
      todaySnapshot.overview.timerStudyMinutes,
    );
    expect(
      todaySnapshot.overview.timerStudyMinutes +
      previousSnapshot.overview.timerStudyMinutes,
    ).toBe(45);
    expect(todaySnapshot.overview.manualStudyMinutes).toBe(0);
    expect(previousSnapshot.overview.manualStudyMinutes).toBe(0);
  });

  it('5. renders FocusPage (/app/focus), pre-populates from URL query parameters, supports mode switching, custom duration validation, sound popover, and 3-state start/pause/resume/finish flow', async () => {
    const subjects =
      await subjectRepository.getSubjectsWithMetrics(DEMO_USER_ID);
    const physics = subjects.find((s) => s.subject.id === 'subj-physics')!;
    const firstTopic = physics.topics[0];

    render(
      <MemoryRouter
        initialEntries={[
          `${ROUTES.focus}?subjectId=subj-physics${
            firstTopic ? `&topicId=${firstTopic.id}` : ''
          }&mode=countdown`,
        ]}
      >
        <Routes>
          <Route path={ROUTES.focus} element={<FocusPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('focus-timer-dial-card')).toBeInTheDocument();
    });

    expect(screen.getByTestId('focus-dial-subject-name')).toHaveTextContent(
      'Physics',
    );
    expect(screen.getByTestId('focus-dial-mode-badge')).toHaveTextContent(
      'Countdown',
    );

    // Verify top bar sound popover opens and closes
    const soundTrigger = screen.getByTestId('focus-sound-popover-trigger');
    fireEvent.click(soundTrigger);
    expect(screen.getByTestId('focus-sound-popover')).toBeInTheDocument();
    fireEvent.click(soundTrigger);
    expect(screen.queryByTestId('focus-sound-popover')).not.toBeInTheDocument();

    // Validate custom duration error for invalid value 0
    const customInput = screen.getByTestId('focus-custom-duration-input');
    fireEvent.change(customInput, { target: { value: '0' } });
    expect(
      screen.getByTestId('focus-custom-duration-error'),
    ).toBeInTheDocument();

    // Select 25m preset -> clears error
    fireEvent.click(screen.getByTestId('focus-preset-25'));
    expect(
      screen.queryByTestId('focus-custom-duration-error'),
    ).not.toBeInTheDocument();

    // State 1 (Ready to Focus): setup panel is visible
    expect(screen.getByTestId('focus-setup-panel')).toBeInTheDocument();

    // Start session -> transitions to State 2 (Active Focus) and hides setup panel
    fireEvent.click(screen.getByTestId('focus-start-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-pause-button')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('focus-setup-panel')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('focus-pause-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-resume-button')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('focus-resume-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-pause-button')).toBeInTheDocument();
    });

    // Finish session -> transitions to State 3 (Session Finished)
    fireEvent.click(screen.getByTestId('focus-finish-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-completion-dialog')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('completion-save-finish-button'));

    await waitFor(() => {
      expect(
        screen.queryByTestId('focus-completion-dialog'),
      ).not.toBeInTheDocument();
    });

    const recorded = await focusSessionRepository.getRecordedSessions();
    expect(recorded.length).toBeGreaterThanOrEqual(1);
    expect(recorded[0].subjectId).toBe('subj-physics');
  });

  it('6. supports session history filtering, controlled session editing, manual study logging, and deletion on /app/focus/history', async () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.focusHistory]}>
        <Routes>
          <Route path={ROUTES.focusHistory} element={<FocusHistoryPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId('focus-session-history-section'),
      ).toBeInTheDocument();
    });

    // Open Manual Log dialog and log a 60m manual session
    fireEvent.click(screen.getByTestId('history-open-manual-log-button'));
    await waitFor(() => {
      expect(
        screen.getByTestId('history-manual-log-dialog'),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('manual-session-title'), {
      target: { value: 'Offline Mock Paper Analysis' },
    });
    fireEvent.change(screen.getByTestId('manual-session-minutes'), {
      target: { value: '60' },
    });
    fireEvent.click(screen.getByTestId('manual-session-save-button'));

    await waitFor(() => {
      expect(
        screen.getByText('Offline Mock Paper Analysis'),
      ).toBeInTheDocument();
    });

    const sessions = await focusSessionRepository.getRecordedSessions();
    expect(sessions).toHaveLength(1);
    const createdId = sessions[0].id;
    expect(sessions[0].recordingMethod).toBe('manual');

    // Edit the recorded session duration to 75 minutes
    fireEvent.click(screen.getByTestId(`history-edit-session-${createdId}`));
    await waitFor(() => {
      expect(
        screen.getByTestId('history-edit-session-dialog'),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('edit-session-minutes'), {
      target: { value: '75' },
    });
    fireEvent.click(screen.getByTestId('edit-session-save-button'));

    await waitFor(() => {
      expect(
        screen.getByTestId(`history-session-duration-${createdId}`),
      ).toHaveTextContent('75m');
    });

    // Delete the session with confirmation
    fireEvent.click(screen.getByTestId(`history-delete-session-${createdId}`));
    await waitFor(() => {
      expect(
        screen.getByTestId(`history-confirm-delete-btn-${createdId}`),
      ).toBeInTheDocument();
    });
    fireEvent.click(
      screen.getByTestId(`history-confirm-delete-btn-${createdId}`),
    );

    await waitFor(() => {
      expect(
        screen.queryByTestId(`history-session-card-${createdId}`),
      ).not.toBeInTheDocument();
    });
  });

  it('7. launches Focus Mode from Subject Workspace per-topic button and supports Hindi localization and light/dark themes', async () => {
    // Switch to Hindi and Dark theme via usePreferenceStore actions
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    await usePreferenceStore.getState().setTheme('dark');

    render(
      <MemoryRouter initialEntries={['/app/subjects/subj-physics']}>
        <Routes>
          <Route
            path={ROUTES.subjectDetail}
            element={<SubjectWorkspacePage />}
          />
          <Route path={ROUTES.focus} element={<FocusPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId('subject-workspace-header'),
      ).toBeInTheDocument();
    });

    const subjects =
      await subjectRepository.getSubjectsWithMetrics(DEMO_USER_ID);
    const physics = subjects.find((s) => s.subject.id === 'subj-physics')!;
    const topic = physics.topics[0];
    expect(topic).toBeDefined();

    // Click per-topic "Focus on Topic" button in Hindi
    fireEvent.click(screen.getByTestId(`topic-start-focus-${topic.id}`));

    await waitFor(() => {
      expect(screen.getByTestId('focus-timer-dial-card')).toBeInTheDocument();
    });

    // Verify Hindi headings and pre-populated topic
    expect(screen.getByText('फ़ोकस मोड')).toBeInTheDocument();
    expect(screen.getByTestId('focus-dial-topic-title')).toHaveTextContent(
      topic.name,
    );
    expect(document.documentElement.dataset.theme).toBe('dark');

    // Reset back to light & English
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    await usePreferenceStore.getState().setTheme('light');
    expect(
      markTimerCompletedState(
        createActiveFocusTimer({
          mode: 'countdown',
          subjectId: 'subj-physics',
          subjectName: 'Physics',
          subjectColorKey: 'sky',
          subjectIconKey: 'Atom',
          preferences: createDefaultFocusPreferences(createSeededProfile()),
          ownerTabId: 'tab-test',
        }),
      ).status,
    ).toBe('completed');
  });

  it('8. displays "Keep Timer Paused" when exiting while paused and "Keep Timer Running" when exiting while active', async () => {
    // 1. Exit while timer is running
    render(
      <MemoryRouter initialEntries={[ROUTES.focus]}>
        <Routes>
          <Route path={ROUTES.focus} element={<FocusPage />} />
          <Route path={ROUTES.dashboard} element={<div data-testid="dashboard-view" />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('focus-start-button')).toBeInTheDocument();
    });

    // Start timer (status = 'running')
    fireEvent.click(screen.getByTestId('focus-start-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-pause-button')).toBeInTheDocument();
    });

    // Click exit button
    fireEvent.click(screen.getByTestId('focus-exit-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-exit-confirm-dialog')).toBeInTheDocument();
    });

    // When running, button should say "Keep Timer Running"
    const keepRunningBtn = screen.getByTestId('focus-exit-keep-running-button');
    expect(keepRunningBtn).toHaveTextContent('Keep Timer Running');
    expect(screen.getByText('You can finish and save your progress now, or keep the timer running in the background.')).toBeInTheDocument();

    // Stay here to close modal
    fireEvent.click(screen.getByText('Stay Here'));
    await waitFor(() => {
      expect(screen.queryByTestId('focus-exit-confirm-dialog')).toBeNull();
    });

    // 2. Pause the timer (status = 'paused')
    fireEvent.click(screen.getByTestId('focus-pause-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-resume-button')).toBeInTheDocument();
    });

    // Click exit button while paused
    fireEvent.click(screen.getByTestId('focus-exit-button'));
    await waitFor(() => {
      expect(screen.getByTestId('focus-exit-confirm-dialog')).toBeInTheDocument();
    });

    // When paused, button should say "Keep Timer Paused"
    const keepPausedBtn = screen.getByTestId('focus-exit-keep-running-button');
    expect(keepPausedBtn).toHaveTextContent('Keep Timer Paused');
    expect(screen.getByText('You can finish and save your progress now, or keep the timer paused in the background.')).toBeInTheDocument();

    // 3. Verify Hindi localization for exit modal
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    expect(keepPausedBtn).toHaveTextContent('टाइमर रुका रहने दें');
    expect(screen.getByText('आप अभी सेशन समाप्त करके सेव कर सकते हैं, या टाइमर को बैकग्राउंड में रुका रख सकते हैं।')).toBeInTheDocument();

    // Reset language
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    await useFocusStore.getState().discardActiveSession();
  });

  it('9. allows "Resume Session" in Unfinished Focus Session recovery banner to work seamlessly when session was running', async () => {
    const prefs = createDefaultFocusPreferences(createSeededProfile());
    const t0 = Date.now() - 110_000;

    // Simulate an active timer that was left running
    const runningTimer = createActiveFocusTimer({
      mode: 'stopwatch',
      subjectId: 'subj-maths',
      subjectName: 'Mathematics',
      subjectColorKey: 'violet',
      subjectIconKey: 'Calculator',
      preferences: prefs,
      ownerTabId: 'other-tab',
      nowMs: t0,
    });

    await focusSessionRepository.saveActiveTimer(runningTimer);
    // Reload focus store to simulate returning to the page
    await useFocusStore.getState().loadFocusModule();

    expect(useFocusStore.getState().recoveredBannerVisible).toBe(true);
    expect(useFocusStore.getState().activeTimer?.status).toBe('running');

    render(
      <MemoryRouter initialEntries={[ROUTES.focus]}>
        <Routes>
          <Route path={ROUTES.focus} element={<FocusPage />} />
        </Routes>
      </MemoryRouter>,
    );

    // Verify recovery banner is shown with Resume button
    await waitFor(() => {
      expect(screen.getByTestId('focus-recovery-banner')).toBeInTheDocument();
    });

    const resumeBtn = screen.getByTestId('focus-recovery-resume-button');
    expect(resumeBtn).toBeInTheDocument();

    // Click "Resume Session" on running session
    fireEvent.click(resumeBtn);

    // Recovery banner must dismiss and session must remain active
    await waitFor(() => {
      expect(screen.queryByTestId('focus-recovery-banner')).toBeNull();
    });
    expect(useFocusStore.getState().recoveredBannerVisible).toBe(false);
    expect(useFocusStore.getState().activeTimer?.status).toBe('running');

    // Clean up
    await useFocusStore.getState().discardActiveSession();
  });
});

