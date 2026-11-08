# ZUSTUDY Authentication Architecture

## 1. Overview
ZUSTUDY uses a layered, local-first compatible authentication architecture built on top of `@supabase/supabase-js`. It supports email/password authentication, 6-digit email OTP verification, Google OAuth 2.0, and password recovery while preserving offline access for local-only student workspaces.

## 2. Core Modules
- **`src/lib/supabase/client.ts`**: Singleton Supabase client instance (`getSupabaseClient()`), configured with `persistSession: true`, `autoRefreshToken: true`, and `detectSessionInUrl: true`.
- **`src/services/auth/authErrors.ts`**: Translates Supabase Auth and PostgREST error payloads into safe domain errors (`AuthServiceError`) without exposing raw JWTs, stack traces, or account-enumeration details.
- **`src/services/auth/authService.ts`**: Centralized service providing:
  - `signUpWithEmail`
  - `signInWithPassword`
  - `signInWithEmailOtp`
  - `signInWithGoogle`
  - `verifyEmailOtp`
  - `resendVerificationOtp`
  - `requestPasswordRecovery`
  - `updatePassword`
  - `restoreSession`
  - `signOut`
  - `ensureAuthenticatedProfile`
  - `requestAccountDeletion`
- **`src/services/auth/authSessionManager.ts`**: Singleton `onAuthStateChange` subscription manager that deduplicates listeners across React component mounts and coordinates account-switch transitions with `syncEngine`.
- **`src/store/useAuthStore.ts` & `src/hooks/useAuth.ts`**: Reactive Zustand store exposing sanitized `AuthenticatedUserSummary` state, `status`, and `workspaceMode` (`local_only`, `cloud_authenticated`, `cloud_offline`, `session_expired`).
- **`src/components/auth/ProtectedRoute.tsx` & `GuestRoute.tsx`**: Route guards enforcing safe internal redirect paths (`validateInternalRedirectPath`) and flicker-free session restoration.
