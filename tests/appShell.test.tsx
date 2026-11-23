import { screen } from '@testing-library/react';
import { ROUTES } from '@/lib/constants/routes';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';
import { useTourStore } from '@/store/useTourStore';

describe('application shell', () => {
  beforeEach(() => {
    // Route-rendering tests share a Zustand tour store. An open tour left by
    // another test can navigate the next test's router to its old step route.
    // Close only the UI overlay; do not reset persisted user tour progress.
    useTourStore.setState({
      isOverlayOpen: false,
      isTourOverlayOpen: false,
      isManualReplay: false,
    });
  });

  it('renders the sidebar with primary navigation links', async () => {
    renderRoute('/app/dashboard');

    // Sidebar landmarks
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();

    // Primary nav items should be present as links
    const dashboardLinks = screen.getAllByRole('link', { name: /Dashboard/i });
    expect(dashboardLinks.length).toBeGreaterThanOrEqual(1);

    // Nav labels are translated and may use Study Plan rather than Timetable.
    // Verify the actual destination, not a previous copywriting choice.
    const timetableLinks = screen.getAllByRole('link').filter(
      (link) => link.getAttribute('href') === ROUTES.timetable,
    );
    expect(timetableLinks.length).toBeGreaterThanOrEqual(1);
  });

  it('marks the active navigation item with aria-current', async () => {
    renderRoute('/app/timetable/week');

    await screen.findByTestId('timetable-heading-badge');
    const links = screen.getAllByRole('link').filter(
      (link) => link.getAttribute('href') === ROUTES.timetable,
    );
    const active = links.filter((link) => link.getAttribute('aria-current') === 'page');
    expect(active.length).toBeGreaterThanOrEqual(1);
  });

  it('activates the LEAGUE parent for child routes', async () => {
    renderRoute('/app/practice/physics');

    const links = await screen.findAllByRole('link', { name: /LEAGUE/i });
    const active = links.filter((link) => link.getAttribute('aria-current') === 'page');
    expect(active.length).toBeGreaterThanOrEqual(1);
  });

  it('activates the Subjects parent for subject detail routes', async () => {
    renderRoute('/app/subjects/physics-101');

    const links = await screen.findAllByRole('link', { name: /Subjects/i });
    const active = links.filter((link) => link.getAttribute('aria-current') === 'page');
    expect(active.length).toBeGreaterThanOrEqual(1);
  });

  it('renders the profile menu with demo name', async () => {
    renderRoute('/app/dashboard');

    // Profile menu trigger button
    const profileButton = await screen.findByRole('button', { name: /Profile menu/i });
    expect(profileButton).toBeInTheDocument();
  });

  it('renders the language selector', async () => {
    renderRoute('/app/dashboard');

    const langButton = await screen.findByRole('button', { name: /Language/i });
    expect(langButton).toBeInTheDocument();
  });

  it('renders the notifications button', async () => {
    renderRoute('/app/dashboard');

    const notifButton = await screen.findByRole('button', { name: /Notifications/i });
    expect(notifButton).toBeInTheDocument();
  });

  it('renders the more menu button on mobile', async () => {
    renderRoute('/app/dashboard');

    const moreButton = await screen.findByRole('button', { name: /More menu/i });
    expect(moreButton).toBeInTheDocument();
  });

  it('shows breadcrumbs for non-dashboard routes', async () => {
    renderRoute('/app/practice');

    // The breadcrumb should show "Home" then "Practice"
    const homeLink = await screen.findByRole('link', { name: 'Home' });
    expect(homeLink).toBeInTheDocument();
  });

  it('does not show a Home breadcrumb on the dashboard itself', async () => {
    renderRoute('/app/dashboard');

    // Wait for Dashboard before asserting the breadcrumb. Earlier tests can
    // finish while the route is still rendering asynchronous content.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dashboard' }),
    ).toBeInTheDocument();
    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumb.querySelector('a[href="/app/dashboard"]')).toBeNull();
  });

  it('preserves the landing page at root route', async () => {
    renderRoute('/');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it(
    'renders public and authenticated navigation cleanly across all target viewport widths (320px to 1440px)',
    async () => {
      const viewportWidths = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440];

      const { unmount: unmountPublic } = renderRoute('/');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: /.+/,
        }),
      ).toBeInTheDocument();

      for (const width of viewportWidths) {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: width,
        });
        window.dispatchEvent(new Event('resize'));
        expect(screen.getByTestId('landing-mobile-menu-trigger')).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: 'Features' }).length).toBeGreaterThanOrEqual(1);
      }
      unmountPublic();

      const { unmount: unmountApp } = renderRoute('/app/practice');
      expect(await screen.findByRole('link', { name: 'Home' })).toBeInTheDocument();

      for (const width of viewportWidths) {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: width,
        });
        window.dispatchEvent(new Event('resize'));
        expect(screen.getByRole('button', { name: /Notifications/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Profile menu/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /More menu/i })).toBeInTheDocument();
      }
      unmountApp();
    },
    20000,
  );
});
