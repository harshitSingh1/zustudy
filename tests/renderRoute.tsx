import { render } from '@testing-library/react';
import { afterEach } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { appRoutes } from '@/app/router';
import { useAuthStore } from '@/store/useAuthStore';
import { createDemoSessionStorage } from '@/features/auth/services/session';

// RTL unmounts rendered React trees, but memory routers also own their own
// subscriptions and pending navigations. Dispose each router after its test
// so late async work from a previous route cannot affect later assertions.
const activeTestRouters = new Set<ReturnType<typeof createMemoryRouter>>();

afterEach(() => {
  for (const router of activeTestRouters) {
    router.dispose();
  }
  activeTestRouters.clear();
});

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
  options: { session?: 'demo' | 'none' | 'authenticated' } = {},
) {
  if (options.session !== 'none' && (path === '/app' || path.startsWith('/app/') || path === '/onboarding')) {
    if (options.session !== 'authenticated') createDemoSessionStorage();
    // An explicitly authenticated route fixture must preserve its UUID owner.
    // Admin fixtures also provide a verified matching identity. The default
    // still uses a demo session for ordinary local-only workspace tests.
    const existingAuth = useAuthStore.getState();
    const preserveAuthenticatedIdentity =
      options.session === 'authenticated' &&
      existingAuth.status === 'authenticated' &&
      Boolean(existingAuth.user?.id);
    const preserveAdminIdentity =
      path.startsWith('/app/admin') &&
      existingAuth.status === 'authenticated' &&
      Boolean(existingAuth.user?.id);
    if (!preserveAuthenticatedIdentity && !preserveAdminIdentity) useAuthStore.setState({
      status: 'local_only',
      workspaceMode: 'local_only',
      isInitialized: true,
      user: null,
      isPasswordRecoveryMode: false,
    });
  }

  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });

  // Temporary test-only diagnostic: track unexpected navigation from Dashboard
  // to a preceding test's route. Remove after the redirect source is fixed.
  if (path === '/app/dashboard') {
    const initialPath = router.state.location.pathname;
    router.subscribe((state) => {
      if (state.location.pathname !== initialPath) {
        console.warn('[test-router] unexpected route transition', {
          requested: path,
          initial: initialPath,
          current: state.location.pathname,
          historyAction: state.historyAction,
          navigationState: state.navigation.state,
        });
        console.trace('[test-router] state transition stack');
      }
    });
  }

  activeTestRouters.add(router);
  const rendered = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...rendered, router };
}
