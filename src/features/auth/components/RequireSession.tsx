import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Outlet } from 'react-router-dom';
import { FirstLoginLanguageGuide } from '@/features/onboarding/components/FirstLoginLanguageGuide';

export function RequireSession() {
  return <ProtectedRoute><FirstLoginLanguageGuide><Outlet /></FirstLoginLanguageGuide></ProtectedRoute>;
}
