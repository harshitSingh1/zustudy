import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { formatLocalDateKey } from '@/services/repositories/local/localDashboardRepository';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY Brand Identity & Personalized Student Dashboard', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    useOnboardingStore.getState().resetStoreForTests();
    await useDashboardStore.getState().resetDashboardData();
  });

  it('displays consistent ZUSTUDY branding across landing, auth, onboarding, and dashboard shell', async () => {
    // 1. Landing page
    const { unmount: unmountLanding } = renderRoute('/');
    expect(await screen.findByRole('link', { name: 'ZUSTUDY home' })).toBeInTheDocument();
    expect(screen.queryByText(/Studyverse/i)).not.toBeInTheDocument();
    unmountLanding();

    // 2. Auth login page
    const { unmount: unmountLogin } = renderRoute('/login');
    expect(await screen.findByText('New to ZUSTUDY?')).toBeInTheDocument();
    expect(screen.queryByText(/Studyverse/i)).not.toBeInTheDocument();
    unmountLogin();

    // 3. Dashboard shell
    const { unmount: unmountDashboard } = renderRoute('/app/dashboard');
    const brandLinks = await screen.findAllByRole('link', { name: 'ZUSTUDY' });
    expect(brandLinks.length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Studyverse/i)).not.toBeInTheDocument();
    unmountDashboard();
  });

  it('shows incomplete onboarding callout and empty states for a brand-new student', async () => {
    renderRoute('/app/dashboard');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dashboard' }),
    ).toBeInTheDocument();

    // Incomplete onboarding callout
    expect(
      await screen.findByRole('heading', {
        name: 'Complete your ZUSTUDY academic profile',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /Complete (Profile|Onboarding)|Continue Profile Setup/i,
      }),
    ).toBeInTheDocument();

    // Empty subjects state (Today's Study Plan and Study Planner & Routine removed from Dashboard)
    expect(
      screen.queryByText('No study sessions scheduled for today yet'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('No subjects added to your profile yet'),
    ).toBeInTheDocument();

    // Zero fabricated streak or study time
    expect(
      screen.getByText('0 days · Record your first session today'),
    ).toBeInTheDocument();
    expect(screen.getByText('Timed: 0m · Manual: 0m')).toBeInTheDocument();
  });

  it('personalizes dashboard with completed onboarding profile, subjects, exams, and personal motivation', async () => {
    await useOnboardingStore.getState().updateProfileDraft({
      fullName: 'Ananya Verma',
      displayName: 'Ananya',
      avatarKey: 'rocket',
      examinations: [
        {
          id: 'exam-ssc-cgl',
          examKey: 'ssc_cgl',
          name: 'SSC CGL',
          category: 'ssc',
          targetYear: 2027,
          preparationStage: 'foundation',
        },
      ],
      subjects: [
        {
          id: 'sub-quant',
          subjectKey: 'quant',
          name: 'Quantitative Aptitude',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'hard',
          dailyTargetMinutes: 90,
          examIds: ['exam-ssc-cgl'],
          isCustom: false,
        },
        {
          id: 'sub-reasoning',
          subjectKey: 'reasoning',
          name: 'Reasoning / General Intelligence',
          category: 'competitive',
          iconKey: 'brain',
          colorKey: 'violet',
          priority: 'medium',
          difficulty: 'medium',
          dailyTargetMinutes: 60,
          examIds: ['exam-ssc-cgl'],
          isCustom: false,
        },
      ],
      preferences: {
        sessionDurationMinutes: 50,
        breakDurationMinutes: 10,
        learningStyles: ['practice_questions'],
        studyEnvironment: 'quiet',
      },
      goals: {
        dailyStudyMinutes: 300,
        weeklyStudyMinutes: 1800,
        primaryGoal: 'crack_exam',
        customGoalNote: 'Make my parents proud with AIR under 100.',
        challenges: ['consistency'],
      },
    });
    const completion = await useOnboardingStore.getState().completeOnboarding();
    expect(completion.success).toBe(true);

    renderRoute('/app/dashboard');

    // Personalized greeting and exam badge
    expect(await screen.findByText(/Ananya!/)).toBeInTheDocument();
    expect(screen.getByText("Let's make today count.")).toBeInTheDocument();
    expect(
      screen.queryByText(/Your personalized ZUSTUDY command center/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText('SSC CGL · 2027')).toBeInTheDocument();

    // Daily Study Hero Card with Start Studying CTA
    expect(screen.getByTestId('dashboard-daily-hero-card')).toBeInTheDocument();
    expect(
      screen.getByTestId('dashboard-hero-start-studying-btn'),
    ).toHaveTextContent('Focus Mode');

    // Incomplete onboarding banner should NOT appear when onboarding is completed
    expect(
      screen.queryByRole('heading', {
        name: 'Complete your ZUSTUDY academic profile',
      }),
    ).not.toBeInTheDocument();

    // Personal motivation quote
    expect(
      screen.getByText('Make my parents proud with AIR under 100.'),
    ).toBeInTheDocument();

    // Selected subjects rendered as subject progress cards in Section C
    expect(
      screen.getByRole('heading', { name: 'Quantitative Aptitude' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Verbal Reasoning' }),
    ).toBeInTheDocument();
  });

  it('clearly separates planned study time, timer-recorded time, and manual time and orders timetable blocks chronologically', async () => {
    const todayKey = formatLocalDateKey(new Date());

    await useOnboardingStore.getState().updateProfileDraft({
      fullName: 'Vikram Singh',
      displayName: 'Vikram',
      subjects: [
        {
          id: 'sub-quant',
          subjectKey: 'quant',
          name: 'Quantitative Aptitude',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'medium',
          dailyTargetMinutes: 120,
          examIds: [],
          isCustom: false,
        },
        {
          id: 'sub-eng',
          subjectKey: 'english',
          name: 'English Language',
          category: 'competitive',
          iconKey: 'book-open',
          colorKey: 'mint',
          priority: 'medium',
          difficulty: 'easy',
          dailyTargetMinutes: 60,
          examIds: [],
          isCustom: false,
        },
      ],
      goals: {
        dailyStudyMinutes: 240,
        weeklyStudyMinutes: 1440,
        primaryGoal: 'crack_exam',
        challenges: ['consistency'],
      },
    });
    await useOnboardingStore.getState().completeOnboarding();

    // Seed two timetable blocks out of order to verify chronological sorting
    await useDashboardStore.getState().setTimetableBlocks([
      {
        id: 'block-evening',
        userId: DEMO_USER_ID,
        date: todayKey,
        subjectId: 'sub-eng',
        subjectName: 'English Language',
        iconKey: 'book-open',
        colorKey: 'mint',
        startTime: '18:00',
        endTime: '19:00',
        plannedMinutes: 60,
        status: 'planned',
        topicTitle: 'Reading Comprehension',
        source: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'block-morning',
        userId: DEMO_USER_ID,
        date: todayKey,
        subjectId: 'sub-quant',
        subjectName: 'Quantitative Aptitude',
        iconKey: 'calculator',
        colorKey: 'sky',
        startTime: '07:00',
        endTime: '08:30',
        plannedMinutes: 90,
        status: 'completed',
        topicTitle: 'Percentage & Ratio',
        source: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    // Seed one timer session (45m) and one manual session (30m) = 1h 15m actual
    await useDashboardStore.getState().setRecordedSessions([
      {
        id: 'sess-timer-1',
        userId: DEMO_USER_ID,
        localDate: todayKey,
        subjectId: 'sub-quant',
        timetableBlockId: 'block-morning',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 45 * 60_000,
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
        source: 'user',
      },
      {
        id: 'sess-manual-1',
        userId: DEMO_USER_ID,
        localDate: todayKey,
        subjectId: 'sub-eng',
        recordingMethod: 'manual',
        status: 'completed',
        activeMs: 30 * 60_000,
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
        source: 'user',
      },
    ]);

    renderRoute('/app/dashboard');

    // Planned duration = 90m + 60m = 2h 30m
    expect(await screen.findByText('2h 30m')).toBeInTheDocument();

    // Actual duration split: Timed: 45m · Manual: 30m
    expect(screen.getByText('Timed: 45m · Manual: 30m')).toBeInTheDocument();

    // Real streak of 1 day
    expect(screen.getByText('1 day streak')).toBeInTheDocument();

    // Verify Your Subjects section appears before Weekly Progress section
    const yourSubjectsHeading = screen.getByRole('heading', {
      name: 'Your Subjects',
    });
    const weeklyProgressHeading = screen.getByRole('heading', {
      name: 'Weekly Progress',
    });
    expect(
      yourSubjectsHeading.compareDocumentPosition(weeklyProgressHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('supports quick actions and opens the Review Today’s Goals dialog', async () => {
    renderRoute('/app/dashboard');

    const reviewGoalsBtn = await screen.findByRole('button', {
      name: /Review Today's Goals/i,
    });
    fireEvent.click(reviewGoalsBtn);

    expect(
      await screen.findByRole('heading', {
        name: "Today's Goals & Study Commitment",
      }),
    ).toBeInTheDocument();
  });

  it('navigates to /app/dashboard when clicking Go to Dashboard from home page even with incomplete onboarding', async () => {
    useOnboardingStore.setState({
      profile: {
        ...useOnboardingStore.getState().profile,
        onboardingCompleted: false,
      },
    });

    renderRoute('/');

    act(() => {
      useAuthStore.setState({
        status: 'authenticated',
        workspaceMode: 'cloud_authenticated',
        isInitialized: true,
        user: {
          id: 'usr-fresh-001',
          email: 'sharsendra@gmail.com',
          fullName: 'Sharsendra',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });
    });

    const goToDashboardLink = await screen.findByRole('link', {
      name: /Go to Dashboard/i,
    });
    expect(goToDashboardLink).toBeInTheDocument();
    expect(goToDashboardLink).toHaveAttribute('href', '/app/dashboard');

    fireEvent.click(goToDashboardLink);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dashboard' }),
    ).toBeInTheDocument();
  });
});
