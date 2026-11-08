import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export function RequireSession() {
  return <ProtectedRoute />;
}
