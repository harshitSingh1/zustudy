import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderRoute } from './renderRoute';

vi.mock('@/features/auth/services/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/auth/services/session')>()),
  getCurrentSession: () => null,
}));

describe('session guard', () => {
  it('redirects signed-out visitors from application routes to login', async () => {
    renderRoute('/app/dashboard');
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back to your study space.' })).toBeInTheDocument();
  });
});
