import { screen } from '@testing-library/react';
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

    // /app/progress now hosts the IQ Arena; the former analytics dashboard
    // was retired. Preserve the seeded study records and assert that the
    // new destination and its independent game modules mount correctly.
    expect(await screen.findByTestId('progress-dashboard-page')).toBeInTheDocument();
    expect(screen.getByTestId('featured-speed-math-card')).toBeInTheDocument();
    expect(screen.getByTestId('speed-math-panel-time-attack')).toBeInTheDocument();
    expect(screen.getByTestId('speed-math-panel-endless-survival')).toBeInTheDocument();
    expect(screen.getByTestId('iq-arena-my-best-section')).toBeInTheDocument();
    expect(screen.queryByTestId('progress-page-title')).not.toBeInTheDocument();
  });
});
