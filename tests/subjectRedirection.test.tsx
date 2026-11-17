import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DashboardSubjectProgress } from '@/features/dashboard/components/DashboardSubjectProgress';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { subjectRepository } from '@/services/repositories';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';

describe('ZUSTUDY — Subject Redirection to Specific Subject Workspace', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = 'light';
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

  it('redirects from Dashboard subject card/link to specific subject workspace', async () => {
    const quantSubject = await subjectRepository.saveSubject({
      id: 'sub_quant',
      name: 'Quantitative Aptitude',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'medium',
      dailyTargetMinutes: 60,
      examIds: ['ssc_cgl'],
    });

    await useSubjectStore.getState().loadSubjects();

    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <Routes>
          <Route
            path="/app/dashboard"
            element={
              <DashboardSubjectProgress
                subjectProgress={[
                  {
                    subject: {
                      id: quantSubject.id,
                      subjectKey: quantSubject.subjectKey,
                      name: quantSubject.name,
                      category: quantSubject.category,
                      iconKey: quantSubject.iconKey,
                      colorKey: quantSubject.colorKey,
                      priority: quantSubject.priority,
                      difficulty: quantSubject.difficulty,
                      dailyTargetMinutes: quantSubject.dailyTargetMinutes,
                      examIds: quantSubject.examIds,
                      isActive: true,
                      isCustom: false,
                    },
                    dailyTargetMinutes: 60,
                    plannedMinutesToday: 60,
                    timerMinutesToday: 30,
                    manualMinutesToday: 0,
                    actualMinutesToday: 30,
                    completionPercentage: 50,
                  },
                ]}
              />
            }
          />
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const subjectCard = screen.getByTestId(`dashboard-subject-card-${quantSubject.id}`);
    expect(subjectCard).toBeInTheDocument();
    expect(screen.queryByTestId(`dashboard-subject-link-${quantSubject.id}`)).not.toBeInTheDocument();

    // Click card and verify navigation to specific subject workspace
    fireEvent.click(subjectCard);

    expect(await screen.findByRole('heading', { name: /Quantitative Aptitude/i })).toBeInTheDocument();
    expect(screen.queryByText(/We couldn't find the requested subject workspace/i)).not.toBeInTheDocument();
  });

  it('reliably resolves subject workspace when accessed via subjectKey or template ID', async () => {
    await subjectRepository.saveSubject({
      id: 'custom_math_id_99',
      subjectKey: 'quantitative_aptitude',
      name: 'Quantitative Aptitude',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'medium',
      dailyTargetMinutes: 60,
      examIds: ['ssc_cgl'],
    });

    await useSubjectStore.getState().loadSubjects();

    render(
      <MemoryRouter initialEntries={['/app/subjects/quantitative_aptitude']}>
        <Routes>
          <Route
            path="/app/subjects/:subjectId"
            element={<SubjectWorkspacePage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Quantitative Aptitude/i })).toBeInTheDocument();
    expect(screen.queryByText(/We couldn't find the requested subject workspace/i)).not.toBeInTheDocument();
  });

  it('displays all subjects on Dashboard, redirects to Subjects page on Practice Subjects click, and renders color gradients on SubjectCard', async () => {
    const colorKeys = ['sky', 'violet', 'mint', 'amber', 'pink', 'rose'] as const;
    const savedSubjects = [];
    for (let i = 0; i < 6; i++) {
      savedSubjects.push(
        await subjectRepository.saveSubject({
          id: `sub_${i + 1}`,
          name: `Subject ${i + 1}`,
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: colorKeys[i]!,
          priority: 'high',
          difficulty: 'medium',
          dailyTargetMinutes: 45,
          examIds: ['ssc_cgl'],
        }),
      );
    }

    await useSubjectStore.getState().loadSubjects();

    const progressList = savedSubjects.map((s) => ({
      subject: {
        id: s.id,
        subjectKey: s.subjectKey,
        name: s.name,
        category: s.category,
        iconKey: s.iconKey,
        colorKey: s.colorKey,
        priority: s.priority,
        difficulty: s.difficulty,
        dailyTargetMinutes: s.dailyTargetMinutes,
        examIds: s.examIds,
        isActive: true,
        isCustom: false,
      },
      dailyTargetMinutes: 45,
      plannedMinutesToday: 45,
      timerMinutesToday: 15,
      manualMinutesToday: 0,
      actualMinutesToday: 15,
      completionPercentage: 33,
    }));

    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <Routes>
          <Route
            path="/app/dashboard"
            element={<DashboardSubjectProgress subjectProgress={progressList} />}
          />
          <Route path="/app/subjects" element={<SubjectsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('dashboard-subject-card-sub_1')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-subject-card-sub_4')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-subject-card-sub_5')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-subject-card-sub_6')).toBeInTheDocument();

    const viewAllBtn = screen.getByTestId('dashboard-view-all-subjects-button');
    expect(viewAllBtn).toHaveTextContent('Practice Subjects');
    fireEvent.click(viewAllBtn);

    const subject1Card = await screen.findByTestId('subject-card-sub_1');
    expect(subject1Card).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-sub_6')).toBeInTheDocument();
    expect(subject1Card.className).toContain('bg-gradient-to-br');
    expect(screen.getByTestId('subject-card-sub_2').className).toContain('from-violet-500/10');
  });
});
