import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/lib/constants/routes';
import { getCurrentSession } from '@/features/auth/services/session';

export function RequireSession() {
  const location = useLocation();

  if (!getCurrentSession()) {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
