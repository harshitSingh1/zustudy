import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  dashboardRepository,
  onboardingRepository,
  preferenceRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';
import {
  assignOverlapColumns,
  detectSessionConflicts,
} from '@/services/timetable/conflictDetector';
import {
  applyScopedSessionDelete,
  applyScopedSessionUpdate,
  expandBlocksForDateRange,
  snapMinutesToIncrement,
} from '@/services/timetable/recurrenceEngine';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type { StudentOnboardingProfile } from '@/types/domain';
import { renderRoute } from './renderRoute';

describe('Prompt 10: Complete Timetable & Interactive Calendar Management', () => {
  beforeEach(async () => {
    window.localStorage.clear();

    const baseProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
    const completedProfile: StudentOnboardingProfile = {
      ...baseProfile,
      fullName: 'Aarav Sharma',
      displayName: 'Aarav',
      onboardingCompleted: true,
      onboardingCompletedAt: '2026-04-01T08:00:00.000Z',
      availability: {
        ...baseProfile.availability,
        wakeUpTime: '06:00',
        sleepTime: '22:30',
        preferredPeriods: ['morning', 'evening'],
        dailyAvailableMinutes: 240,
        availableDays: [1, 2, 3, 4, 5, 6], // Mon..Sat (Sunday = 7 is rest day)
        fixedCommitments: [
          {
            id: 'comm-college',
            title: 'College Lectures',
            category: 'college_hours' as const,
            startTime: '10:00',
            endTime: '13:00',
            days: [1, 2, 3, 4, 5],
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
          id: 'subj-quant',
          subjectKey: 'quantitative_aptitude',
          name: 'Quantitative Aptitude',
          category: 'competitive' as const,
          iconKey: 'calculator',
          colorKey: 'sky' as const,
          priority: 'high' as const,
          difficulty: 'hard' as const,
          dailyTargetMinutes: 120,
          isActive: true,
          examIds: ['ssc_cgl'],
          isCustom: false,
        },
        {
          id: 'subj-reasoning',
          subjectKey: 'reasoning_ability',
          name: 'Reasoning Ability',
          category: 'competitive' as const,
          iconKey: 'brain',
          colorKey: 'violet' as const,
          priority: 'medium' as const,
          difficulty: 'medium' as const,
          dailyTargetMinutes: 90,
          isActive: true,
          examIds: ['ssc_cgl'],
          isCustom: false,
        },
      ],
    };

    await onboardingRepository.saveProfile(completedProfile);
    await subjectRepository.syncFromOnboardingSubjects(
      DEMO_USER_ID,
      completedProfile.subjects,
      100,
    );

    useOnboardingStore.getState().resetStoreForTests();
    await useOnboardingStore.getState().load();

    useSubjectStore.getState().resetStoreForTests();
    await useSubjectStore.getState().loadSubjects();

    useTimetableStore.getState().resetStoreForTests(new Date(2026, 3, 15, 12, 0, 0)); // Wed 2026-04-15
    await useDashboardStore.getState().resetDashboardData();
  });

  describe('1. Recurrence Engine & Edge Cases (Unit)', () => {
    it('expands daily, weekday, custom weekday, and monthly recurrences accurately without duplicating on reload', async () => {
      // 1. Daily recurrence with maxOccurrences = 4 starting 2026-04-13 (Mon)
      await timetableRepository.createSession({
        id: 'series-daily',
        title: 'Daily Formula Drill',
        date: '2026-04-13',
        subjectId: 'subj-quant',
        startTime: '07:00',
        endTime: '08:00',
        recurrence: {
          frequency: 'daily',
          interval: 1,
          endType: 'after_occurrences',
          maxOccurrences: 4,
        },
      });

      // 2. Weekday recurrence (Mon-Fri) across a full week (Mon Apr 13 - Sun Apr 19)
      await timetableRepository.createSession({
        id: 'series-weekdays',
        title: 'Weekday Reasoning',
        date: '2026-04-13',
        subjectId: 'subj-reasoning',
        startTime: '18:00',
        endTime: '19:00',
        recurrence: {
          frequency: 'weekdays',
          interval: 1,
          endType: 'until_date',
          untilDate: '2026-04-19',
        },
      });

      // 3. Selected weekdays (Tue=2, Thu=4, Sat=6)
      await timetableRepository.createSession({
        id: 'series-custom-days',
        title: 'Selected Days Mock',
        date: '2026-04-13',
        subjectId: 'subj-quant',
        startTime: '19:30',
        endTime: '20:30',
        recurrence: {
          frequency: 'custom_weekdays',
          interval: 1,
          daysOfWeek: [2, 4, 6],
          endType: 'until_date',
          untilDate: '2026-04-19',
        },
      });

      const firstRead = await timetableRepository.getOccurrencesForRange(
        '2026-04-13',
        '2026-04-19',
      );
      const secondRead = await timetableRepository.getOccurrencesForRange(
        '2026-04-13',
        '2026-04-19',
      );

      // Idempotent expansion (no duplicate occurrences after reload)
      expect(firstRead.map((o) => o.id)).toEqual(secondRead.map((o) => o.id));

      const dailyOccs = firstRead.filter((o) => o.masterBlockId === 'series-daily');
      expect(dailyOccs.map((o) => o.date)).toEqual([
        '2026-04-13',
        '2026-04-14',
        '2026-04-15',
        '2026-04-16',
      ]);

      const weekdayOccs = firstRead.filter(
        (o) => o.masterBlockId === 'series-weekdays',
      );
      expect(weekdayOccs.map((o) => o.date)).toEqual([
        '2026-04-13',
        '2026-04-14',
        '2026-04-15',
        '2026-04-16',
        '2026-04-17',
      ]);

      const customOccs = firstRead.filter(
        (o) => o.masterBlockId === 'series-custom-days',
      );
      expect(customOccs.map((o) => o.date)).toEqual([
        '2026-04-14',
        '2026-04-16',
        '2026-04-18',
      ]);
    });

    it('handles month-end (31st) and leap-year (Feb 29) monthly recurrence deterministically', async () => {
      // Anchor on Jan 31, 2026 (non-leap year)
      await timetableRepository.createSession({
        id: 'series-month-end',
        title: 'Monthly Full Syllabus Audit',
        date: '2026-01-31',
        subjectId: 'subj-quant',
        startTime: '17:00',
        endTime: '19:00',
        recurrence: {
          frequency: 'monthly',
          interval: 1,
          endType: 'after_occurrences',
          maxOccurrences: 4,
        },
      });

      const janToApr = await timetableRepository.getOccurrencesForRange(
        '2026-01-01',
        '2026-04-30',
      );
      expect(janToApr.map((o) => o.date)).toEqual([
        '2026-01-31',
        '2026-02-28',
        '2026-03-31',
        '2026-04-30',
      ]);

      // Leap year Feb 29, 2028 -> Mar 29, 2028 -> ... -> Feb 28, 2029
      await timetableRepository.createSession({
        id: 'series-leap-year',
        title: 'Leap Day Anchor Series',
        date: '2028-02-29',
        subjectId: 'subj-reasoning',
        startTime: '08:00',
        endTime: '09:00',
        recurrence: {
          frequency: 'monthly',
          interval: 12, // yearly via 12-month interval
          endType: 'after_occurrences',
          maxOccurrences: 2,
        },
      });

      const leapOccurrences = await timetableRepository.getOccurrencesForRange(
        '2028-02-01',
        '2029-03-01',
      );
      const leapSeries = leapOccurrences.filter(
        (o) => o.masterBlockId === 'series-leap-year',
      );
      expect(leapSeries.map((o) => o.date)).toEqual(['2028-02-29', '2029-02-28']);
    });

    it('supports single-occurrence override, future split, and single-occurrence deletion', async () => {
      const created = await timetableRepository.createSession({
        id: 'series-edit-scopes',
        title: 'Morning Quant',
        date: '2026-04-13',
        subjectId: 'subj-quant',
        startTime: '07:00',
        endTime: '08:00',
        recurrence: {
          frequency: 'daily',
          interval: 1,
          endType: 'after_occurrences',
          maxOccurrences: 5, // Apr 13, 14, 15, 16, 17
        },
      });

      let blocks = [created];
      let expanded = expandBlocksForDateRange(blocks, '2026-04-13', '2026-04-17');
      expect(expanded).toHaveLength(5);

      // 1. Modify only Apr 14 ('single' scope)
      const apr14Occ = expanded.find((o) => o.date === '2026-04-14')!;
      blocks = applyScopedSessionUpdate(
        blocks,
        apr14Occ,
        { title: 'Special Quant Override', startTime: '08:00', endTime: '09:30' },
        'single',
      );
      expanded = expandBlocksForDateRange(blocks, '2026-04-13', '2026-04-17');
      expect(expanded.find((o) => o.date === '2026-04-13')?.title).toBe('Morning Quant');
      expect(expanded.find((o) => o.date === '2026-04-14')?.title).toBe(
        'Special Quant Override',
      );
      expect(expanded.find((o) => o.date === '2026-04-14')?.plannedMinutes).toBe(90);
      expect(expanded.find((o) => o.date === '2026-04-15')?.title).toBe('Morning Quant');

      // 2. Delete only Apr 15 ('single' scope)
      const apr15Occ = expanded.find((o) => o.date === '2026-04-15')!;
      blocks = applyScopedSessionDelete(blocks, apr15Occ, 'single');
      expanded = expandBlocksForDateRange(blocks, '2026-04-13', '2026-04-17');
      expect(expanded.map((o) => o.date)).toEqual([
        '2026-04-13',
        '2026-04-14',
        '2026-04-16',
        '2026-04-17',
      ]);

      // 3. Edit Apr 16 and future ('future' scope)
      const apr16Occ = expanded.find((o) => o.date === '2026-04-16')!;
      blocks = applyScopedSessionUpdate(
        blocks,
        apr16Occ,
        { title: 'Future Shifted Quant', startTime: '18:00', endTime: '19:00' },
        'future',
      );
      expanded = expandBlocksForDateRange(blocks, '2026-04-13', '2026-04-17');
      expect(expanded.find((o) => o.date === '2026-04-13')?.title).toBe('Morning Quant');
      expect(expanded.find((o) => o.date === '2026-04-16')?.title).toBe(
        'Future Shifted Quant',
      );
      expect(expanded.find((o) => o.date === '2026-04-17')?.title).toBe(
        'Future Shifted Quant',
      );
    });
  });

  describe('2. Conflict Detection & Overlap Positioning (Unit)', () => {
    it('detects hard conflicts (session overlap & fixed commitments) and soft warnings (unavailable day, outside wake/sleep, exceeds daily target)', async () => {
      const profile = useOnboardingStore.getState().profile;

      const existingSession = await timetableRepository.createSession({
        id: 'existing-1',
        title: 'Morning Quant',
        date: '2026-04-15', // Wednesday (available day)
        subjectId: 'subj-quant',
        startTime: '07:00',
        endTime: '09:00', // 120m
      });

      const dayOccurrences = expandBlocksForDateRange(
        [existingSession],
        '2026-04-15',
        '2026-04-15',
      );

      // Candidate overlapping existing session (08:00 - 11:00) AND overlapping College Lectures (10:00 - 13:00)
      const hardConflicts = detectSessionConflicts(
        {
          date: '2026-04-15',
          startTime: '08:00',
          endTime: '11:00', // 180m -> 120 + 180 = 300m > 240m daily target
        },
        dayOccurrences,
        profile,
      );

      const kinds = hardConflicts.map((c) => c.kind);
      expect(kinds).toContain('session_overlap');
      expect(kinds).toContain('fixed_commitment');
      expect(kinds).toContain('exceeds_daily_target');

      // Candidate on Sunday 2026-04-19 (unavailable rest day) at 05:00 - 06:30 (outside wakeUpTime 06:00)
      const softWarnings = detectSessionConflicts(
        {
          date: '2026-04-19',
          startTime: '05:00',
          endTime: '06:30',
        },
        [],
        profile,
      );
      expect(softWarnings.map((c) => c.kind)).toContain('unavailable_day');
      expect(softWarnings.map((c) => c.kind)).toContain('outside_wake_sleep');
    });

    it('assigns side-by-side overlap columns and snaps 15-minute increments', () => {
      expect(snapMinutesToIncrement(22, 15)).toBe(15);
      expect(snapMinutesToIncrement(23, 15)).toBe(30);

      const blocks = expandBlocksForDateRange(
        [
          {
            id: 'b1',
            userId: DEMO_USER_ID,
            date: '2026-04-15',
            subjectId: 'subj-quant',
            subjectName: 'Quant',
            iconKey: 'calculator',
            colorKey: 'sky',
            startTime: '08:00',
            endTime: '09:30',
            plannedMinutes: 90,
            status: 'planned',
            source: 'user',
            createdAt: '2026-04-15T00:00:00Z',
            updatedAt: '2026-04-15T00:00:00Z',
          },
          {
            id: 'b2',
            userId: DEMO_USER_ID,
            date: '2026-04-15',
            subjectId: 'subj-reasoning',
            subjectName: 'Reasoning',
            iconKey: 'brain',
            colorKey: 'violet',
            startTime: '08:30',
            endTime: '10:00',
            plannedMinutes: 90,
            status: 'planned',
            source: 'user',
            createdAt: '2026-04-15T00:00:00Z',
            updatedAt: '2026-04-15T00:00:00Z',
          },
        ],
        '2026-04-15',
        '2026-04-15',
      );

      const positioned = assignOverlapColumns(blocks);
      expect(positioned).toHaveLength(2);
      expect(positioned[0].totalColumns).toBe(2);
      expect(positioned[1].totalColumns).toBe(2);
      expect(positioned[0].columnIndex).not.toBe(positioned[1].columnIndex);
    });
  });

  describe('3. Timetable UI Views, Session CRUD, Status & Cross-Module Sync', () => {
    it('renders Daily, Weekly, and Monthly views, navigates across month/year boundaries, and creates/edits/manages sessions', async () => {
      useTimetableStore.getState().setSelectedDate('2026-12-31');
      renderRoute('/app/timetable');

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Timetable' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('timetable-heading-badge')).toHaveTextContent(
        'My Timetable',
      );
      expect(screen.getByTestId('timetable-daily-view')).toBeInTheDocument();

      // Navigate Next Day across year boundary: 2026-12-31 -> 2027-01-01
      fireEvent.click(screen.getByTestId('timetable-next-button'));
      expect(useTimetableStore.getState().selectedDate).toBe('2027-01-01');

      // Navigate Previous Day back to 2026-12-31
      fireEvent.click(screen.getByTestId('timetable-prev-button'));
      expect(useTimetableStore.getState().selectedDate).toBe('2026-12-31');

      // Open Add Study Session dialog and verify validation
      fireEvent.click(screen.getByTestId('add-study-session-button'));
      const dialog = await screen.findByTestId('timetable-session-dialog');

      const titleInput = within(dialog).getByTestId('session-title-input');
      fireEvent.change(titleInput, { target: { value: '' } });
      fireEvent.click(within(dialog).getByTestId('session-save-button'));

      expect(
        await within(dialog).findByTestId('timetable-form-error'),
      ).toHaveTextContent('Please enter a session title.');

      // Fill valid session details
      fireEvent.change(titleInput, {
        target: { value: 'Algebra Deep Practice' },
      });
      fireEvent.change(within(dialog).getByTestId('session-start-input'), {
        target: { value: '07:00' },
      });
      fireEvent.change(within(dialog).getByTestId('session-end-input'), {
        target: { value: '08:30' },
      });
      expect(within(dialog).getByTestId('session-duration-preview')).toHaveTextContent(
        '1h 30m',
      );

      fireEvent.click(within(dialog).getByTestId('session-save-button'));

      await waitFor(() => {
        expect(
          screen.queryByTestId('timetable-session-dialog'),
        ).not.toBeInTheDocument();
      });

      // Verify summary bar and session block appear in Daily view
      expect(
        await screen.findByText('Algebra Deep Practice'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('timetable-summary-planned-minutes'),
      ).toHaveTextContent('1h 30m');

      // Switch to Week view and Month view
      fireEvent.click(screen.getByTestId('timetable-view-week'));
      expect(
        await screen.findByTestId('timetable-weekly-view'),
      ).toBeInTheDocument();
      expect(screen.getByText('Algebra Deep Practice')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('timetable-view-month'));
      expect(
        await screen.findByTestId('timetable-monthly-view'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('monthly-day-count-2026-12-31'),
      ).toHaveTextContent('1 session');

      // Click session in Month inspector to open Session Details dialog
      const inspectorCard = screen.getByTestId('monthly-selected-day-panel');
      const sessionBtn = within(inspectorCard).getByText('Algebra Deep Practice');
      fireEvent.click(sessionBtn);

      const detailDialog = await screen.findByTestId(
        'timetable-session-detail-dialog',
      );

      // Mark session as completed
      fireEvent.click(
        within(detailDialog).getByTestId('detail-mark-completed-button'),
      );

      await waitFor(() => {
        expect(
          screen.getByTestId('timetable-summary-completed-count'),
        ).toHaveTextContent('1');
      });
    });

    it('synchronizes timetable sessions with Dashboard and Subject Workspace, and supports Light/Dark mode + Hindi localization', async () => {
      const todayKey = useTimetableStore.getState().selectedDate;

      await timetableRepository.createSession({
        id: 'sync-session-1',
        title: 'Quant Ratio Practice',
        date: todayKey,
        subjectId: 'subj-quant',
        startTime: '07:00',
        endTime: '08:00', // 60m
      });

      // Verify Dashboard snapshot reflects the planned session
      const profile = useOnboardingStore.getState().profile;
      const snapshot = await dashboardRepository.getDashboardSnapshot(
        DEMO_USER_ID,
        profile,
        new Date(2026, 3, 15, 12, 0, 0),
      );
      expect(snapshot.overview.plannedStudyMinutes).toBe(60);
      expect(snapshot.todayTimetableBlocks).toHaveLength(1);

      // Verify Hindi localization and Dark Mode on /app/timetable
      await preferenceRepository.save({
        userId: DEMO_USER_ID,
        interfaceLanguage: 'hi',
        practiceLanguage: 'hi',
        theme: 'dark',
        reducedMotion: 'system',
        sidebarCollapsed: false,
        updatedAt: new Date().toISOString(),
      });
      await usePreferenceStore.getState().load();

      renderRoute('/app/timetable');
      expect(
        await screen.findByTestId('timetable-heading-badge'),
      ).toHaveTextContent('मेरा टाइमटेबल');
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
  });
});

