import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from './renderRoute';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { onboardingRepository } from '@/services/repositories';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  evaluateTimeRange,
  hasDuplicateSubjectName,
} from '@/lib/validation/onboarding';

describe('onboarding validation utilities', () => {
  it('validates normal same-day and midnight-crossing time ranges and rejects invalid ranges', () => {
    const normal = evaluateTimeRange('09:00', '13:30');
    expect(normal.valid).toBe(true);
    expect(normal.crossesMidnight).toBe(false);
    expect(normal.durationMinutes).toBe(270);

    const overnight = evaluateTimeRange('22:30', '01:30');
    expect(overnight.valid).toBe(true);
    expect(overnight.crossesMidnight).toBe(true);
    expect(overnight.durationMinutes).toBe(180);

    const identical = evaluateTimeRange('10:00', '10:00');
    expect(identical.valid).toBe(false);
    expect(identical.errorKey).toBe('onboarding.validation.timeRangeIdentical');

    const tooShort = evaluateTimeRange('10:00', '10:05');
    expect(tooShort.valid).toBe(false);
    expect(tooShort.errorKey).toBe('onboarding.validation.timeRangeTooShort');
  });

  it('detects duplicate subject names case-insensitively', () => {
    const existing = [
      { id: '1', name: 'Quantitative Aptitude' },
      { id: '2', name: 'Indian Polity' },
    ];
    expect(hasDuplicateSubjectName(existing, 'indian polity')).toBe(true);
    expect(hasDuplicateSubjectName(existing, '  QUANTITATIVE APTITUDE  ')).toBe(true);
    expect(hasDuplicateSubjectName(existing, 'Indian Polity', '2')).toBe(false);
    expect(hasDuplicateSubjectName(existing, 'Macroeconomics')).toBe(false);
  });
});

describe('ZUSTUDY 4-step student-first onboarding wizard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetStoreForTests();
  });

  it('renders Step 1 (Education) with 5 student stage cards and minimal conditional fields', async () => {
    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Where are you in your studies?',
      }),
    ).toBeInTheDocument();

    // Verify 4-step progress indicator
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();

    // Select School Student -> asks ONLY for Current class (no school name or board clutter)
    fireEvent.click(screen.getByTestId('education-stage-school'));
    expect(await screen.findByTestId('school-minimal-details')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Class 11' }));
    expect(useOnboardingStore.getState().profile.education.className).toBe('Class 11');

    // Select College Student -> asks ONLY for Current year or course (no mandatory college name)
    fireEvent.click(screen.getByTestId('education-stage-college'));
    expect(
      await screen.findByLabelText('Current year or course'),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText('College / University name'),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '3rd Year' }));
    expect(useOnboardingStore.getState().profile.education.course).toBe(
      '3rd Year',
    );

    // Select Graduate -> zero extra institution fields required
    fireEvent.click(screen.getByTestId('education-stage-graduate'));
    expect(
      screen.queryByLabelText('Current year or course'),
    ).not.toBeInTheDocument();

    // Click Continue -> advances to Step 2 (Target Exam & Goals)
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Which exam are you preparing for?',
      }),
    ).toBeInTheDocument();
  });

  it('supports Indian competitive exam search, category selection, automatic subject suggestions, and default goal in Step 2', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().setStepIndex(1);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Which exam are you preparing for?',
      }),
    ).toBeInTheDocument();

    // Search for RRB NTPC via the exam search bar
    const searchInput = screen.getByLabelText('Search examinations');
    fireEvent.change(searchInput, { target: { value: 'RRB NTPC' } });
    expect(await screen.findByRole('button', { name: /RRB NTPC/i })).toBeInTheDocument();

    // Clear search and select SSC CGL
    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /SSC CGL/i }));

    expect(await screen.findByText('1 examinations selected')).toBeInTheDocument();

    // Verify automatic subject suggestions appear for SSC CGL from the 7 core subjects
    const suggestedSubjectsCard = await screen.findByTestId('step2-suggested-subjects');
    expect(suggestedSubjectsCard).toHaveTextContent('Quantitative Aptitude');
    expect(suggestedSubjectsCard).toHaveTextContent('Verbal Reasoning');
    expect(suggestedSubjectsCard).toHaveTextContent('English');
    expect(suggestedSubjectsCard).toHaveTextContent('General Awareness');

    // Verify automatic default goal is generated
    const defaultGoalCard = screen.getByTestId('step2-default-goal');
    expect(defaultGoalCard).toHaveTextContent('Prepare for SSC CGL');

    // Verify custom subject creation input is removed from student-facing onboarding
    expect(screen.queryByLabelText('Subject name')).not.toBeInTheDocument();

    // Select a second examination (IBPS PO) and verify central subjects merge without duplicates
    fireEvent.click(screen.getAllByRole('button', { name: /IBPS PO/i })[0]);
    expect(await screen.findByText('2 examinations selected')).toBeInTheDocument();
    expect(screen.getByTestId('selected-exam-chips')).toBeInTheDocument();
    expect(suggestedSubjectsCard).toHaveTextContent('Speed Maths');
    expect(suggestedSubjectsCard).toHaveTextContent('Computer Knowledge');

    // Verify optional unsupported-exam catalogue feedback note
    const catalogRequestInput = screen.getByTestId('step2-catalog-request');
    fireEvent.change(catalogRequestInput, { target: { value: 'BIHAR SSC 2027' } });
    expect(useOnboardingStore.getState().profile.catalogRequestNote).toBe('BIHAR SSC 2027');
  });

  it('allows selecting daily study hours from 5 visual preset cards in Step 3', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().setStepIndex(2);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'How much time can you study daily?',
      }),
    ).toBeInTheDocument();

    // Verify all 5 visual preset cards exist
    expect(screen.getByRole('radio', { name: /1-2 hours/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /3-4 hours/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /5-6 hours/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /7-8 hours/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /8\+ hours/i })).toBeInTheDocument();

    // Select 5-6 hours (330 minutes = 5.5h / day midpoint)
    fireEvent.click(screen.getByRole('radio', { name: /5-6 hours/i }));

    await waitFor(() => {
      expect(
        useOnboardingStore.getState().profile.availability.dailyAvailableMinutes,
      ).toBe(330);
      expect(
        useOnboardingStore.getState().profile.goals.dailyStudyMinutes,
      ).toBe(330);
    });
  });

  it('preserves progress across backward/forward navigation and restores draft after refresh', async () => {
    renderRoute('/onboarding');

    // Step 1: Select Graduate and advance to Step 2
    fireEvent.click(await screen.findByTestId('education-stage-graduate'));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: Select SSC CGL
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Which exam are you preparing for?',
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /SSC CGL/i }));

    // Navigate back to Step 1 and verify Graduate is still selected
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    expect(
      await screen.findByTestId('education-stage-graduate'),
    ).toHaveAttribute('aria-checked', 'true');

    // Advance to Step 2 again and simulate browser refresh
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    await waitFor(async () => {
      const draft = await onboardingRepository.getDraft(DEMO_USER_ID);
      expect(draft?.currentStepIndex).toBe(1);
    });

    useOnboardingStore.getState().resetStoreForTests();
    await useOnboardingStore.getState().load();

    expect(useOnboardingStore.getState().currentStepIndex).toBe(1);
    expect(useOnboardingStore.getState().profile.examinations).toHaveLength(1);
  });

  it('displays signup Name and Email in Step 4 (Final Preview), supports language switching, and completes onboarding via "Start Studying"', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().updateProfileDraft({
      fullName: 'Rohan Gupta',
      displayName: 'Rohan',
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
    });
    await useOnboardingStore.getState().setStepIndex(3);

    renderRoute('/onboarding');

    act(() => {
      useAuthStore.setState({
        status: 'authenticated',
        workspaceMode: 'cloud_authenticated',
        isInitialized: true,
        user: {
          id: DEMO_USER_ID,
          email: 'rohan@example.com',
          fullName: 'Rohan Gupta',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: '2026-11-08T00:00:00.000Z',
          lastSignInAt: '2026-11-08T00:00:00.000Z',
        },
      });
    });

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Your study profile is ready!',
      }),
    ).toBeInTheDocument();

    // Verify signup Name and Email are displayed in Step 4 without re-asking
    expect(screen.getAllByText(/Rohan Gupta/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/rohan@example.com/).length).toBeGreaterThanOrEqual(1);

    // Switch language to Hindi and verify translation
    await useOnboardingStore.getState().setPreferredLanguage('hi');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'आपकी स्टडी प्रोफ़ाइल तैयार है!',
      }),
    ).toBeInTheDocument();
    expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hi');

    // Switch back to English and click "Start Studying"
    await useOnboardingStore.getState().setPreferredLanguage('en');

    const startStudyingBtn = await screen.findByRole('button', {
      name: 'Start Studying',
    });
    fireEvent.click(startStudyingBtn);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "You're all set! Let's make every study session count.",
      }),
    ).toBeInTheDocument();

    const savedProfile = await onboardingRepository.getProfile(DEMO_USER_ID);
    expect(savedProfile?.onboardingCompleted).toBe(true);
    expect(savedProfile?.onboardingCompletedAt).toBeDefined();
    // Auto-suggested subjects for SSC CGL should be saved even if user didn't manually add any
    expect(savedProfile?.subjects.length).toBeGreaterThanOrEqual(4);
  });
});


describe('onboarding completion recovery', () => {
  it('does not block a saved profile when the optional language preference write fails', async () => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetStoreForTests();
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().updateProfileDraft({
      fullName: 'Test Student', displayName: 'Student Test',
      preferredLanguage: usePreferenceStore.getState().preference.interfaceLanguage === 'hi' ? 'en' : 'hi',
    });
    const preference = vi.spyOn(usePreferenceStore.getState(), 'setInterfaceLanguage')
      .mockRejectedValueOnce(new Error('Preference write failed'));
    try {
      const result = await useOnboardingStore.getState().completeOnboarding();
      expect(result.success).toBe(true);
      expect(useOnboardingStore.getState().profile.onboardingCompleted).toBe(true);
      expect(preference).toHaveBeenCalledTimes(1);
    } finally {
      preference.mockRestore();
    }
  });
});
