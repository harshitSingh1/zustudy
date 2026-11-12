import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';

describe('routing', () => {
  it('renders the root route', async () => {
    renderRoute('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Your study life, finally in one place.' })).toBeInTheDocument();
  });

  it('resolves an application route', async () => {
    renderRoute('/app/timetable/week');
    expect(await screen.findByRole('heading', { level: 1, name: 'My Study Plan' })).toBeInTheDocument();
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
  });

  it('shows the 404 page for unknown application routes', async () => {
    renderRoute('/app/does-not-exist');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});
