import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { DEMO_USER_ID } from '@/lib/constants/app';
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

    fireEvent.click(card);

    expect(
      await screen.findByTestId('subject-workspace-header'),
    ).toBeInTheDocument();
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
    });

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
    expect(await screen.findByTestId('inline-topic-mcq-card')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('mcq-option-B'));
    fireEvent.click(screen.getByTestId('submit-mcq-answer-btn'));
    expect(
      await screen.findByTestId('mcq-explanation-panel'),
    ).toBeInTheDocument();

    // 7. Verify Hindi & Hinglish localization switching
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    await waitFor(() => {
      expect(screen.getByText('टॉपिक एक्सप्लोरर')).toBeInTheDocument();
    });

    await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
    await waitFor(() => {
      expect(screen.getByText('Tricks aur Important Points')).toBeInTheDocument();
    });
  });
});
