import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  focusSessionRepository,
  onboardingRepository,
  subjectRepository,
} from '@/services/repositories';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useProgressStore } from '@/store/useProgressStore';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY Unified Progress Page Redesign', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  it('renders the unified Progress header, 3 essential cards, 12-month activity calendar, day detail drawer, subject grid, achievements, and next step without Detailed Analytics clutter', async () => {
    const todayKey = useProgressStore.getState().referenceDateKey;

    await onboardingRepository.saveProfile({
      id: 'profile-test-1',
      userId: DEMO_USER_ID,
      source: 'user',
      fullName: 'Priya Sharma',
      displayName: 'Priya',
      avatarKey: 'owl',
      preferredLanguage: 'en',
      timezone: 'Asia/Kolkata',
      exploringExaminations: false,
      examinations: [],
      education: {
        type: 'aspirant',
        academicSubjects: [],
        coachingSchedule: [],
      },
      subjects: [],
      availability: {
        wakeUpTime: '06:00',
        sleepTime: '23:00',
        preferredPeriods: ['morning'],
        dailyAvailableMinutes: 240,
        availableDays: [1, 2, 3, 4, 5, 6, 7],
        fixedCommitments: [],
      },
      preferences: {
        sessionDurationMinutes: 45,
        breakDurationMinutes: 10,
        learningStyles: ['practice_questions'],
        studyEnvironment: 'quiet',
      },
      goals: {
        dailyStudyMinutes: 120,
        weeklyStudyMinutes: 840,
        primaryGoal: 'crack_exam',
        challenges: ['consistency'],
      },
      onboardingCompleted: true,
      onboardingCompletedAt: '2026-11-01T00:00:00.000Z',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    });

    await subjectRepository.saveSubject({
      id: 'subj-quant',
      name: 'Quantitative Aptitude',
      category: 'competitive',
      iconKey: 'Calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      isActive: true,
    });

    await subjectRepository.saveSubject({
      id: 'subj-reasoning',
      name: 'Logical Reasoning',
      category: 'competitive',
      iconKey: 'Brain',
      colorKey: 'violet',
      priority: 'medium',
      difficulty: 'medium',
      dailyTargetMinutes: 60,
      isActive: true,
    });

    await focusSessionRepository.saveFocusSession({
      subjectId: 'subj-quant',
      subjectName: 'Quantitative Aptitude',
      sessionTitle: 'Quadratic Equations',
      recordingMethod: 'timer',
      timerMode: 'stopwatch',
      status: 'completed',
      activeMs: 45 * 60_000,
      startedAt: `${todayKey}T10:00:00.000Z`,
      endedAt: `${todayKey}T10:45:00.000Z`,
      localDate: todayKey,
    });

    renderRoute('/app/progress');

    // 1. Header
    expect(await screen.findByTestId('progress-page-title')).toHaveTextContent(
      'Your Progress',
    );
    expect(
      screen.getByText('Every day you study is a step forward.'),
    ).toBeInTheDocument();

    // 2. 3 Essential Summary Cards (Study Time, Study Days, Current Streak)
    expect(screen.getByTestId('progress-essential-cards')).toBeInTheDocument();
    expect(screen.getByTestId('kpi-total-study-time-value')).toHaveTextContent(
      '45m',
    );
    expect(screen.getByTestId('kpi-study-days-value')).toHaveTextContent('1');
    expect(screen.getByTestId('consistency-current-streak')).toHaveTextContent(
      '1 day',
    );

    // 3. Main Feature: Daily Study Activity Calendar
    expect(
      screen.getByTestId('progress-activity-calendar-section'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('consistency-calendar-grid')).toBeInTheDocument();

    // Click on today's tile to open the selected-day detail drawer
    fireEvent.click(screen.getByTestId(`calendar-day-${todayKey}`));
    expect(
      await screen.findByTestId('progress-day-detail-drawer'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('day-drawer-total-time')).toHaveTextContent(
      '45m',
    );
    fireEvent.click(screen.getByTestId('close-day-detail-drawer'));
    await waitFor(() => {
      expect(
        screen.queryByTestId('progress-day-detail-drawer'),
      ).not.toBeInTheDocument();
    });

    // 4. Subject Grid
    expect(screen.getByTestId('progress-subjects-section')).toBeInTheDocument();
    const quantCard = screen.getByTestId('progress-subject-card-subj-quant');
    expect(quantCard).toBeInTheDocument();
    expect(quantCard).toHaveTextContent('Quantitative Aptitude');
    expect(quantCard).toHaveTextContent('45m this month');

    // Click on subject card to open detail drawer
    fireEvent.click(quantCard);
    expect(
      await screen.findByTestId('progress-subject-detail-drawer'),
    ).toBeInTheDocument();
    expect(screen.getByText('Subject Breakdown')).toBeInTheDocument();

    // Close drawer
    fireEvent.click(screen.getByTestId('close-subject-drawer'));
    await waitFor(() => {
      expect(
        screen.queryByTestId('progress-subject-detail-drawer'),
      ).not.toBeInTheDocument();
    });

    // 5. Achievements section
    expect(
      screen.getByTestId('progress-achievements-section'),
    ).toBeInTheDocument();

    // 6. Next Step recommendation
    expect(
      screen.getByTestId('progress-recommendation-section'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('progress-recommendation-cta'),
    ).toBeInTheDocument();

    // 7. Verify removed sections (Detailed Analytics & Weekly Activity) do not exist
    expect(
      screen.queryByTestId('progress-advanced-insights-section'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('progress-weekly-activity-section'),
    ).not.toBeInTheDocument();
  });
});
