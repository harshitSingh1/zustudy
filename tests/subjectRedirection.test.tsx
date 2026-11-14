import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DashboardSubjectProgress } from '@/features/dashboard/components/DashboardSubjectProgress';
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

    const studySubjectLink = screen.getByTestId(`dashboard-subject-link-${quantSubject.id}`);
    expect(studySubjectLink).toBeInTheDocument();
    expect(studySubjectLink.getAttribute('href')).toBe('/app/subjects/sub_quant');

    // Click link and verify navigation to specific subject workspace
    fireEvent.click(studySubjectLink);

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
});
