import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  footerNavItems,
  mobileMoreNavItems,
  primaryNavItems,
  secondaryNavItems,
} from '@/app/navigation';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { AcademicProfileCompletionCard } from '@/components/profile/AcademicProfileCompletionCard';
import { ProfileCompletionAvatar } from '@/components/profile/ProfileCompletionAvatar';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import {
  clearLatestAuthenticatedUserName,
  extractSanitizedUser,
  seedLocalProfileIdentityIfEmpty,
} from '@/services/auth/authService';
import { createDefaultAvatarConfig } from '@/services/gamification/rewardEngine';
import {
  calculateAcademicProfileCompletion,
  resetProfileCompletionCelebrationForTesting,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY Profile Identity, Academic Profile Completion, Navigation & Iconography', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    clearLatestAuthenticatedUserName();
    resetProfileCompletionCelebrationForTesting();
    useAuthStore.getState().resetForTesting();
    useOnboardingStore.getState().resetStoreForTests();
    await useGamificationStore.getState().hydrateAndSync();
    usePreferenceStore.getState().setTheme('light');
    usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  describe('1. Authentication & Profile Identity Persistence', () => {
    it('extracts and preserves the real signup name and never falls back to ZUSTUDY Student when a real name exists', async () => {
      const sanitized = extractSanitizedUser({
        id: 'user-ritik-1',
        email: 'ritik@example.com',
        user_metadata: {
          full_name: 'Ritik Kumar',
          display_name: 'Ritik Kumar',
        },
        email_confirmed_at: '2026-11-08T10:00:00.000Z',
      });

      expect(sanitized.fullName).toBe('Ritik Kumar');

      seedLocalProfileIdentityIfEmpty(sanitized.fullName);
      await useOnboardingStore.getState().load();
      await useGamificationStore.getState().hydrateAndSync();

      const onboardingProfile = useOnboardingStore.getState().profile;
      const gamificationProfile = useGamificationStore.getState().profile;

      expect(onboardingProfile.fullName).toBe('Ritik Kumar');
      expect(onboardingProfile.displayName).toBe('Ritik Kumar');
      expect(gamificationProfile.displayName).toBe('Ritik Kumar');

      const resolved = resolveStudentDisplayName({
        personalizationDisplayName: 'ZUSTUDY Student',
        onboardingDisplayName: onboardingProfile.displayName,
        onboardingFullName: onboardingProfile.fullName,
        authFullName: sanitized.fullName,
      });
      expect(resolved).toBe('Ritik Kumar');
      expect(resolved).not.toBe('ZUSTUDY Student');
    });

    it('never overwrites a manually updated profile name with stale signup metadata', async () => {
      seedLocalProfileIdentityIfEmpty('Ritik Kumar');
      await useOnboardingStore.getState().load();
      await useGamificationStore.getState().hydrateAndSync();

      // User manually updates their display name in Profile settings
      await useGamificationStore.getState().updatePersonalizationProfile({
        displayName: 'Ritik Sharma',
      });

      // Subsequent session restore / login with original signup metadata must NOT overwrite the edited name
      seedLocalProfileIdentityIfEmpty('Ritik Kumar');
      await useOnboardingStore.getState().load();
      await useGamificationStore.getState().hydrateAndSync();

      expect(useGamificationStore.getState().profile.displayName).toBe(
        'Ritik Sharma',
      );
      expect(useOnboardingStore.getState().profile.displayName).toBe(
        'Ritik Sharma',
      );
    });

    it('removes "Cloud Account" label and never shows "Exit Demo mode" or demo email', async () => {
      // 1. Authenticated user state
      useAuthStore.setState({
        status: 'authenticated',
        workspaceMode: 'cloud_authenticated',
        isInitialized: true,
        user: {
          id: 'user-auth-101',
          email: 'ananya@example.com',
          fullName: 'Ananya Verma',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: '2026-11-08T00:00:00.000Z',
          lastSignInAt: '2026-11-08T00:00:00.000Z',
        },
      });

      const { unmount } = render(
        <MemoryRouter>
          <ProfileMenu />
        </MemoryRouter>,
      );

      const trigger = screen.getByTestId('header-profile-menu-trigger');
      fireEvent.keyDown(trigger, { key: 'Enter' });

      expect(await screen.findByTestId('profile-menu-display-name')).toHaveTextContent(
        'Ananya Verma',
      );
      expect(screen.getByTestId('profile-menu-email')).toHaveTextContent(
        'ananya@example.com',
      );
      expect(screen.queryByText(/Cloud Account/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Cloud Verified Account/i)).not.toBeInTheDocument();

      const signOutItem = screen.getByTestId('profile-menu-signout-item');
      expect(signOutItem).toHaveTextContent('Sign Out');
      expect(signOutItem).not.toHaveTextContent(/Exit Demo mode/i);

      unmount();

      // 2. Non-authenticated state never shows Exit Demo mode or demo@zustudy.app
      useAuthStore.getState().enterLocalWorkspace();
      render(
        <MemoryRouter>
          <ProfileMenu />
        </MemoryRouter>,
      );

      fireEvent.keyDown(screen.getByTestId('header-profile-menu-trigger'), {
        key: 'Enter',
      });
      const fallbackSignOutItem = await screen.findByTestId('profile-menu-signout-item');
      expect(fallbackSignOutItem).toHaveTextContent('Sign Out');
      expect(fallbackSignOutItem).not.toHaveTextContent(/Exit Demo mode/i);
      expect(screen.queryByText('demo@zustudy.app')).not.toBeInTheDocument();
    });
  });

  describe('2. Logo Subtitle Cleanup & Standard LanguageSelector in Onboarding', () => {
    it('does not display "Your study space" or "Personal Study Setup" beside the ZUSTUDY logo', async () => {
      const { unmount } = render(
        <MemoryRouter>
          <BrandLogo />
        </MemoryRouter>,
      );
      expect(screen.queryByText(/Your study space/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Personal Study Setup/i)).not.toBeInTheDocument();
      unmount();

      renderRoute('/onboarding');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Where are you in your studies?',
        }),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Personal Study Setup/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Your study space/i)).not.toBeInTheDocument();
    });

    it('renders the shared LanguageSelector dropdown in OnboardingProgressHeader and supports English, Hindi, and Hinglish', async () => {
      renderRoute('/onboarding');

      const langTrigger = await screen.findByRole('button', {
        name: /Interface language|Language/i,
      });
      expect(langTrigger).toBeInTheDocument();

      // Switch to Hinglish
      await useOnboardingStore.getState().setPreferredLanguage('hinglish');
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe(
        'hinglish',
      );
      expect(useOnboardingStore.getState().profile.preferredLanguage).toBe(
        'hinglish',
      );

      // Switch to Hindi
      await useOnboardingStore.getState().setPreferredLanguage('hi');
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hi');

      // Switch back to English
      await useOnboardingStore.getState().setPreferredLanguage('en');
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('en');
    });
  });

  describe('3. Academic Profile Completion Calculation, Circular Ring & Redesigned Card', () => {
    it('calculates 0% for an empty default profile, accurate partial percentages with conditional education rules, and 100% when completed', () => {
      const emptyProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
      const emptySummary = calculateAcademicProfileCompletion(emptyProfile, []);
      expect(emptySummary.percent).toBe(0);
      expect(emptySummary.motivationalBand).toBe('0_24');
      expect(emptySummary.nextIncompleteStepId).toBe('welcome');

      // Add identity (15%) + examinations (20%) = 35%
      const partialProfile = {
        ...emptyProfile,
        fullName: 'Ritik Kumar',
        displayName: 'Ritik',
        examinations: [
          {
            id: 'exam-1',
            examKey: 'ssc_cgl',
            name: 'SSC CGL',
            category: 'ssc' as const,
          },
        ],
      };
      const partial35 = calculateAcademicProfileCompletion(partialProfile, [
        'welcome',
        'examinations',
      ]);
      expect(partial35.percent).toBe(35);
      expect(partial35.motivationalBand).toBe('25_49');
      expect(partial35.nextIncompleteStepId).toBe('education');

      // College student without collegeName/degree should NOT get education points
      const incompleteCollege = {
        ...partialProfile,
        education: {
          ...partialProfile.education,
          type: 'college' as const,
          collegeName: '',
          degree: '',
        },
      };
      expect(
        calculateAcademicProfileCompletion(incompleteCollege, [
          'welcome',
          'examinations',
          'education',
        ]).percent,
      ).toBe(35);

      // Full-time aspirant requires no extra institution fields (35% + 15% = 50%)
      const aspirantProfile = {
        ...partialProfile,
        education: {
          ...partialProfile.education,
          type: 'aspirant' as const,
        },
      };
      const partial50 = calculateAcademicProfileCompletion(aspirantProfile, [
        'welcome',
        'examinations',
        'education',
      ]);
      expect(partial50.percent).toBe(50);
      expect(partial50.motivationalBand).toBe('50_74');
      expect(partial50.nextIncompleteStepId).toBe('subjects');

      // Add subjects (50% + 20% = 70%) and availability (70% + 15% = 85%)
      const withSubjectsAndAvailability = {
        ...aspirantProfile,
        subjects: [
          {
            id: 'sub-1',
            subjectKey: 'quant',
            name: 'Quantitative Aptitude',
            category: 'competitive' as const,
            iconKey: 'calculator',
            colorKey: 'sky' as const,
            priority: 'high' as const,
            difficulty: 'medium' as const,
            examIds: [],
            isCustom: false,
          },
        ],
      };
      const partial85 = calculateAcademicProfileCompletion(
        withSubjectsAndAvailability,
        ['welcome', 'examinations', 'education', 'subjects', 'availability'],
      );
      expect(partial85.percent).toBe(85);
      expect(partial85.motivationalBand).toBe('75_99');
      expect(partial85.nextIncompleteStepId).toBe('preferences');

      // Complete all 6 weighted categories = 100%
      const full100 = calculateAcademicProfileCompletion(
        {
          ...withSubjectsAndAvailability,
          onboardingCompleted: true,
        },
        [
          'welcome',
          'examinations',
          'education',
          'subjects',
          'availability',
          'preferences',
          'goals',
        ],
      );
      expect(full100.percent).toBe(100);
      expect(full100.isComplete).toBe(true);
      expect(full100.motivationalBand).toBe('100');
      expect(full100.nextIncompleteStepId).toBeNull();
    });

    it('renders ProfileCompletionAvatar with circular SVG progress ring, accessible label, and dynamic updates', () => {
      const avatarConfig = createDefaultAvatarConfig();
      const { rerender } = render(
        <ProfileCompletionAvatar
          config={avatarConfig}
          completionPercent={35}
          size="md"
          showBadge
        />,
      );

      const avatarContainer = screen.getByTestId('profile-completion-avatar');
      expect(avatarContainer).toHaveAttribute('aria-label', 'Profile 35% complete');
      expect(avatarContainer).toHaveAttribute('data-completion-percent', '35');
      expect(screen.getByTestId('profile-completion-ring')).toBeInTheDocument();
      expect(screen.getByTestId('profile-completion-badge')).toHaveTextContent(
        '35%',
      );

      rerender(
        <ProfileCompletionAvatar
          config={avatarConfig}
          completionPercent={100}
          size="md"
          showBadge
        />,
      );
      expect(avatarContainer).toHaveAttribute(
        'aria-label',
        'Profile 100% complete',
      );
      expect(screen.getByTestId('profile-completion-badge')).toHaveTextContent(
        '100%',
      );
    });

    it('renders AcademicProfileCompletionCard for incomplete profiles and hides it completely when profile is completed', () => {
      const baseProfile = {
        ...createDefaultOnboardingProfile(DEMO_USER_ID),
        fullName: 'Ritik Kumar',
        displayName: 'Ritik',
      };

      const { unmount } = render(
        <MemoryRouter>
          <AcademicProfileCompletionCard
            profile={baseProfile}
            completedSteps={['welcome']}
            userId="student-test-1"
          />
        </MemoryRouter>,
      );

      const card = screen.getByTestId('academic-profile-completion-card');
      expect(card).toHaveAttribute('data-completion-percent', '15');
      expect(
        screen.getByTestId('academic-profile-illustration'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('profile-completion-motivational-message'),
      ).toHaveTextContent("Let's get your study profile started.");
      expect(
        screen.getByTestId('profile-completion-next-step'),
      ).toHaveTextContent('Add your target examination');

      // Ensure no duplicate percentage text like "15% profile setup completed 15%" inside the progress bar label row
      expect(card.textContent).not.toMatch(
        /15%\s*profile setup completed\s*15%/i,
      );
      unmount();

      // Completed profile with hideWhenComplete must never render the 100% completion box
      const completedProfile = {
        ...baseProfile,
        examinations: [
          {
            id: 'e1',
            examKey: 'ssc_cgl',
            name: 'SSC CGL',
            category: 'ssc' as const,
          },
        ],
        subjects: [
          {
            id: 's1',
            subjectKey: 'quant',
            name: 'Quant',
            category: 'competitive' as const,
            iconKey: 'calculator',
            colorKey: 'sky' as const,
            priority: 'high' as const,
            difficulty: 'medium' as const,
            examIds: [],
            isCustom: false,
          },
        ],
        onboardingCompleted: true,
      };

      render(
        <MemoryRouter>
          <AcademicProfileCompletionCard
            profile={completedProfile}
            userId="student-test-1"
            hideWhenComplete
          />
        </MemoryRouter>,
      );

      expect(
        screen.queryByTestId('academic-profile-completion-card'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('profile-completion-celebration-badge'),
      ).not.toBeInTheDocument();
    });
  });

  describe('4. Navigation Refinement (Left Sidebar & DP ProfileMenu) & Full-Sidebar Scrolling', () => {
    it('removes Dashboard, Profile, and Settings from left sidebar and renders My Profile, Dashboard, Settings, Help & Support, and Sign Out in ProfileMenu', async () => {
      const allSidebarAndMobileMoreRoutes = [
        ...primaryNavItems,
        ...secondaryNavItems,
        ...footerNavItems,
        ...mobileMoreNavItems,
      ].map((item) => item.route);

      expect(allSidebarAndMobileMoreRoutes).not.toContain(ROUTES.dashboard);
      expect(allSidebarAndMobileMoreRoutes).not.toContain(ROUTES.profile);
      expect(allSidebarAndMobileMoreRoutes).not.toContain(ROUTES.settings);
      expect(primaryNavItems[0]?.route).toBe(ROUTES.subjects);
      const revisionIdx = secondaryNavItems.findIndex((i) => i.route === ROUTES.revision);
      const missionsIdx = secondaryNavItems.findIndex((i) => i.route === ROUTES.missions);
      expect(revisionIdx).toBeGreaterThanOrEqual(0);
      expect(missionsIdx).toBe(revisionIdx + 1);
      expect(footerNavItems.map((i) => i.route)).toContain(ROUTES.appHelp);

      // Verify right DP dropdown contains strictly My Profile, Dashboard, Settings, Help & Support, and Sign Out
      render(
        <MemoryRouter>
          <ProfileMenu />
        </MemoryRouter>,
      );
      fireEvent.keyDown(screen.getByTestId('header-profile-menu-trigger'), {
        key: 'Enter',
      });
      expect(
        await screen.findByTestId('profile-menu-my-profile-item'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('profile-menu-dashboard-item'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('profile-menu-settings-item'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('profile-menu-help-item'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('profile-menu-signout-item'),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/Academy Profile/i),
      ).not.toBeInTheDocument();
    });

    it('renders AppSidebar with a single coherent scrollable navigation container starting with Subjects', () => {
      render(
        <MemoryRouter>
          <TooltipProvider>
            <AppSidebar />
          </TooltipProvider>
        </MemoryRouter>,
      );

      const sidebar = screen.getByTestId('app-sidebar');
      const scrollContainer = screen.getByTestId('sidebar-scroll-container');

      expect(sidebar).toContainElement(scrollContainer);
      expect(scrollContainer.className).toContain('overflow-y-auto');
      expect(scrollContainer.className).toContain('sidebar-scrollbar');

      // Primary, secondary, and bottom Help links reside inside the same scroll container without Dashboard or Profile
      expect(scrollContainer).toHaveTextContent('Subjects');
      expect(scrollContainer).toHaveTextContent('Study Planner');
      expect(scrollContainer).toHaveTextContent('Help');
      expect(scrollContainer).not.toHaveTextContent('Dashboard');
      expect(scrollContainer).not.toHaveTextContent('Profile');
      expect(scrollContainer).not.toHaveTextContent('Settings');
    });
  });
});
