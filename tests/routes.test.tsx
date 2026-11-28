import { fireEvent, screen } from '@testing-library/react';
import { matchRoutes } from 'react-router-dom';
import { appRoutes } from '@/app/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useTourStore } from '@/store/useTourStore';
import { renderRoute } from './renderRoute';

describe('routing', () => {
  // A prior route can open the first-visit tour. ProductTourOverlay is meant
  // to navigate to its current step; that legitimately hijacks unrelated
  // route smoke tests unless its UI state is isolated between cases.
  beforeEach(() => {
    useTourStore.setState({
      isOverlayOpen: false,
      isTourOverlayOpen: false,
      isManualReplay: false,
    });
  });

  it('renders the root route', async () => {
    renderRoute('/');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('resolves an application route', async () => {
    renderRoute('/app/timetable/week');
    expect(await screen.findByTestId('timetable-heading-badge')).toBeInTheDocument();
  });

  it('redirects /app to the dashboard', async () => {
    renderRoute('/app');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('passes route parameters to placeholder pages', async () => {
    renderRoute('/app/subjects/physics-101');
    expect(await screen.findByText('physics-101')).toBeInTheDocument();
  });

  it('shows the 404 page for unknown routes', async () => {
    renderRoute('/does-not-exist');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    const star = screen.getByRole('button', { name: 'Collect the floating star' });
    fireEvent.click(star);
    expect(star).toBeDisabled();
    expect(screen.getByText('1/1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get help' })).toHaveAttribute('href', '/help');
  });

  it('shows the 404 page for unknown application routes', async () => {
    // First verify route configuration. If this fails, the bug is the
    // router definition. If it passes but rendering fails, investigate the
    // nested outlet/auth lifecycle instead.
    const matches = matchRoutes(appRoutes, '/app/does-not-exist');
    expect(matches?.at(-1)?.route.path).toBe('*');

    const { router } = renderRoute('/app/does-not-exist');
    // Route definition and rendered router state are separate: an effect may
    // navigate away after matchRoutes selected the nested wildcard route.
    expect(router.state.location.pathname).toBe('/app/does-not-exist');
    expect(router.state.matches.at(-1)?.route.path).toBe('*');
    // The AppLayout may mount its own heading before the child 404 route.
    // Wait for the actual fallback page rather than accepting the shell heading.
    expect(await screen.findByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
