import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderRoute } from './renderRoute';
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
    // Valid same-day
    const normal = evaluateTimeRange('09:00', '13:30');
    expect(normal.valid).toBe(true);
    expect(normal.crossesMidnight).toBe(false);
    expect(normal.durationMinutes).toBe(270);

    // Valid overnight crossing midnight
    const overnight = evaluateTimeRange('22:30', '01:30');
    expect(overnight.valid).toBe(true);
    expect(overnight.crossesMidnight).toBe(true);
    expect(overnight.durationMinutes).toBe(180);

    // Invalid identical start & end time
    const identical = evaluateTimeRange('10:00', '10:00');
    expect(identical.valid).toBe(false);
    expect(identical.errorKey).toBe('onboarding.validation.timeRangeIdentical');

    // Invalid too short (< 15 min)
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

describe('ZUSTUDY 8-step interactive onboarding wizard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetStoreForTests();
  });

  it('renders Step 1 with ZUSTUDY branding, validates required fields, and updates greeting', async () => {
    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', { level: 1, name: "Let's make ZUSTUDY yours." }),
    ).toBeInTheDocument();

    // Try submitting empty Step 1
    const continueBtn = screen.getByRole('button', { name: /Continue/i });
    fireEvent.click(continueBtn);

    expect(
      await screen.findByText('Please enter your full name.'),
    ).toBeInTheDocument();

    // Enter full name and display name
    const fullNameInput = screen.getByLabelText('Full name');
    fireEvent.change(fullNameInput, { target: { value: 'Aarav Sharma' } });
    fireEvent.blur(fullNameInput);

    const displayNameInput = screen.getByLabelText('Preferred display name');
    expect(displayNameInput).toHaveValue('Aarav');

    expect(
      await screen.findByText("Hey Aarav, let's build your study journey!"),
    ).toBeInTheDocument();

    fireEvent.click(continueBtn);

    // Advances to Step 2
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'What are you preparing for?',
      }),
    ).toBeInTheDocument();
  });

  it('supports multiple examination selections, custom exams, and exploring options in Step 2', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().setStepIndex(1);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'What are you preparing for?',
      }),
    ).toBeInTheDocument();

    // Select multiple exams across categories
    fireEvent.click(screen.getByRole('button', { name: /SSC CGL/i }));
    fireEvent.click(screen.getByRole('button', { name: /IBPS PO/i }));

    expect(await screen.findByText('2 examinations selected')).toBeInTheDocument();

    // Add a custom examination
    const customExamInput = screen.getByLabelText('Add a custom examination');
    fireEvent.change(customExamInput, { target: { value: 'GATE CS 2027' } });
    fireEvent.click(screen.getByRole('button', { name: /Add exam/i }));

    expect(await screen.findByText('3 examinations selected')).toBeInTheDocument();
    expect(screen.getByText('GATE CS 2027')).toBeInTheDocument();

    // Toggle exploring options
    const exploringBtn = screen.getByRole('button', {
      name: /I'm exploring my options\./i,
    });
    fireEvent.click(exploringBtn);
    expect(useOnboardingStore.getState().profile.exploringExaminations).toBe(true);
  });

  it('renders conditional education fields for college, school, aspirant, and independent in Step 3', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().setStepIndex(2);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Are you studying somewhere alongside preparation?',
      }),
    ).toBeInTheDocument();

    // Select College student
    fireEvent.click(
      screen.getByRole('radio', { name: /College \/ University student/i }),
    );
    expect(
      await screen.findByLabelText('College / University name'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Degree / Program')).toBeInTheDocument();

    // Select School student
    fireEvent.click(screen.getByRole('radio', { name: /School student/i }));
    expect(await screen.findByLabelText('Board')).toBeInTheDocument();
    expect(screen.getByLabelText('Class')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('College / University name'),
    ).not.toBeInTheDocument();

    // Select Independent learner
    fireEvent.click(screen.getByRole('radio', { name: /Independent learner/i }));
    expect(
      await screen.findByText('Full flexibility for your self-paced schedule'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Board')).not.toBeInTheDocument();
  });

  it('allows selecting competitive subjects, adding custom subjects, and prevents duplicates in Step 4', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().setStepIndex(3);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Which subjects are part of your study journey?',
      }),
    ).toBeInTheDocument();

    // Select Quantitative Aptitude & Logical Reasoning
    fireEvent.click(screen.getByRole('button', { name: /Quantitative Aptitude/i }));
    fireEvent.click(screen.getByRole('button', { name: /Logical Reasoning/i }));

    expect(useOnboardingStore.getState().profile.subjects).toHaveLength(2);

    // Add a custom subject
    const subjectInput = screen.getByLabelText('Subject name');
    fireEvent.change(subjectInput, { target: { value: 'Operating Systems' } });
    fireEvent.click(screen.getByRole('button', { name: /Add subject/i }));

    expect(useOnboardingStore.getState().profile.subjects).toHaveLength(3);
    expect(await screen.findByText('Operating Systems')).toBeInTheDocument();

    // Try adding duplicate custom subject
    fireEvent.change(subjectInput, { target: { value: 'operating systems' } });
    fireEvent.click(screen.getByRole('button', { name: /Add subject/i }));

    expect(
      await screen.findByText('This subject is already in your list.'),
    ).toBeInTheDocument();
    expect(useOnboardingStore.getState().profile.subjects).toHaveLength(3);
  });

  it('validates fixed commitments and supports overnight schedules in Step 5', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().setStepIndex(4);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'When do you usually have time to study?',
      }),
    ).toBeInTheDocument();

    const titleInput = screen.getByLabelText('Commitment name');
    const startInput = screen.getByLabelText('Start time');
    const endInput = screen.getByLabelText('End time');
    const addBtn = screen.getByRole('button', { name: /Add commitment/i });

    // Invalid identical start & end time
    fireEvent.change(titleInput, { target: { value: 'Evening Shift' } });
    fireEvent.change(startInput, { target: { value: '18:00' } });
    fireEvent.change(endInput, { target: { value: '18:00' } });
    fireEvent.click(addBtn);

    expect(
      await screen.findByText('Start time and end time cannot be the same.'),
    ).toBeInTheDocument();

    // Valid overnight commitment crossing midnight
    fireEvent.change(startInput, { target: { value: '22:00' } });
    fireEvent.change(endInput, { target: { value: '01:00' } });
    fireEvent.click(addBtn);

    expect(await screen.findByText('Evening Shift')).toBeInTheDocument();
    expect(screen.getByText(/Crosses midnight/i)).toBeInTheDocument();
  });

  it('preserves progress across backward/forward navigation and restores draft after refresh', async () => {
    renderRoute('/onboarding');

    // Fill Step 1
    const fullNameInput = await screen.findByLabelText('Full name');
    fireEvent.change(fullNameInput, { target: { value: 'Priya Verma' } });
    fireEvent.blur(fullNameInput);

    const displayNameInput = screen.getByLabelText('Preferred display name');
    fireEvent.change(displayNameInput, { target: { value: 'Priya' } });
    fireEvent.blur(displayNameInput);

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Now on Step 2
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'What are you preparing for?',
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /SSC CGL/i }));

    // Navigate back to Step 1 and verify Priya's name is preserved
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    expect(await screen.findByLabelText('Full name')).toHaveValue('Priya Verma');
    expect(screen.getByLabelText('Preferred display name')).toHaveValue('Priya');

    // Advance to Step 2 again, then simulate browser refresh by resetting store and calling load()
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    await waitFor(async () => {
      const draft = await onboardingRepository.getDraft(DEMO_USER_ID);
      expect(draft?.currentStepIndex).toBe(1);
      expect(draft?.profile.fullName).toBe('Priya Verma');
    });

    useOnboardingStore.getState().resetStoreForTests();
    await useOnboardingStore.getState().load();

    expect(useOnboardingStore.getState().currentStepIndex).toBe(1);
    expect(useOnboardingStore.getState().profile.fullName).toBe('Priya Verma');
    expect(useOnboardingStore.getState().profile.examinations).toHaveLength(1);
  });

  it('completes onboarding, prevents duplicate completion overwrites, and switches language without losing data', async () => {
    await useOnboardingStore.getState().load();
    await useOnboardingStore.getState().updateProfileDraft({
      fullName: 'Rohan Gupta',
      displayName: 'Rohan',
      subjects: [
        {
          id: 'sub-1',
          subjectKey: 'quant',
          name: 'Quantitative Aptitude',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'medium',
          dailyTargetMinutes: 60,
          examIds: [],
          isCustom: false,
        },
      ],
    });
    await useOnboardingStore.getState().setStepIndex(7);

    renderRoute('/onboarding');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Your study profile is ready!',
      }),
    ).toBeInTheDocument();

    // Switch language to Hindi in header and verify Hindi heading & data preservation
    fireEvent.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'आपकी स्टडी प्रोफ़ाइल तैयार है!',
      }),
    ).toBeInTheDocument();
    expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hi');
    expect(screen.getByText(/Rohan Gupta/)).toBeInTheDocument();

    // Switch back to English and complete onboarding
    fireEvent.click(screen.getByRole('button', { name: 'English' }));

    const createBtn = await screen.findByRole('button', {
      name: 'Create My Study Space',
    });
    fireEvent.click(createBtn);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "You're all set! Let's make every study session count.",
      }),
    ).toBeInTheDocument();

    const savedProfile = await onboardingRepository.getProfile(DEMO_USER_ID);
    expect(savedProfile?.onboardingCompleted).toBe(true);
    expect(savedProfile?.onboardingCompletedAt).toBeDefined();
    const firstCompletedAt = savedProfile?.onboardingCompletedAt;

    // Calling completeOnboarding again without edit mode preserves original completion timestamp
    const duplicateAttempt = await onboardingRepository.completeOnboarding({
      ...savedProfile!,
      displayName: 'ShouldNotOverwrite',
    });
    expect(duplicateAttempt.onboardingCompletedAt).toBe(firstCompletedAt);
    expect(duplicateAttempt.displayName).toBe('Rohan');
  });
});
