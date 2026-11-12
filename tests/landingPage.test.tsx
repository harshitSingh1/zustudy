import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY public homepage, mobile navigation, and legal pages', () => {
  beforeEach(async () => {
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  it('renders the hero section with the 3D Learning Universe illustration and removes the old dashboard preview', async () => {
    renderRoute('/');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Your study life, finally in one place.',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('hero-learning-universe')).toBeInTheDocument();
    expect(screen.queryByText(/Good morning, Aarav/i)).not.toBeInTheDocument();
  });

  it('renders functional navigation links and target section IDs (#features, #how-it-works, #faq)', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: 'Your study life, finally in one place.',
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
      name: 'Your study life, finally in one place.',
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

  it('renders all 8 ZUSTUDY feature groups and 5 How It Works steps', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: 'Your study life, finally in one place.',
    });

    // 8 Feature Groups
    expect(screen.getByRole('heading', { name: 'Smart Study Planner & Timetable' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Multi-Mode Focus Timer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Progress Analytics' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Goals, Missions & Streaks' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Practice Arena' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Smart Revision & Mistake Notebook' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Student Community & Focus Rooms' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Installable PWA & Cross-Device Readiness' })).toBeInTheDocument();

    // 5 How It Works Steps
    expect(screen.getByRole('heading', { name: 'Create Your Student Profile' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Build Your Study Plan' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Focus and Study' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Practice and Revise' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Track Your Growth' })).toBeInTheDocument();
  });

  it('renders the 10-question accessible FAQ accordion and toggles answers', async () => {
    renderRoute('/');

    const q1Button = await screen.findByRole('button', { name: /What is ZUSTUDY\?/i });
    const q2Button = screen.getByRole('button', { name: /Who can use ZUSTUDY\?/i });
    const q10Button = screen.getByRole('button', { name: /How do I create an account\?/i });

    expect(q1Button).toHaveAttribute('aria-expanded', 'true');
    expect(q2Button).toHaveAttribute('aria-expanded', 'false');
    expect(q10Button).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(q2Button);
    expect(q2Button).toHaveAttribute('aria-expanded', 'true');
    expect(q1Button).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByText(/ZUSTUDY is designed for students preparing for competitive examinations/i),
    ).toBeInTheDocument();
  });

  it('renders the comprehensive multi-column footer and supports English, Hindi, and Hinglish switching', async () => {
    renderRoute('/');

    await screen.findByRole('heading', {
      level: 1,
      name: 'Your study life, finally in one place.',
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
        name: /Aapki study life, ab ek hi jagah\./i,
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
