import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { isNavItemActive, mobileBottomNavItems, mobileMoreNavItems } from '@/app/navigation';
import { resolveRouteMeta } from '@/app/route-metadata';
import { appRoutes } from '@/app/router';
import { resolveRouteTourKey } from '@/features/tour/tourSteps';
import { useTourStore } from '@/store/useTourStore';
import { renderRoute } from './renderRoute';

describe('student page URLs', () => {
  // A previous test's first-visit tour must not navigate the next router.
  beforeEach(() => {
    useTourStore.setState({ isOverlayOpen: false, isTourOverlayOpen: false, isManualReplay: false });
  });

  it.each([
    ['/app/league', 'League', 'practice-arena-page', 'practice_league'],
    ['/app/iq-arena', 'IQ Arena', 'progress-dashboard-page', 'iq_arena'],
    ['/app/progress', 'Progress', 'timetable-heading-badge', 'timetable'],
    ['/app/achievements', 'Achievements', 'achievements-collection-page', null],
  ] as const)('opens %s directly with the matching navigation and tour', async (path, label, page, tour) => {
    const { router } = renderRoute(path);
    expect(await screen.findByTestId(page)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(path);
    const links = screen.getAllByRole('link', { name: new RegExp(label, 'i') });
    expect(links.some(link => link.getAttribute('href') === path && link.getAttribute('aria-current') === 'page')).toBe(true);
    const active = mobileMoreNavItems.filter(item => isNavItemActive(path, item));
    expect(active.map(item => item.route)).toEqual([path]);
    expect(resolveRouteMeta(path)?.titleKey).toBe(active[0].labelKey);
    if (label !== 'Achievements') {
      expect(mobileBottomNavItems.find(item => item.labelKey === active[0].labelKey)?.route).toBe(path);
    }
    expect(resolveRouteTourKey(path, false, true)).toBe(tour);
  });

  it.each([
    ['/app/practice', '/app/league'],
    ['/app/practice/session/quiz%201', '/app/league/session/quiz%201'],
    ['/app/practice/subject/physics/topic/light', '/app/league/subject/physics/topic/light'],
    ['/app/timetable', '/app/progress'],
    ['/app/timetable/week', '/app/progress/week'],
    ['/app/gamification', '/app/achievements'],
    ['/app/gamification/achievements', '/app/achievements'],
    ['/app/gamification/badges', '/app/achievements/badges'],
  ])('replaces %s without dropping the query or fragment', async (oldPath, path) => {
    // Isolate redirects from page effects such as resuming a saved quiz.
    const source = matchRoutes(appRoutes, oldPath)?.at(-1)?.route;
    const target = matchRoutes(appRoutes, path)?.at(-1)?.route;
    expect(target?.path).not.toBe('*');
    const router = createMemoryRouter([
      { path: source?.path, element: source?.element },
      { path: target?.path, element: <div /> },
    ], { initialEntries: [oldPath + '?highlight=a%20b#details'] });
    const view = render(<RouterProvider router={router} />);
    await waitFor(() => expect(router.state.location).toMatchObject({
      pathname: path, search: '?highlight=a%20b', hash: '#details',
    }));
    expect(router.state.historyAction).toBe('REPLACE');
    view.unmount();
    router.dispose();
  });
});
