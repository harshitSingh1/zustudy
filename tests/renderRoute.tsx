import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { appRoutes } from '@/app/router';
import { useAuthStore } from '@/store/useAuthStore';
import { createDemoSessionStorage } from '@/features/auth/services/session';

/**
 * Route-rendering tests for student workspace pages need an explicit demo
 * session. In configured development environments, a fresh Vitest worker has
 * no Supabase login and ProtectedRoute correctly redirects to /login.
 *
 * Keep this fixture inside the test helper: production routing and
 * authorization are never bypassed. Pass session: 'none' for redirect tests.
 */
export function renderRoute(
  path: string,
  options: { session?: 'demo' | 'none' } = {},
) {
  if (options.session !== 'none' && (path === '/app' || path.startsWith('/app/') || path === '/onboarding')) {
    createDemoSessionStorage();
    useAuthStore.setState({
      status: 'local_only',
      workspaceMode: 'local_only',
      isInitialized: true,
      user: null,
      isPasswordRecoveryMode: false,
    });
  }

  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  const rendered = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...rendered, router };
}
