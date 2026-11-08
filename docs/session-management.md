# Session Management & Lifecycle

## 1. Authentication State Machine
`useAuthStore` manages six explicit session states:
- `initializing`: Restoring session from Supabase on startup; protected routes render a non-flickering status screen.
- `unauthenticated`: No active cloud session; student can use the Local-Only Student Workspace (`workspaceMode = 'local_only'`) or sign in.
- `authenticated`: Verified Supabase session active (`user.id` populated from `auth.uid()`).
- `email_verification_required`: Account created or OTP requested; awaiting 6-digit verification code or email confirmation link.
- `session_expired`: Previous cloud session expired (`jwt expired` / `refresh_token_not_found`); remote sync pauses immediately while local study data remains safe.
- `error`: Non-fatal authentication request error.

## 2. Token Storage & Sanitization
- ZUSTUDY delegates token persistence and refresh exclusively to the official `@supabase/supabase-js` client.
- Access tokens and refresh tokens are **never** copied into Zustand state, component props, URL parameters, or custom `localStorage` keys.
- `extractSanitizedUser` strips all raw credentials and exposes only `{ id, email, fullName, avatarUrl, emailVerified, provider, createdAt, lastSignInAt }`.

## 3. Listener Lifecycle & Multi-Tab Synchronization
- `initializeAuthSessionListener` registers a single `supabase.auth.onAuthStateChange` listener and deduplicates subscriptions across React development remounts.
- `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `USER_UPDATED`, and `PASSWORD_RECOVERY` events update `useAuthStore` and `syncEngine` across tabs.
