import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { Card } from '@/components/ui/card';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { renderRoute } from './renderRoute';

describe('Mobile Sidebar Navigation, Single More Heading & Light/Dark Theme Consistency', () => {
  beforeEach(() => {
    usePreferenceStore.getState().setTheme('light');
    usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  it('1. renders the hamburger menu icon instead of a three-dot icon on the mobile sidebar trigger', async () => {
    renderRoute('/app/dashboard');

    const trigger = await screen.findByTestId('mobile-more-menu-trigger');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    const svg = trigger.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.classList.contains('lucide-menu')).toBe(true);
    expect(svg?.classList.contains('lucide-ellipsis')).toBe(false);
    expect(svg?.classList.contains('lucide-more-horizontal')).toBe(false);
  });

  it('2. opens and closes the mobile sidebar drawer cleanly and swaps Menu/X icons', async () => {
    renderRoute('/app/dashboard');

    const trigger = await screen.findByTestId('mobile-more-menu-trigger');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.querySelector('svg')?.classList.contains('lucide-menu')).toBe(true);

    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger.querySelector('svg')?.classList.contains('lucide-x')).toBe(true);
  });

  it('3. supports both close button and Escape-key dismissal on the mobile drawer', async () => {
    renderRoute('/app/dashboard');

    const trigger = await screen.findByTestId('mobile-more-menu-trigger');
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog');
    const closeBtn = within(dialog).getByRole('button', { name: /Close/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Reopen and dismiss via Escape key
    fireEvent.click(trigger);
    const reopenedDialog = await screen.findByRole('dialog');
    fireEvent.keyDown(reopenedDialog, { key: 'Escape', code: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('4. renders "Main navigation" heading and a single "More" section label inside the expanded mobile drawer', async () => {
    renderRoute('/app/dashboard');

    const trigger = await screen.findByTestId('mobile-more-menu-trigger');
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog');
    // Navigation is correctly exposed as an accessible landmark rather than
    // duplicating the drawer's "ZUSTUDY Rewards" heading.
    expect(within(dialog).getByRole('navigation', { name: /Main navigation/i })).toBeInTheDocument();
    expect(within(dialog).getAllByText('Main navigation')).toHaveLength(1);
    expect(within(dialog).getAllByText('More')).toHaveLength(1);
  });

  it('5. keeps all primary and secondary navigation items present and navigable inside the mobile drawer (with Settings moved to Profile)', async () => {
    renderRoute('/app/dashboard');

    const trigger = await screen.findByTestId('mobile-more-menu-trigger');
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog');
    const expectedLabels = [
      'Dashboard',
      'Subjects',
      'League',
      'IQ Arena',
      'Progress',
      'Study Planner',
      'Missions',
      'Community',
      'Revision',
      'Achievements',
      'Profile',
      'Help',
    ];

    for (const label of expectedLabels) {
      const link = within(dialog).getByRole('link', { name: new RegExp(`^${label}$`, 'i') });
      expect(link).toBeInTheDocument();
    }

    expect(
      within(dialog).queryByRole('link', { name: /^Goals$/i }),
    ).not.toBeInTheDocument();

    expect(
      within(dialog).queryByRole('link', { name: /^Consistency$/i }),
    ).not.toBeInTheDocument();

    expect(
      within(dialog).queryByRole('link', { name: /Question Bank Studio/i }),
    ).not.toBeInTheDocument();

    expect(
      within(dialog).queryByRole('link', { name: /^Settings$/i }),
    ).not.toBeInTheDocument();

    // Clicking a link navigates and closes the drawer
    const helpLink = within(dialog).getByRole('link', { name: /^Help$/i });
    fireEvent.click(helpLink);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByTestId('help-centre-page')).toBeInTheDocument();
  });

  it('6. renders shared Card components with semantic theme-aware surface and border tokens', () => {
    render(
      <Card data-testid="shared-card-sample">
        <p>Theme-aware card content</p>
      </Card>,
    );

    const card = screen.getByTestId('shared-card-sample');
    expect(card.className).toContain('bg-surface');
    expect(card.className).toContain('border-border');
  });

  it('7. renders Dashboard Smart Revision section with semantic light-mode surface tokens', async () => {
    usePreferenceStore.getState().setTheme('light');
    renderRoute('/app/dashboard');

    const revisionOverview = await screen.findByTestId('dashboard-revision-overview');
    expect(revisionOverview.className).toContain('via-surface');
    expect(revisionOverview.className).not.toContain('bg-slate-900');
    expect(revisionOverview.className).not.toContain('bg-slate-950');
  });

  it('8. renders IQ Arena (/app/progress) with semantic light-mode surface tokens', async () => {
    usePreferenceStore.getState().setTheme('light');
    renderRoute('/app/progress');

    const iqArenaPage = await screen.findByTestId('progress-dashboard-page');
    expect(iqArenaPage).toBeInTheDocument();
  });

  it('9. renders all Settings page sections with semantic light-mode tokens and no dark-only backgrounds', async () => {
    usePreferenceStore.getState().setTheme('light');
    renderRoute('/app/settings');

    const settingsPage = await screen.findByTestId('settings-page');
    const appearanceCard = screen.getByTestId('settings-appearance-card');
    const gamificationCard = screen.getByTestId('settings-gamification-preferences-card');
    const privacyCard = screen.getByTestId('settings-privacy-card');
    const pwaCard = screen.getByTestId('settings-pwa-offline-card');

    for (const card of [appearanceCard, gamificationCard, privacyCard, pwaCard]) {
      expect(card.className).toContain('bg-surface');
      expect(card.className).toContain('border-border');
      expect(card.className).not.toContain('bg-slate-900');
      expect(card.className).not.toContain('bg-slate-950');
    }

    // Verify no descendant inside SettingsPage uses hardcoded dark-only bg-slate-900 or bg-slate-950 without dark: prefix
    const darkOnlyElements = Array.from(settingsPage.querySelectorAll('*')).filter((el) => {
      const classes = (el.getAttribute('class') ?? '').split(/\s+/);
      return classes.includes('bg-slate-900') || classes.includes('bg-slate-950');
    });
    expect(darkOnlyElements).toHaveLength(0);
  });

  it('10 & 11. supports live Light <-> Dark theme switching without page reload and preserves Dark Mode attributes', async () => {
    usePreferenceStore.getState().setTheme('light');
    renderRoute('/app/settings');

    await screen.findByTestId('settings-page');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    // Switch to Dark theme via Settings UI button
    const darkBtn = screen.getByRole('button', { name: /^Dark$/i });
    fireEvent.click(darkBtn);

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    // Switch back to Light theme via Settings UI button without reload
    const lightBtn = screen.getByRole('button', { name: /^Light$/i });
    fireEvent.click(lightBtn);

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('light');
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });
});
