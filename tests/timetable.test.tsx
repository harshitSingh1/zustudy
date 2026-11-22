import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultOnboardingProfile,
  getDefaultCoreSubjects,
} from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  focusSessionRepository,
  onboardingRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import {
  assignOverlapColumns,
  calculateDurationMinutes,
  detectSessionConflicts,
  suggestNextAvailableStartTime,
} from '@/services/timetable/conflictDetector';
import {
  addDaysToDateKey,
  applyScopedSessionDelete,
  applyScopedSessionUpdate,
  expandBlocksForDateRange,
  getTodayDateKey,
  getWeekDaysMondayFirst,
} from '@/services/timetable/recurrenceEngine';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type { StudentOnboardingProfile } from '@/types/domain';
import { renderRoute } from './renderRoute';

async function seedCompletedOnboardingWithSubjects() {
  const baseProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
  const completedProfile: StudentOnboardingProfile = {
    ...baseProfile,
    fullName: 'Aarav Sharma',
    displayName: 'Aarav',
    onboardingCompleted: true,
    onboardingCompletedAt: '2026-11-01T08:00:00.000Z',
    availability: {
      ...baseProfile.availability,
      preferredPeriods: ['morning', 'evening'],
      dailyAvailableMinutes: 240,
      availableDays: [1, 2, 3, 4, 5, 6],
      wakeUpTime: '06:00',
      sleepTime: '22:30',
      fixedCommitments: [
        {
          id: 'comm_1',
          title: 'College Lecture',
          category: 'college_hours',
          days: [1, 2, 3, 4, 5, 6, 7],
          startTime: '11:00',
          endTime: '13:00',
          crossesMidnight: false,
        },
      ],
    },
    goals: {
      ...baseProfile.goals,
      dailyStudyMinutes: 240,
      weeklyStudyMinutes: 1440,
    },
    subjects: [
      {
        id: 'subj_math',
        subjectKey: 'mathematics',
        name: 'Mathematics',
        category: 'competitive',
        iconKey: 'calculator',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 120,
        examIds: ['ssc_cgl'],
        isCustom: false,
        isActive: true,
      },
      {
        id: 'subj_phys',
        subjectKey: 'physics',
        name: 'Physics',
        category: 'competitive',
        iconKey: 'zap',
        colorKey: 'violet',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 90,
        examIds: ['ssc_cgl'],
        isCustom: false,
        isActive: true,
      },
    ],
  };

  await onboardingRepository.saveProfile(completedProfile);
  await subjectRepository.syncFromOnboardingSubjects(
    DEMO_USER_ID,
    completedProfile.subjects,
    100,
  );
  // Add a topic to Mathematics and an archived/inactive subject to verify filtering
  await subjectRepository.saveTopic(
    {
      id: 'top_calc',
      subjectId: 'subj_math',
      name: 'Calculus',
      priority: 'high',
      difficulty: 'hard',
      status: 'in_progress',
      estimatedMinutes: 90,
    },
    DEMO_USER_ID,
  );
  await subjectRepository.saveSubject(
    {
      id: 'subj_deleted',
      name: 'Archived Subject',
      category: 'competitive',
      iconKey: 'book-open',
      colorKey: 'rose',
      priority: 'low',
      difficulty: 'easy',
      dailyTargetMinutes: 60,
      isActive: false,
    },
    DEMO_USER_ID,
  );

  useOnboardingStore.getState().resetStoreForTests();
  await useOnboardingStore.getState().load();

  useSubjectStore.getState().resetStoreForTests();
  await useSubjectStore.getState().loadSubjects();

  useTimetableStore.getState().resetStoreForTests();
  useTimetableStore.getState().setViewMode('week');
  await useTimetableStore.getState().loadTimetable();

  await useDashboardStore.getState().resetDashboardData();
}

describe('Timetable domain engines (Recurrence & Conflict Detection)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await seedCompletedOnboardingWithSubjects();
  });

  it('expands daily, weekday, custom-weekday, and monthly recurring blocks with overrides and exclusions', async () => {
    const dailyBlock = await timetableRepository.createSession({
      id: 'blk_daily',
      subjectId: 'subj_math',
      subjectName: 'Mathematics',
      title: 'Morning Calculus Drill',
      sessionType: 'study',
      priority: 'high',
      date: '2026-11-02', // Monday
      startTime: '07:00',
      endTime: '08:30',
      breakMinutes: 10,
      colorKey: 'sky',
      recurrence: {
        frequency: 'daily',
        interval: 1,
        endType: 'after_occurrences',
        maxOccurrences: 4,
      },
      tags: ['calculus'],
    });

    let blocks = [dailyBlock];
    let expanded = expandBlocksForDateRange(blocks, '2026-11-02', '2026-11-08');
    expect(expanded).toHaveLength(4);

    // Override Tuesday ('single' scope) and delete Wednesday ('single' scope)
    const tueOcc = expanded.find((o) => o.date === '2026-11-03')!;
    blocks = applyScopedSessionUpdate(
      blocks,
      tueOcc,
      { status: 'completed', title: 'Calculus Special Session' },
      'single',
    );
    const wedOcc = expandBlocksForDateRange(blocks, '2026-11-02', '2026-11-08').find(
      (o) => o.date === '2026-11-04',
    )!;
    blocks = applyScopedSessionDelete(blocks, wedOcc, 'single');

    expanded = expandBlocksForDateRange(blocks, '2026-11-02', '2026-11-08');
    expect(expanded).toHaveLength(3);
    expect(expanded.map((o) => o.date)).toEqual([
      '2026-11-02',
      '2026-11-03',
      '2026-11-05',
    ]);

    const tuesday = expanded.find((o) => o.date === '2026-11-03');
    expect(tuesday?.status).toBe('completed');
    expect(tuesday?.title).toBe('Calculus Special Session');
  });

  it('detects session overlaps, fixed commitment overlaps, and assigns overlap columns', async () => {
    const profile = useOnboardingStore.getState().profile;

    const existingBlock = await timetableRepository.createSession({
      id: 'blk_1',
      subjectId: 'subj_math',
      subjectName: 'Mathematics',
      title: 'Existing Math Block',
      sessionType: 'study',
      priority: 'high',
      date: '2026-11-02',
      startTime: '08:00',
      endTime: '09:30',
      colorKey: 'sky',
    });

    const existingOccurrences = expandBlocksForDateRange(
      [existingBlock],
      '2026-11-02',
      '2026-11-02',
    );

    // Candidate overlapping both existing session (08:00-09:30) and commitment (11:00-13:00)
    const conflicts = detectSessionConflicts(
      {
        date: '2026-11-02',
        startTime: '09:00',
        endTime: '12:00',
      },
      existingOccurrences,
      profile,
    );

    expect(conflicts.some((c) => c.kind === 'session_overlap')).toBe(true);
    expect(conflicts.some((c) => c.kind === 'fixed_commitment')).toBe(true);

    // Verify side-by-side column assignment for overlapping sessions
    const secondBlock = await timetableRepository.createSession({
      id: 'blk_2',
      subjectId: 'subj_phys',
      subjectName: 'Physics',
      title: 'Overlapping Physics Block',
      date: '2026-11-02',
      startTime: '08:30',
      endTime: '10:00',
      colorKey: 'violet',
    });
    const bothExpanded = expandBlocksForDateRange(
      [existingBlock, secondBlock],
      '2026-11-02',
      '2026-11-02',
    );
    const positioned = assignOverlapColumns(bothExpanded);
    expect(positioned[0].totalColumns).toBe(2);
    expect(positioned[1].totalColumns).toBe(2);
    expect(positioned[0].columnIndex).not.toBe(positioned[1].columnIndex);
  });

  it('calculates duration and suggests the next non-overlapping study slot', async () => {
    expect(calculateDurationMinutes('09:00', '10:30')).toBe(90);
    expect(calculateDurationMinutes('10:30', '09:00')).toBeLessThanOrEqual(0);

    const profile = useOnboardingStore.getState().profile;

    // When 09:00 is free, suggests 09:00
    expect(suggestNextAvailableStartTime('2026-11-02', [], profile, 60)).toBe('09:00');

    // When 09:00-10:00 is occupied, suggests 10:00
    const morningBlock = await timetableRepository.createSession({
      id: 'blk_morning',
      subjectId: 'subj_math',
      subjectName: 'Mathematics',
      title: 'Morning Math',
      date: '2026-11-02',
      startTime: '09:00',
      endTime: '10:00',
      breakMinutes: 0,
      colorKey: 'sky',
    });
    const occs = expandBlocksForDateRange([morningBlock], '2026-11-02', '2026-11-02');
    expect(suggestNextAvailableStartTime('2026-11-02', occs, profile, 60)).toBe('10:00');
  });
});

describe('Redesigned TimetablePage UI & Interactive Study Planner Flows', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    usePreferenceStore.getState().setInterfaceLanguage('en');
    await seedCompletedOnboardingWithSubjects();
  });

  it('renders the friendly "My Study Plan" heading, removes the redundant bottom section, and shows "+ Add Subject" in Your Subjects', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable');

    // 1. Heading badge and summary bar
    expect(await screen.findByTestId('timetable-heading-badge')).toBeInTheDocument();
    expect(screen.getByTestId('timetable-summary-bar')).toBeInTheDocument();

    // 2. Redundant bottom section is completely removed
    expect(
      screen.queryByText('Want to fit in another revision or mock block today?'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('timetable-bottom-add-session-button'),
    ).not.toBeInTheDocument();

    // 3. 7-day weekly strip is visible by default
    const todayKey = getTodayDateKey();
    const weekDays = getWeekDaysMondayFirst(todayKey);
    expect(screen.getByTestId('timetable-week-strip')).toBeInTheDocument();
    for (const dayKey of weekDays) {
      expect(screen.getByTestId(`weekly-day-tile-${dayKey}`)).toBeInTheDocument();
    }

    // 4. 3 compact study summary cards
    expect(screen.getByTestId('timetable-summary-planned-minutes')).toHaveTextContent('0m');
    expect(screen.getByTestId('timetable-summary-completed-count')).toHaveTextContent('0');
    expect(screen.getByTestId('timetable-summary-daily-goal')).toHaveTextContent('4h');

    // 5. Colourful subject cards show "+ Add Subject" button and active subjects
    const subjectCardsSection = screen.getByTestId('timetable-subject-cards');
    expect(
      screen.getByTestId('timetable-add-subject-button'),
    ).toHaveTextContent('+ Add Subject');
    expect(
      screen.getByTestId('timetable-subject-card-subj_math'),
    ).toHaveTextContent('Mathematics');
    expect(
      screen.getByTestId('timetable-subject-card-subj_phys'),
    ).toHaveTextContent('Physics');
    expect(within(subjectCardsSection).queryByText('Archived Subject')).not.toBeInTheDocument();

    // 6. Friendly empty state with no technical instructions
    expect(screen.getByTestId('daily-empty-state')).toBeInTheDocument();
    expect(screen.getByText('Your day is free!')).toBeInTheDocument();
    expect(
      screen.getByText('Add your first study session and build your timetable.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Drag session to move/i),
    ).not.toBeInTheDocument();

    // Switch between Week, Day, and Month views
    await user.click(screen.getByTestId('timetable-view-day'));
    expect(await screen.findByTestId('daily-calendar-view')).toBeInTheDocument();

    await user.click(screen.getByTestId('timetable-view-month'));
    expect(await screen.findByTestId('monthly-calendar-view')).toBeInTheDocument();

    await user.click(screen.getByTestId('timetable-view-week'));
    expect(await screen.findByTestId('weekly-calendar-view')).toBeInTheDocument();
  });

  it('gives "Add Study Session" an opaque, softly-tinted surface in both Light and Dark mode and creates sessions effortlessly', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable');

    await user.click(await screen.findByTestId('timetable-add-session-button'));
    expect(await screen.findByTestId('timetable-session-dialog')).toBeInTheDocument();
    const dialogSurface = screen.getByTestId('timetable-session-dialog-surface');
    expect(dialogSurface.className).toContain('bg-surface');
    expect(dialogSurface.className).toContain('bg-white/98');
    expect(dialogSurface.className).toContain('dark:bg-[#111A2D]');
    expect(
      screen.getByText('Choose what you want to study and when.'),
    ).toBeInTheDocument();

    // More Options is collapsed by default
    const moreOptionsToggle = screen.getByTestId('session-more-options-toggle');
    expect(moreOptionsToggle).toHaveAttribute('aria-expanded', 'false');

    // Select 1.5h (90m) duration preset chip -> automatically updates endTime to 10:30
    await user.click(screen.getByTestId('duration-preset-90'));
    expect(screen.getByTestId('session-duration-preview')).toHaveTextContent(
      '90m (09:00 – 10:30)',
    );

    // Save without typing any title -> auto-generates "Mathematics Study Session"
    await user.click(screen.getByTestId('session-save-button'));

    await waitFor(() => {
      expect(
        screen.queryByTestId('timetable-session-dialog'),
      ).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Mathematics Study Session')).toBeInTheDocument();
    expect(
      screen.getByTestId('timetable-summary-planned-minutes'),
    ).toHaveTextContent('1h 30m');

    // Weekly strip shows session indicator on today's tile
    const todayKey = getTodayDateKey();
    expect(
      screen.getByTestId(`weekly-day-indicator-${todayKey}`),
    ).toBeInTheDocument();
  });

  it('supports adding, validating, editing, and non-destructively deleting custom subjects via "+ Add Subject"', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable');

    // 1. Open "+ Add Subject" modal
    await user.click(await screen.findByTestId('timetable-add-subject-button'));
    expect(await screen.findByTestId('timetable-subject-dialog')).toBeInTheDocument();

    // 2. Empty subject name validation
    await user.click(screen.getByTestId('custom-subject-save-button'));
    expect(await screen.findByTestId('custom-subject-error')).toHaveTextContent(
      'Please enter a subject name.',
    );

    // 3. Duplicate subject name validation (case-insensitive)
    await user.type(screen.getByTestId('custom-subject-name-input'), 'mathematics');
    await user.click(screen.getByTestId('custom-subject-save-button'));
    expect(await screen.findByTestId('custom-subject-error')).toHaveTextContent(
      'A subject with this name already exists in your list.',
    );

    // 4. Add a valid custom subject "Descriptive Writing"
    const nameInput = screen.getByTestId('custom-subject-name-input');
    await user.clear(nameInput);
    await user.type(nameInput, 'Descriptive Writing');
    await user.click(screen.getByTestId('custom-subject-save-button'));

    await waitFor(() => {
      expect(
        screen.queryByTestId('timetable-subject-dialog'),
      ).not.toBeInTheDocument();
    });

    // Appears immediately in Your Subjects
    await waitFor(() => {
      expect(screen.getByTestId('timetable-subject-cards')).toHaveTextContent(
        'Descriptive Writing',
      );
    });

    // Appears immediately in Add Study Session subject selector
    await user.click(screen.getByTestId('timetable-add-session-button'));
    const subjectSelect = await screen.findByTestId('session-subject-select');
    expect(subjectSelect).toHaveTextContent('Descriptive Writing');

    // Schedule a study session for the new custom subject so we can test deletion impact
    const customSubjOption = Array.from(subjectSelect.querySelectorAll('option')).find(
      (opt) => opt.textContent === 'Descriptive Writing',
    )!;
    const customSubjectId = customSubjOption.value;
    await user.selectOptions(subjectSelect, customSubjectId);
    await user.click(screen.getByTestId('session-save-button'));

    expect(
      await screen.findByText('Descriptive Writing Study Session'),
    ).toBeInTheDocument();

    // Also record a focus study session for this custom subject
    const savedSession = await focusSessionRepository.saveFocusSession({
      subjectId: customSubjectId,
      subjectName: 'Descriptive Writing',
      timerMode: 'pomodoro',
      startedAt: '2026-11-09T09:00:00.000Z',
      endedAt: '2026-11-09T09:25:00.000Z',
      localDate: getTodayDateKey(),
      plannedMinutes: 25,
      activeMs: 25 * 60_000,
      pausedMs: 0,
      pauseCount: 0,
      status: 'completed',
      recordingMethod: 'timer',
    });

    // 5. Edit the custom subject name -> "Essay & Letter Writing"
    await user.click(
      screen.getByTestId(`timetable-subject-edit-${customSubjectId}`),
    );
    const editInput = await screen.findByTestId('custom-subject-name-input');
    await user.clear(editInput);
    await user.type(editInput, 'Essay & Letter Writing');
    await user.click(screen.getByTestId('custom-subject-save-button'));

    await waitFor(() => {
      expect(screen.getByTestId('timetable-subject-cards')).toHaveTextContent(
        'Essay & Letter Writing',
      );
    });

    // 6. Delete the custom subject -> shows impact notice and preserves recorded study sessions
    await user.click(
      screen.getByTestId(`timetable-subject-delete-${customSubjectId}`),
    );
    expect(
      await screen.findByTestId('timetable-subject-delete-dialog'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('subject-delete-impact-message')).toHaveTextContent(
      '1 scheduled timetable session(s) and 1 recorded study session(s)',
    );

    await user.click(screen.getByTestId('confirm-delete-subject-button'));

    await waitFor(() => {
      expect(
        screen.queryByTestId(`timetable-subject-card-${customSubjectId}`),
      ).not.toBeInTheDocument();
    });

    // Verify historical timetable blocks and recorded study sessions were NOT destroyed
    const remainingBlocks = await timetableRepository.getMasterBlocks();
    expect(remainingBlocks.some((b) => b.subjectId === customSubjectId)).toBe(true);
    const recordedSessions = await focusSessionRepository.getRecordedSessions();
    expect(recordedSessions.some((s) => s.id === savedSession.id)).toBe(true);
  }, 25000);

  it('standardizes the default subject catalogue to the 7 canonical core subjects and consolidates legacy built-in duplicates', async () => {
    const coreSubjects = getDefaultCoreSubjects();
    expect(coreSubjects.map((s) => s.name)).toEqual([
      'Quantitative Aptitude',
      'Verbal Reasoning',
      'Speed Maths',
      'General Awareness',
      'Computer Knowledge',
      'Professional Knowledge',
      'English',
    ]);

    // Seed legacy built-in duplicates ("Logical Reasoning", "General Intelligence", "English Comprehension", "Computer")
    window.localStorage.clear();
    const baseProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
    await onboardingRepository.saveProfile({
      ...baseProfile,
      fullName: 'Aarav Sharma',
      displayName: 'Aarav',
      onboardingCompleted: true,
      subjects: [
        {
          id: 'legacy_reasoning',
          subjectKey: 'sub_reasoning',
          name: 'Logical Reasoning',
          category: 'competitive',
          iconKey: 'brain',
          colorKey: 'violet',
          priority: 'high',
          difficulty: 'medium',
          dailyTargetMinutes: 60,
          examIds: ['ssc_cgl'],
          isCustom: false,
          isActive: true,
        },
        {
          id: 'legacy_ga',
          subjectKey: 'sub_general_intelligence',
          name: 'General Intelligence',
          category: 'competitive',
          iconKey: 'globe',
          colorKey: 'mint',
          priority: 'high',
          difficulty: 'medium',
          dailyTargetMinutes: 45,
          examIds: ['ssc_cgl'],
          isCustom: false,
          isActive: true,
        },
        {
          id: 'legacy_english',
          subjectKey: 'sub_ssc_english_comp',
          name: 'English Comprehension',
          category: 'competitive',
          iconKey: 'book-open',
          colorKey: 'rose',
          priority: 'high',
          difficulty: 'medium',
          dailyTargetMinutes: 45,
          examIds: ['ssc_cgl'],
          isCustom: false,
          isActive: true,
        },
        {
          id: 'legacy_computer',
          subjectKey: 'sub_computer',
          name: 'Computer',
          category: 'competitive',
          iconKey: 'laptop',
          colorKey: 'sky',
          priority: 'medium',
          difficulty: 'easy',
          dailyTargetMinutes: 30,
          examIds: ['ssc_cgl'],
          isCustom: false,
          isActive: true,
        },
      ],
    });

    // Create a timetable block linked to legacy_reasoning
    await timetableRepository.createSession({
      id: 'blk_legacy_1',
      subjectId: 'legacy_reasoning',
      subjectName: 'Logical Reasoning',
      title: 'Syllogism Practice',
      date: getTodayDateKey(),
      startTime: '08:00',
      endTime: '09:00',
      colorKey: 'violet',
    });

    await subjectRepository.migrateLegacySubjects(DEMO_USER_ID, {
      ensureAllCoreSubjects: true,
    });
    const activeSubjects = await subjectRepository.getSubjects(DEMO_USER_ID);
    const names = activeSubjects.map((s) => s.name);

    expect(names).toContain('Verbal Reasoning');
    expect(names).toContain('General Awareness');
    expect(names).toContain('English');
    expect(names).toContain('Computer Knowledge');
    expect(names).not.toContain('Logical Reasoning');
    expect(names).not.toContain('General Intelligence');
    expect(names).not.toContain('English Comprehension');
    expect(names).not.toContain('Computer');

    // Verify timetable block was preserved and updated to canonical subject name
    const updatedBlocks = await timetableRepository.getMasterBlocks();
    expect(updatedBlocks[0]?.subjectName).toBe('Verbal Reasoning');
  });

  it('creates a custom-titled study session and displays it on the timetable and summary bar', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable');

    await user.click(await screen.findByTestId('timetable-add-session-button'));
    expect(await screen.findByTestId('timetable-session-dialog')).toBeInTheDocument();

    // Expand More Options and enter a custom title
    await user.click(screen.getByTestId('session-more-options-toggle'));
    expect(screen.getByTestId('session-more-options-toggle')).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    await user.type(
      screen.getByTestId('session-title-input'),
      'Integration by Parts',
    );
    await user.selectOptions(
      screen.getByTestId('session-subject-select'),
      'subj_math',
    );
    await user.selectOptions(
      screen.getByTestId('session-topic-select'),
      'top_calc',
    );

    await user.click(screen.getByTestId('session-save-button'));

    await waitFor(() => {
      expect(
        screen.queryByTestId('timetable-session-dialog'),
      ).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Integration by Parts')).toBeInTheDocument();
    expect(
      screen.getByTestId('timetable-summary-planned-minutes'),
    ).not.toHaveTextContent('0m');
  }, 25000);

  it('updates selectedDate when clicking a day tile in the 7-day weekly strip', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable');

    const todayKey = getTodayDateKey();
    const tomorrowKey = addDaysToDateKey(todayKey, 1);
    const weekDays = getWeekDaysMondayFirst(todayKey);
    const targetDayKey = weekDays.find((d) => d !== todayKey) ?? tomorrowKey;

    await user.click(await screen.findByTestId(`weekly-day-tile-${targetDayKey}`));
    expect(useTimetableStore.getState().selectedDate).toBe(targetDayKey);
    expect(screen.getByTestId(`weekly-day-tile-${targetDayKey}`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('detects overlapping study sessions and displays a real-time conflict warning', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable');

    // Create first session 09:00 - 10:30 (using 1.5h chip + More Options for custom title)
    await user.click(await screen.findByTestId('timetable-add-session-button'));
    await user.click(screen.getByTestId('duration-preset-90'));
    await user.click(screen.getByTestId('session-more-options-toggle'));
    await user.type(
      screen.getByTestId('session-title-input'),
      'Morning Electrostatics',
    );
    fireEvent.change(screen.getByTestId('session-start-input'), {
      target: { value: '09:00' },
    });
    fireEvent.change(screen.getByTestId('session-end-input'), {
      target: { value: '10:30' },
    });
    await user.click(screen.getByTestId('session-save-button'));

    expect(
      await screen.findByText('Morning Electrostatics'),
    ).toBeInTheDocument();

    // Open dialog again and set overlapping time 09:30 - 11:00
    await user.click(screen.getByTestId('timetable-add-session-button'));
    fireEvent.change(screen.getByTestId('session-start-input'), {
      target: { value: '09:30' },
    });
    await user.click(screen.getByTestId('duration-preset-90'));

    const warningBanner = await screen.findByTestId('session-conflict-warning');
    expect(warningBanner).toBeInTheDocument();
    expect(warningBanner).toHaveTextContent('Morning Electrostatics');
  });

  it('shows only simplified essential controls in the Session Details modal and supports Start Studying, Mark Completed, Edit, Reschedule, and Delete', async () => {
    const user = userEvent.setup();
    renderRoute('/app/timetable/day');

    // Use the add action belonging to the daily timeline.
    await user.click(await screen.findByTestId('timetable-day-add-session-button'));
    await user.click(screen.getByTestId('session-more-options-toggle'));
    await user.type(
      screen.getByTestId('session-title-input'),
      'Daily Formula Revision',
    );
    await user.selectOptions(
      screen.getByTestId('session-recurrence-select'),
      'daily',
    );
    await user.click(screen.getByTestId('session-save-button'));

    const sessionBlock = await screen.findByText('Daily Formula Revision');
    expect(sessionBlock).toBeInTheDocument();

    // Click session in Today's Study Timeline to open simplified detail dialog
    await user.click(sessionBlock);
    const detailDialog = await screen.findByTestId(
      'timetable-session-detail-dialog',
    );
    expect(detailDialog).toBeInTheDocument();

    // Verify essential details & actions are present
    expect(screen.getByTestId('detail-session-info-card')).toHaveTextContent(
      'Mathematics',
    );
    expect(screen.getByTestId('detail-start-focus-button')).toHaveTextContent(
      'Start Studying',
    );
    expect(screen.getByTestId('detail-mark-completed-button')).toHaveTextContent(
      'Mark Completed',
    );
    expect(screen.getByTestId('detail-edit-button')).toHaveTextContent(
      'Edit',
    );
    expect(screen.getByTestId('detail-reschedule-button')).toHaveTextContent(
      'Reschedule',
    );
    expect(screen.getByTestId('detail-delete-button')).toHaveTextContent(
      'Delete',
    );

    // Verify overwhelming legacy controls are removed from the student modal
    expect(
      screen.queryByTestId('detail-toggle-lock-button'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('detail-duplicate-button'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('detail-mark-skipped-button'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('detail-nudge-earlier'),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('detail-nudge-later')).not.toBeInTheDocument();
    expect(screen.queryByTestId('detail-shorten-15')).not.toBeInTheDocument();
    expect(screen.queryByTestId('detail-extend-15')).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('detail-move-prev-day'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('detail-move-next-day'),
    ).not.toBeInTheDocument();

    // Test Reschedule flow
    await user.click(screen.getByTestId('detail-reschedule-button'));
    expect(await screen.findByTestId('detail-reschedule-form')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('detail-reschedule-start-input'), {
      target: { value: '14:00' },
    });
    await user.click(screen.getByTestId('detail-reschedule-save-button'));

    await waitFor(() => {
      expect(
        screen.queryByTestId('timetable-session-detail-dialog'),
      ).not.toBeInTheDocument();
    }, { timeout: 10000 });
    // Verify the session was actually moved, rather than simply dismissing
    // the dialog before the timetable mutation completed.
    await waitFor(async () => {
      const blocks = await timetableRepository.getMasterBlocks();
      const todayKey = getTodayDateKey();
      const occurrences = expandBlocksForDateRange(blocks, todayKey, todayKey);
      expect(occurrences.some((item) => item.startTime === '14:00')).toBe(true);
    }, { timeout: 10000 });

    // Re-open session detail and mark completed
    await user.click(await screen.findByText('Daily Formula Revision'));
    await user.click(await screen.findByTestId('detail-mark-completed-button'));
    await waitFor(() => {
      expect(
        screen.queryByTestId('timetable-session-detail-dialog'),
      ).not.toBeInTheDocument();
    });

    expect(
      screen.getByTestId('timetable-summary-completed-count'),
    ).toHaveTextContent('1 / 1');

    // Re-open session detail and edit title for "this occurrence only"
    await user.click(await screen.findByText('Daily Formula Revision'));
    await user.click(await screen.findByTestId('detail-edit-button'));

    const titleInput = await screen.findByTestId('session-title-input');
    await user.clear(titleInput);
    await user.type(titleInput, 'Today Special Formula Drill');
    await user.click(screen.getByTestId('session-save-button'));

    // Recurring Scope dialog should appear
    expect(
      await screen.findByTestId('recurring-scope-dialog'),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('scope-dialog-option-single'));
    await user.click(screen.getByTestId('scope-dialog-confirm'));

    expect(
      await screen.findByText('Today Special Formula Drill'),
    ).toBeInTheDocument();

    // Re-open and test Delete Session confirmation
    await user.click(await screen.findByText('Today Special Formula Drill'));
    await user.click(await screen.findByTestId('detail-delete-button'));
    expect(
      await screen.findByTestId('detail-delete-confirm-banner'),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('detail-confirm-delete-button'));

    await waitFor(() => {
      expect(
        screen.queryByText('Today Special Formula Drill'),
      ).not.toBeInTheDocument();
    });
  }, 25000);

  it('renders cleanly in Light and Dark themes and supports English, Hindi, and Hinglish', async () => {
    renderRoute('/app/timetable');
    expect(await screen.findByTestId('timetable-heading-badge')).toHaveTextContent('Progress');

    // Switch to Dark theme and Hindi
    await usePreferenceStore.getState().setTheme('dark');
    await usePreferenceStore.getState().setInterfaceLanguage('hi');

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('hi');
      expect(screen.getByTestId('timetable-heading-badge')).toHaveTextContent('प्रगति');
    });
    expect(screen.getByText('आपका दिन खाली है!')).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Switch to Hinglish and Light theme
    await usePreferenceStore.getState().setTheme('light');
    await usePreferenceStore.getState().setInterfaceLanguage('hinglish');

    await waitFor(() => {
      expect(screen.getByTestId('timetable-heading-badge')).not.toHaveTextContent('Mera Study Plan');
      expect(screen.getByTestId('timetable-heading-badge').textContent?.trim()).toBeTruthy();
    });
    expect(screen.getByText('Aapka din free hai!')).toBeInTheDocument();
    expect(document.documentElement.classList.contains('light')).toBe(true);
  }, 25000);
});
