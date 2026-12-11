import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DashboardWelcomeBanner } from '@/features/dashboard/components/DashboardWelcomeBanner';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';
import type { DailyStudyOverview } from '@/types/domain';

vi.mock('@/components/profile/AcademicProfileCompletionCard', () => ({ AcademicProfileCompletionCard: () => null }));
vi.mock('@/components/common/ContextualHelpButton', () => ({ ContextualHelpButton: () => null }));
vi.mock('@/store/useAuthStore', () => ({ useAuthStore: (select: (s: unknown) => unknown) => select({ user: null }) }));
vi.mock('@/store/useGamificationStore', () => ({ useGamificationStore: (select: (s: unknown) => unknown) => select({ profile: { displayName: '' } }) }));
vi.mock('@/store/useOnboardingStore', () => ({ useOnboardingStore: (select: (s: unknown) => unknown) => select({ completedSteps: [] }) }));
vi.mock('@/store/usePreferenceStore', () => ({ usePreferenceStore: (select: (s: unknown) => unknown) => select({ preference: { interfaceLanguage: 'en' } }) }));

const overview = { dailyTargetMinutes: 420, actualStudyMinutes: 90, remainingTargetMinutes: 330, plannedStudyMinutes: 120, timerStudyMinutes: 60, manualStudyMinutes: 30, completionPercentage: 21 } as DailyStudyOverview;

describe('Dashboard welcome card', () => {
  it('matches the three-panel reference and opens goal review from the progress ring', () => {
    const profile = createDefaultOnboardingProfile('me');
    profile.displayName = 'Harshit';
    render(<MemoryRouter><DashboardWelcomeBanner profile={profile} overview={overview} /></MemoryRouter>);
    expect(screen.getByText(/1h 30m \/ 7h completed/)).toBeVisible();
    expect(screen.getByText('5h 30m left to reach your daily target')).toHaveClass('sr-only');
    expect(screen.getByText('Timed: 1h · Manual: 30m')).toHaveClass('sr-only');
    expect(screen.getByTestId('dashboard-welcome-artwork')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-hero-start-studying-btn')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /My Profile & Goals/ })).not.toBeInTheDocument();
    const review = screen.getByRole('button', { name: "Review Today's Goals" });
    expect(review).toBeVisible();
    fireEvent.click(review);
    expect(screen.getByRole('dialog')).toBeVisible();
  });
});
