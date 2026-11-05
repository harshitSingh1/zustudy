import { DEMO_ACCESS_ENABLED, DEMO_USER_ID } from '@/lib/constants/app';
import type { DemoAuthSession } from '@/features/auth/types/session';

// Placeholder session: no real authentication yet. Replace with Supabase auth in a later phase.
export function getCurrentSession(): DemoAuthSession | null {
  return DEMO_ACCESS_ENABLED ? { userId: DEMO_USER_ID, mode: 'demo' } : null;
}
