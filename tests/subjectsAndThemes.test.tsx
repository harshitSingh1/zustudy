import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  BrandLogo,
  OFFICIAL_ZUSTUDY_LOGO_SRC,
} from '@/components/layout/BrandLogo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SubjectStoriesStrip } from '@/features/subjects/components/SubjectStoriesStrip';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  dashboardRepository,
  onboardingRepository,
  preferenceRepository,
  subjectRepository,
} from '@/services/repositories';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';

describe('Prompt 09 — Brand Assets, Light/Dark Theme, Subject Stories, Subject CRUD, Topics & Workspace', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = 'light';
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');

    useOnboardingStore.getState().resetStoreForTests();
    useSubjectStore.getState().resetStoreForTests();
    await useDashboardStore.getState().resetDashboardData();
    usePreferenceStore.setState({
      preference: {
        userId: DEMO_USER_ID,
        interfaceLanguage: 'en',
        practiceLanguage: 'en',
        theme: 'light',
        reducedMotion: 'system',
        sidebarCollapsed: false,
        updatedAt: new Date(0).toISOString(),
      },
      status: 'idle',
    });
  });

  describe('1. Brand & Theme Switching', () => {
    it('renders the uploaded official ZUSTUDY logo asset in BrandLogo', () => {
      render(
        <MemoryRouter>
          <BrandLogo variant="full" />
        </MemoryRouter>,
      );

      const logoImg = screen.getByTestId('zustudy-official-logo-img') as HTMLImageElement;
      expect(logoImg).toBeInTheDocument();
      expect(logoImg.getAttribute('src')).toBe(OFFICIAL_ZUSTUDY_LOGO_SRC);
      expect(screen.getByText('ZU')).toBeInTheDocument();
      expect(screen.getByText('STUDY')).toBeInTheDocument();
    });

    it('defaults to light mode for new users and persists theme toggling without resetting language', async () => {
      await usePreferenceStore.getState().load();
      expect(usePreferenceStore.getState().preference.theme).toBe('light');
      expect(document.documentElement.dataset.theme).toBe('light');

      // Set language to Hindi first
      await usePreferenceStore.getState().setInterfaceLanguage('hi');
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hi');

      render(<ThemeToggle />);
      const toggleBtn = screen.getByTestId('theme-toggle');
      expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(toggleBtn);

      await waitFor(() => {
        expect(usePreferenceStore.getState().preference.theme).toBe('dark');
      });
      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      // Language preference must remain untouched
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hi');

      const stored = await preferenceRepository.get(DEMO_USER_ID);
      expect(stored?.theme).toBe('dark');
      expect(stored?.interfaceLanguage).toBe('hi');
    });
  });

  describe('2. Subject Stories & Story Viewer', () => {
    it('renders subject stories with unstarted 0% state and opens story viewer with next/previous navigation', async () => {
      await subjectRepository.saveSubject({
        name: 'Physical Chemistry',
        category: 'competitive',
        iconKey: 'zap',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 90,
      });
      await subjectRepository.saveSubject({
        name: 'Organic Chemistry',
        category: 'competitive',
        iconKey: 'brain',
        colorKey: 'violet',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 60,
      });

      const metrics = await subjectRepository.getSubjectsWithMetrics(DEMO_USER_ID);
      expect(metrics).toHaveLength(2);
      expect(metrics[0].storyProgressPercentage).toBe(0);

      render(
        <MemoryRouter>
          <SubjectStoriesStrip subjectsWithMetrics={metrics} />
        </MemoryRouter>,
      );

      expect(screen.getByText('Physical Chemistry')).toBeInTheDocument();
      expect(screen.getByText('Organic Chemistry')).toBeInTheDocument();

      // Click first story to open story viewer
      fireEvent.click(screen.getByTestId(`subject-story-item-${metrics[0].subject.id}`));

      const viewer = await screen.findByTestId('subject-story-viewer');
      expect(viewer).toBeInTheDocument();
      expect(screen.getByText('90m')).toBeInTheDocument();

      // Navigate to next story
      const nextBtn = screen.getByLabelText('Next subject story');
      fireEvent.click(nextBtn);

      await waitFor(() => {
        expect(screen.getByText('60m')).toBeInTheDocument();
      });

      // Navigate back to previous story
      const prevBtn = screen.getByLabelText('Previous subject story');
      fireEvent.click(prevBtn);

      await waitFor(() => {
        expect(screen.getByText('90m')).toBeInTheDocument();
      });
    });
  });

  describe('3. Subject Management CRUD, Duplicate Prevention & Onboarding Sync', () => {
    it('syncs onboarding subjects, creates/edits/deletes subjects, and blocks case-insensitive duplicates', async () => {
      const profile = createDefaultOnboardingProfile(DEMO_USER_ID);
      profile.fullName = 'Riya Verma';
      profile.displayName = 'Riya';
      profile.subjects = [
        {
          id: 'subj-math',
          subjectKey: 'mathematics',
          name: 'Mathematics',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'hard',
          dailyTargetMinutes: 90,
          examIds: ['ssc_cgl'],
          isCustom: false,
        },
      ];
      await onboardingRepository.completeOnboarding(profile);

      await useSubjectStore.getState().loadSubjects();
      expect(useSubjectStore.getState().subjectsWithMetrics).toHaveLength(1);
      expect(useSubjectStore.getState().subjectsWithMetrics[0].subject.name).toBe(
        'Mathematics',
      );

      // Duplicate name check (case-insensitive)
      await expect(
        useSubjectStore.getState().saveSubject({
          name: '  mathematics ',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'medium',
          difficulty: 'medium',
          dailyTargetMinutes: 60,
        }),
      ).rejects.toThrow('DUPLICATE_SUBJECT_NAME');

      // Create second subject
      const created = await useSubjectStore.getState().saveSubject({
        name: 'General Intelligence',
        description: 'Reasoning and puzzles',
        category: 'competitive',
        iconKey: 'brain',
        colorKey: 'mint',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 45,
      });

      expect(useSubjectStore.getState().subjectsWithMetrics).toHaveLength(2);

      // Edit subject
      await useSubjectStore.getState().saveSubject({
        id: created.id,
        name: 'Logical Reasoning',
        description: 'Updated description',
        category: 'competitive',
        iconKey: 'brain',
        colorKey: 'mint',
        priority: 'high',
        difficulty: 'medium',
        dailyTargetMinutes: 60,
      });

      const updatedList = useSubjectStore.getState().subjectsWithMetrics;
      expect(updatedList.find((m) => m.subject.id === created.id)?.subject.name).toBe(
        'Logical Reasoning',
      );

      // Verify onboarding profile was synchronized
      const syncedProfile = await onboardingRepository.getProfile(DEMO_USER_ID);
      expect(syncedProfile?.subjects.map((s) => s.name)).toContain('Logical Reasoning');

      // Delete subject
      await useSubjectStore.getState().deleteSubject(created.id);
      expect(useSubjectStore.getState().subjectsWithMetrics).toHaveLength(1);
    });

    it('renders SubjectsPage and filters subjects by search and category', async () => {
      await subjectRepository.saveSubject({
        name: 'Data Structures',
        category: 'college',
        iconKey: 'laptop',
        colorKey: 'violet',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 75,
      });
      await subjectRepository.saveSubject({
        name: 'Indian Polity',
        category: 'competitive',
        iconKey: 'landmark',
        colorKey: 'amber',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 45,
      });

      render(
        <MemoryRouter initialEntries={['/app/subjects']}>
          <Routes>
            <Route path="/app/subjects" element={<SubjectsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getAllByText('Data Structures').length).toBeGreaterThan(0);
      });
      expect(screen.getAllByText('Indian Polity').length).toBeGreaterThan(0);

      // Filter by college category
      const categorySelect = screen.getByTestId('subjects-category-filter');
      fireEvent.change(categorySelect, { target: { value: 'college' } });

      expect(screen.getByText('Showing 1 of 2 subjects')).toBeInTheDocument();
    });
  });

  describe('4. Topic Management & Subject Workspace', () => {
    it('creates, updates status, reorders, and deletes topics while calculating strict completion percentage', async () => {
      const subject = await subjectRepository.saveSubject({
        name: 'Modern Physics',
        category: 'competitive',
        iconKey: 'zap',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 90,
      });

      const t1 = await useSubjectStore.getState().saveTopic({
        subjectId: subject.id,
        name: 'Photoelectric Effect',
        priority: 'high',
        difficulty: 'medium',
        estimatedMinutes: 45,
      });
      const t2 = await useSubjectStore.getState().saveTopic({
        subjectId: subject.id,
        name: 'Atomic Structure',
        priority: 'medium',
        difficulty: 'medium',
        estimatedMinutes: 60,
      });

      let metrics = await subjectRepository.getSubjectWithMetricsById(subject.id);
      expect(metrics?.topicProgress.totalTopics).toBe(2);
      expect(metrics?.topicProgress.completedTopics).toBe(0);
      expect(metrics?.topicProgress.completionPercentage).toBe(0);

      // Mark first topic completed
      await useSubjectStore.getState().updateTopicStatus(t1.id, 'completed');
      metrics = await subjectRepository.getSubjectWithMetricsById(subject.id);
      expect(metrics?.topicProgress.completedTopics).toBe(1);
      expect(metrics?.topicProgress.completionPercentage).toBe(50);

      // Reorder topics
      const reordered = await useSubjectStore
        .getState()
        .reorderTopics(subject.id, [t2.id, t1.id]);
      expect(reordered[0].id).toBe(t2.id);
      expect(reordered[1].id).toBe(t1.id);

      // Delete second topic -> 1 of 1 completed = 100%
      await useSubjectStore.getState().deleteTopic(t2.id);
      metrics = await subjectRepository.getSubjectWithMetricsById(subject.id);
      expect(metrics?.topicProgress.totalTopics).toBe(1);
      expect(metrics?.topicProgress.completionPercentage).toBe(100);
    });

    it('renders SubjectWorkspacePage separating planned, timer-recorded, and manually logged time and handles invalid IDs', async () => {
      const subject = await subjectRepository.saveSubject({
        id: 'subj-physics-1',
        name: 'Electrodynamics',
        description: 'Fields, Gauss Law, and Circuits',
        category: 'competitive',
        iconKey: 'zap',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 120,
      });

      const todayKey = new Date().toISOString().slice(0, 10);
      await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, [
        {
          id: 'blk-1',
          userId: DEMO_USER_ID,
          subjectId: subject.id,
          subjectName: subject.name,
          iconKey: subject.iconKey,
          colorKey: subject.colorKey,
          topicTitle: 'Gauss Law',
          date: todayKey,
          startTime: '09:00',
          endTime: '10:30',
          plannedMinutes: 90,
          status: 'planned',
          source: 'user',
          createdAt: `${todayKey}T08:00:00.000Z`,
          updatedAt: `${todayKey}T08:00:00.000Z`,
        },
      ]);

      await dashboardRepository.saveRecordedSessions(DEMO_USER_ID, [
        {
          id: 'sess-timer-1',
          userId: DEMO_USER_ID,
          subjectId: subject.id,
          localDate: todayKey,
          startedAt: `${todayKey}T09:00:00.000Z`,
          endedAt: `${todayKey}T09:50:00.000Z`,
          activeMs: 50 * 60_000,
          status: 'completed',
          recordingMethod: 'timer',
          source: 'user',
        },
        {
          id: 'sess-manual-1',
          userId: DEMO_USER_ID,
          subjectId: subject.id,
          localDate: todayKey,
          startedAt: `${todayKey}T14:00:00.000Z`,
          endedAt: `${todayKey}T14:25:00.000Z`,
          activeMs: 25 * 60_000,
          status: 'completed',
          recordingMethod: 'manual',
          source: 'user',
        },
      ]);

      render(
        <MemoryRouter initialEntries={[`/app/subjects/${subject.id}`]}>
          <Routes>
            <Route
              path="/app/subjects/:subjectId"
              element={<SubjectWorkspacePage />}
            />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('subject-workspace-header')).toBeInTheDocument();
      });

      expect(screen.getByText('Electrodynamics')).toBeInTheDocument();
      expect(screen.getByTestId('workspace-planned-minutes')).toHaveTextContent('90m');
      expect(screen.getByTestId('workspace-timer-minutes')).toHaveTextContent('50m');
      expect(screen.getByTestId('workspace-manual-minutes')).toHaveTextContent('25m');
    });

    it('renders a graceful not-found state when navigating to an invalid subject ID', async () => {
      render(
        <MemoryRouter initialEntries={['/app/subjects/non-existent-id']}>
          <Routes>
            <Route
              path="/app/subjects/:subjectId"
              element={<SubjectWorkspacePage />}
            />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(
          screen.getByText('Subject workspace not found'),
        ).toBeInTheDocument();
      });
    });
  });
});
