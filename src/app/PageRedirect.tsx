import { Navigate, useLocation } from 'react-router-dom';

// Redirect saved links without losing encoded IDs, filters or notification highlights.
export function PageRedirect({ to, keepSubpath = false }: { to: string; keepSubpath?: boolean }) {
  const { pathname, search, hash, state } = useLocation();
  const suffix = keepSubpath ? pathname.replace(/^\/app\/[^/]+\/?/i, '') : '';
  return <Navigate replace state={state} to={{ pathname: suffix ? `${to}/${suffix}` : to, search, hash }} />;
}
