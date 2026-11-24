import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { PracticeSubjectDiscoveryPage } from '@/features/practice/pages/PracticeSubjectDiscoveryPage';
import { QuizResultsPage } from '@/features/practice/pages/QuizResultsPage';
import { QuizSessionPage } from '@/features/practice/pages/QuizSessionPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { setLocalBackendModeForTesting } from '@/lib/supabase/client';
import {
  questionRepository,
  subjectRepository,
} from '@/services/repositories';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useSubjectStore } from '@/store/useSubjectStore';

describe('ZUSTUDY — Subject Learning Studio & Clickable Subject Card Redesign', () => {
  beforeEach(async () => {
    setLocalBackendModeForTesting(true);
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

  afterEach(() => {
    setLocalBackendModeForTesting(false);
  });

  it('makes the entire SubjectCard clickable without a separate Open Workspace button and navigates to SubjectWorkspacePage', async () => {
    const subject = await subjectRepository.saveSubject({
      id: 'subj-quant-card',
      name: 'Quantitative Aptitude',
      description: 'Number systems, arithmetic, algebra, and geometry',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      examIds: ['ssc_cgl'],
    });

    render(
      <MemoryRouter initialEntries={['/app/subjects']}>
        <Routes>
          <Route path="/app/subjects" element={<SubjectsPage />} />
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const card = await screen.findByTestId(`subject-card-${subject.id}`);
    expect(card).toHaveAttribute('role', 'link');
    expect(screen.queryByRole('button', { name: /Open Workspace/i })).not.toBeInTheDocument();
    // Verify tag spans (Priority / Inactive badges) are removed from the subject card
    expect(within(card).queryByText(/High priority/i)).not.toBeInTheDocument();
    expect(within(card).queryByText(/Paused/i)).not.toBeInTheDocument();

    fireEvent.click(card);

    expect(
      await screen.findByTestId('subject-workspace-header'),
    ).toBeInTheDocument();
  });

  it('does not render tag spans (Priority / Paused badges) in list view or grid view', async () => {
    const subject = await subjectRepository.saveSubject({
      id: 'subj-clean-card',
      name: 'General Awareness',
      category: 'competitive',
      iconKey: 'globe',
      colorKey: 'amber',
      priority: 'high',
      difficulty: 'medium',
      dailyTargetMinutes: 45,
      isActive: false,
    });

    useSubjectStore.getState().setViewMode('list');

    render(
      <MemoryRouter initialEntries={['/app/subjects']}>
        <Routes>
          <Route path="/app/subjects" element={<SubjectsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const card = await screen.findByTestId(`subject-card-${subject.id}`);
    expect(card).toBeInTheDocument();
    expect(within(card).getByText('General Awareness')).toBeInTheDocument();
    expect(within(card).queryByText('High priority')).not.toBeInTheDocument();
    expect(within(card).queryByText('Paused')).not.toBeInTheDocument();
  });

  it('renders Subject Hero, Topic Explorer with all 5 Quantitative Aptitude chapters, and 3-tab Topic Learning Studio (Learn, Tricks & Important Points, Practice)', async () => {
    const subject = await subjectRepository.saveSubject({
      id: 'subj-quant-1',
      name: 'Quantitative Aptitude',
      description: 'Number systems, arithmetic, algebra, and geometry',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      examIds: ['ssc_cgl', 'ibps_po'],
    });

    await questionRepository.seedSampleQuestions({ initialStatus: 'published' });
    await usePracticeStore.getState().loadPracticeArena();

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
        }, { timeout: 10000 });

    // 1. Subject Hero with 3D geometric illustration and Start Subject Practice button
    expect(screen.getByTestId('subject-hero-illustration')).toBeInTheDocument();
    expect(
      screen.getByTestId('workspace-hero-practice-button'),
    ).toBeInTheDocument();

    // 2. Unrelated dashboard clutter must be absent
    expect(
      screen.queryByTestId('subject-workspace-overview'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('subject-workspace-planner-recommendations'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('subject-workspace-recent-sessions'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('subject-workspace-goals-missions'),
    ).not.toBeInTheDocument();

    // 3. Topic Explorer displays all 5 Quantitative Aptitude chapters from the central syllabus
    expect(screen.getByTestId('subject-topic-explorer')).toBeInTheDocument();
    expect(screen.getByTestId('chapter-group-arithmetic')).toBeInTheDocument();
    expect(screen.getByTestId('chapter-group-algebra')).toBeInTheDocument();
    expect(
      screen.getByTestId('chapter-group-geometry-and-mensuration'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('chapter-group-trigonometry')).toBeInTheDocument();
    expect(
      screen.getByTestId('chapter-group-data-interpretation'),
    ).toBeInTheDocument();

    // 4. Topic Learning Studio defaults to the "Learn" tab
    expect(screen.getByTestId('topic-learning-studio')).toBeInTheDocument();
    expect(screen.getByTestId('topic-tab-learn')).toBeInTheDocument();
    expect(screen.getByTestId('topic-panel-learn')).toBeInTheDocument();

    // Select "Percentage" topic in Topic Explorer so we can also test inline 4-option MCQ practice
    const searchInput = screen.getByTestId('topic-explorer-search');
    fireEvent.change(searchInput, { target: { value: 'Percentage' } });
    fireEvent.click(
      screen.getByTestId('topic-explorer-item-tax_topic_math_percentage'),
    );

    // 5. Switch to "Tricks & Important Points" tab
    fireEvent.click(screen.getByTestId('topic-tab-tricks'));
    expect(await screen.findByTestId('topic-panel-tricks')).toBeInTheDocument();

    // 6. Switch to "Practice" tab and answer a 4-option single-correct-answer MCQ
    fireEvent.click(screen.getByTestId('topic-tab-practice'));
    expect(await screen.findByTestId('topic-panel-practice')).toBeInTheDocument();
    fireEvent.click(await screen.findByTestId('start-topic-practice-btn'));
    // If attempt creation fails, surface the inline error in the assertion
    // rather than reporting only that the MCQ card was missing.
    await waitFor(() => {
      const inlineCard = screen.queryByTestId('inline-topic-mcq-card');
      if (!inlineCard) {
        const errorText = screen.queryByRole('alert')?.textContent?.trim();
        throw new Error(
          `Inline topic quiz did not start. ${errorText || 'No visible error; check attempt creation and store ownership.'}`,
        );
      }
      expect(inlineCard).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('mcq-option-B'));
    fireEvent.click(screen.getByTestId('submit-mcq-answer-btn'));
    expect(
      await screen.findByTestId('mcq-explanation-panel'),
    ).toBeInTheDocument();

    // 7. Verify Focus Mode button replaces manual status buttons
    expect(screen.getByTestId('topic-focus-mode-button')).toBeInTheDocument();
    expect(screen.queryByTestId('mark-topic-mastered-button')).not.toBeInTheDocument();

    // 8. Verify Hindi & Hinglish localization switching
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    await waitFor(() => {
      expect(screen.getByText('टॉपिक एक्सप्लोरर')).toBeInTheDocument();
    });

    await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
    await waitFor(() => {
      expect(screen.getByText('Tricks aur Important Points')).toBeInTheDocument();
    });
  });

  it('navigates to Focus Mode with subject and topic selected when Focus Mode button is clicked', async () => {
    const subject = await subjectRepository.saveSubject({
      id: 'subj-focus-test',
      name: 'Quantitative Aptitude',
      description: 'Quant practice',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      examIds: ['ssc_cgl'],
    });

    render(
      <MemoryRouter initialEntries={[`/app/subjects/${subject.id}?topic=tax_topic_math_percentage`]}>
        <Routes>
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
          <Route
            path="/app/focus"
            element={
              <div data-testid="focus-page-landing">
                Focus Page
              </div>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const focusBtn = await screen.findByTestId('topic-focus-mode-button');
    expect(focusBtn).toBeInTheDocument();
    expect(focusBtn).toHaveTextContent('Focus Mode');

    fireEvent.click(focusBtn);
    expect(await screen.findByTestId('focus-page-landing')).toBeInTheDocument();
  });

  it('enforces automatic topic status: not started (0 attempts), learning (>=1 quiz), needs revision (un-redone wrong question), and mastered (all 50 correct)', async () => {
    const { deriveTopicStatusFromAttemptCount } = await import(
      '@/services/subjects/topicProgressCalculator'
    );

    // Rule 1: 0 questions attempted -> not_started
    const notStarted = deriveTopicStatusFromAttemptCount(0, 50, {
      correctDistinctCount: 0,
      unresolvedMistakeCount: 0,
      quizzesPlayedCount: 0,
    });
    expect(notStarted.status).toBe('not_started');
    expect(notStarted.masteryState).toBe('not_started');

    // Rule 2: User has played at least 1 quiz of that topic without mistakes -> Learning
    const learning = deriveTopicStatusFromAttemptCount(5, 50, {
      correctDistinctCount: 5,
      unresolvedMistakeCount: 0,
      quizzesPlayedCount: 1,
    });
    expect(learning.status).toBe('in_progress');
    expect(learning.masteryState).toBe('learning');

    // Rule 3: There is at least 1 wrong question which has not been practiced/redone -> Needs Revision
    const needsRevision = deriveTopicStatusFromAttemptCount(5, 50, {
      correctDistinctCount: 4,
      unresolvedMistakeCount: 1,
      quizzesPlayedCount: 1,
    });
    expect(needsRevision.status).toBe('needs_revision');
    expect(needsRevision.masteryState).toBe('needs_revision');

    // Rule 4: Wrong question is now redone/practiced correctly -> transitions back to Learning
    const redone = deriveTopicStatusFromAttemptCount(5, 50, {
      correctDistinctCount: 5,
      unresolvedMistakeCount: 0,
      quizzesPlayedCount: 2,
    });
    expect(redone.status).toBe('in_progress');
    expect(redone.masteryState).toBe('learning');

    // Rule 5: All 50 questions are done correctly -> Mastered
    const mastered = deriveTopicStatusFromAttemptCount(50, 50, {
      correctDistinctCount: 50,
      unresolvedMistakeCount: 0,
      quizzesPlayedCount: 5,
    });
    expect(mastered.status).toBe('completed');
    expect(mastered.masteryState).toBe('mastered');
    expect(mastered.completionPercentage).toBe(100);
  });

  it('opens Full Practice Arena through /app/subjects/:subjectId/practice and keeps practice session, results, and back navigation inside Subjects', async () => {
    const subject = await subjectRepository.saveSubject({
      id: 'subj-quant-arena-route',
      name: 'Quantitative Aptitude',
      description: 'Number systems, arithmetic, algebra, and geometry',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      examIds: ['ssc_cgl'],
    });

    await questionRepository.seedSampleQuestions({ initialStatus: 'published' });
    await usePracticeStore.getState().loadPracticeArena();

    function PathProbe() {
      const location = useLocation();
      return <div data-testid="current-pathname">{location.pathname}</div>;
    }

    render(
      <MemoryRouter initialEntries={[`/app/subjects/${subject.id}`]}>
        <PathProbe />
        <Routes>
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
          <Route
            path="/app/subjects/:subjectId/practice"
            element={<PracticeSubjectDiscoveryPage />}
          />
          <Route
            path="/app/subjects/:subjectId/practice/topic/:topicId"
            element={<PracticeSubjectDiscoveryPage />}
          />
          <Route
            path="/app/subjects/:subjectId/practice/session/:attemptId"
            element={<QuizSessionPage />}
          />
          <Route
            path="/app/subjects/:subjectId/practice/results/:attemptId"
            element={<QuizResultsPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('subject-workspace-header')).toBeInTheDocument();
    });

    // Switch to Practice tab and click "Full Practice Arena"
    fireEvent.click(screen.getByTestId('topic-tab-practice'));
    const fullArenaBtn = await screen.findByRole('button', {
      name: /Full Practice Arena/i,
    });
    fireEvent.click(fullArenaBtn);

    // Must land under /app/subjects/.../practice (NOT /app/practice/...)
    expect(
      await screen.findByTestId('practice-subject-discovery-page'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('current-pathname').textContent).toMatch(
      /^\/app\/subjects\/[^/]+\/practice$/,
    );

    // Clicking "Start Subject Practice" opens QuizSessionPage inside /app/subjects/.../practice/session/...
    const startBtn = screen.getByTestId('practice-full-subject-button');
    fireEvent.click(startBtn);

    expect(await screen.findByTestId('quiz-session-page')).toBeInTheDocument();
    expect(screen.getByTestId('current-pathname').textContent).toMatch(
      /^\/app\/subjects\/[^/]+\/practice\/session\/.+/,
    );

    const sessionHeader = screen.getByTestId('quiz-session-header');
    const titleBadgeRow = sessionHeader.querySelector('h1')?.parentElement;
    expect(titleBadgeRow).toBeTruthy();
    expect(titleBadgeRow?.querySelectorAll(':scope > span').length).toBe(1);

    // Clicking Exit & Save returns to /app/subjects/:subjectId/practice
    fireEvent.click(screen.getByTestId('quiz-exit-button'));
    expect(
      await screen.findByTestId('practice-subject-discovery-page'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('current-pathname').textContent).toMatch(
      /^\/app\/subjects\/[^/]+\/practice$/,
    );

    // Clicking "Back to Subject" returns to SubjectWorkspacePage (/app/subjects/:subjectId)
    fireEvent.click(screen.getByRole('link', { name: /Back to Subject/i }));
    expect(
      await screen.findByTestId('subject-workspace-header'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('current-pathname').textContent).toBe(
      `/app/subjects/${subject.id}`,
    );
  });

  it('keeps SubjectsPage clean without the removed In-Progress Practice Session Found banner', async () => {
    await subjectRepository.saveSubject({
      id: 'subj-quant-banner',
      name: 'Quantitative Aptitude',
      description: 'Number systems, arithmetic, algebra, and geometry',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      examIds: ['ssc_cgl'],
    });

    await questionRepository.seedSampleQuestions({ initialStatus: 'published' });
    await usePracticeStore.getState().loadPracticeArena();
    await usePracticeStore.getState().startOrResumeTopicQuiz({
      topicId: 'tax_topic_math_percentage',
      subjectId: 'tax_subj_mathematics',
    });

    render(
      <MemoryRouter initialEntries={['/app/subjects']}>
        <Routes>
          <Route path="/app/subjects" element={<SubjectsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByTestId('subject-card-subj-quant-banner'),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('practice-active-attempt-banner'),
    ).not.toBeInTheDocument();
  });
});

