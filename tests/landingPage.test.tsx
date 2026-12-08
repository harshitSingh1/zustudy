import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY public homepage, mobile navigation, and legal pages', () => {
  beforeEach(async () => {
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    useAuthStore.setState({
      status: 'unauthenticated',
      workspaceMode: 'local_only',
      isInitialized: true,
      user: null,
    });
  });

  it('renders the hero section with the Connected Study Workspace and routes Practice Questions and Build Study Plan based on auth state', async () => {
    renderRoute('/');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Make every\s+study hour count\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('hero-learning-universe')).toBeInTheDocument();
    expect(screen.queryByText(/Good morning, Aarav/i)).not.toBeInTheDocument();

    // Logged out: both hero CTAs link to /signup
    const practiceLink = screen.getByRole('link', { name: /Practice Questions/i });
    const buildPlanLink = screen.getByRole('link', { name: /Build Study Plan/i });
    expect(practiceLink).toHaveAttribute('href', '/signup');
    expect(buildPlanLink).toHaveAttribute('href', '/signup');

    // Logged in: Practice Questions -> /app/subjects, Build Study Plan -> /app/planner
    act(() => {
      useAuthStore.setState({
        status: 'authenticated',
        workspaceMode: 'cloud_authenticated',
        isInitialized: true,
        user: {
          id: 'usr-hero-cta-1',
          email: 'student@zustudy.com',
          fullName: 'Harshit Singh',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
          createdAt: new Date().toISOString(),
          lastSignInAt: new Date().toISOString(),
        },
      });
    });

    expect(screen.getByRole('link', { name: /Practice Questions/i })).toHaveAttribute(
      'href',
      '/app/subjects',
    );
    expect(screen.getByRole('link', { name: /Build Study Plan/i })).toHaveAttribute(
      'href',
      '/app/planner',
    );
  });

  it('renders functional navigation links and target section IDs (#features, #how-it-works, #faq)', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: /Make every\s+study hour count\./i,
    });

    expect(document.getElementById('features')).toBeInTheDocument();
    expect(document.getElementById('how-it-works')).toBeInTheDocument();
    expect(document.getElementById('faq')).toBeInTheDocument();

    const featuresLinks = screen.getAllByRole('link', { name: 'Features' });
    expect(featuresLinks.some((link) => link.getAttribute('href') === '#features')).toBe(true);

    const howItWorksLinks = screen.getAllByRole('link', { name: 'How it works' });
    expect(howItWorksLinks.some((link) => link.getAttribute('href') === '#how-it-works')).toBe(true);

    const faqLinks = screen.getAllByRole('link', { name: 'FAQ' });
    expect(faqLinks.some((link) => link.getAttribute('href') === '#faq')).toBe(true);
  });

  it('opens and closes the mobile navigation dropdown cleanly on button click, link selection, and Escape key', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: /Make every\s+study hour count\./i,
    });

    const menuButton = screen.getByTestId('landing-mobile-menu-trigger');
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('landing-mobile-menu-panel')).not.toBeInTheDocument();

    // Open mobile menu
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByTestId('landing-mobile-menu-panel');
    expect(panel).toBeInTheDocument();

    // Press Escape to close
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('landing-mobile-menu-panel')).not.toBeInTheDocument();

    // Reopen and click a section link inside the mobile menu panel to close automatically
    fireEvent.click(menuButton);
    const reopenedPanel = screen.getByTestId('landing-mobile-menu-panel');
    expect(reopenedPanel).toBeInTheDocument();
    const mobileFeaturesLink = within(reopenedPanel).getByRole('link', { name: 'Features' });
    fireEvent.click(mobileFeaturesLink);
    expect(screen.queryByTestId('landing-mobile-menu-panel')).not.toBeInTheDocument();
  });

  it('renders the interactive 4-stage study day rhythm and all 5 connected product chapters', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: /Make every\s+study hour count\./i,
    });

    // Section 1: 4-Stage Rhythm Timeline
    expect(
      screen.getByRole('heading', { name: 'A little structure changes the whole day.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'A plan takes shape around your real hours.' }),
    ).toBeInTheDocument();

    // Switch stage in the rhythm timeline to Focus
    const focusStageTab = screen.getByRole('tab', { name: /02\s*Focus/i });
    fireEvent.click(focusStageTab);
    expect(
      screen.getByRole('heading', { name: 'Attention moves to one subject at a time.' }),
    ).toBeInTheDocument();

    // Sections 2-6: 5 Product Chapters
    expect(
      screen.getByRole('heading', { name: 'Know what deserves your attention.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Move beyond opening a chapter.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Find your flow. Stay with it.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Every attempt moves you forward.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Your effort should never disappear.' }),
    ).toBeInTheDocument();
  });

  it('renders the 10-question accessible FAQ accordion and toggles answers', async () => {
    renderRoute('/');

    const q1Button = await screen.findByRole('button', { name: /What is ZUSTUDY\?/i });
    const q2Button = screen.getByRole('button', { name: /Who is ZUSTUDY designed for\?/i });
    const q10Button = screen.getByRole('button', { name: /How do I start my study plan\?/i });

    expect(q1Button).toHaveAttribute('aria-expanded', 'true');
    expect(q2Button).toHaveAttribute('aria-expanded', 'false');
    expect(q10Button).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(q2Button);
    expect(q2Button).toHaveAttribute('aria-expanded', 'true');
    expect(q1Button).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByText(/ZUSTUDY is built for students preparing for competitive examinations/i),
    ).toBeInTheDocument();
  });

  it('renders the comprehensive multi-column footer and supports English, Hindi, and Hinglish switching', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: /Make every\s+study hour count\./i,
    });

    // Footer links
    expect(screen.getByRole('link', { name: 'Study Planner' })).toHaveAttribute('href', '/app/planner');
    expect(screen.getByRole('link', { name: 'Focus Timer' })).toHaveAttribute('href', '/app/focus');
    expect(screen.getByRole('link', { name: 'Help Centre' })).toHaveAttribute('href', '/help');
    expect(screen.getAllByRole('link', { name: 'Privacy Policy' })[0]).toHaveAttribute('href', '/privacy');
    expect(screen.getAllByRole('link', { name: 'Terms of Service' })[0]).toHaveAttribute('href', '/terms');

    // Language selector icon button is rendered in the navbar
    const languageButtons = screen.getAllByRole('button', { name: /Language/i });
    expect(languageButtons.length).toBeGreaterThanOrEqual(1);

    // Switch to Hinglish
    await usePreferenceStore.getState().setInterfaceLanguage('hinglish');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Har study hour ko\s+meaningful banayein\./i,
      }),
    ).toBeInTheDocument();
  });

  it('renders Privacy Policy and Terms of Service pages at /privacy and /terms', async () => {
    renderRoute('/privacy');
    expect(await screen.findByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();

    renderRoute('/terms');
    expect(await screen.findByRole('heading', { level: 1, name: 'Terms of Service' })).toBeInTheDocument();
  });
});
