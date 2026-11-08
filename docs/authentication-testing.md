# Authentication & Security Verification Guide

## 1. Automated Test Suites
Run the complete Vitest suite:
```bash
npx vitest run
```
Key security and authentication test files:
- `tests/authenticationAndSecurity.test.tsx`: Verifies email/password signup & login, verification-pending flows, 6-digit OTP verification, resend cooldown enforcement, Google OAuth initiation & safe redirect validation, password recovery & update, session restoration & expiry, protected/guest route guards, profile provisioning idempotency, cross-user ownership isolation, account-switch outbox quarantine, migration ownership conflict blocking, and SQL migration 003 RLS/trigger auditing.
- `tests/supabaseBackend.test.ts`: Verifies Supabase config validation, `service_role` rejection, row mappers, error translation, outbox dependency ordering, and published-only question bank filtering.
- `tests/auth.test.tsx` & `tests/requireSession.test.tsx`: Verifies UI rendering, form validation, accessibility labels, and route redirection.

## 2. Simulated vs Live Database Verification
- **Executed in Automated Vitest Environment**:
  - Client-side auth state machine, mocked Supabase Auth & PostgREST responses, cross-account outbox & migration isolation, secret leakage scan, and static SQL policy/trigger inspection across `supabase/migrations/20261107000001_initial_zustudy_schema.sql`, `20261107000002_rls_and_security_policies.sql`, and `20261107000003_auth_profile_provisioning_and_rls_hardening.sql`.
- **Live Two-User Database Isolation Checklist (When Connected to a Live Supabase Project)**:
  1. Apply all 3 migrations in `supabase/migrations/` via `supabase db push`.
  2. Sign up User A and User B via Supabase Auth.
  3. Authenticate as User A and query `public.profiles`, `public.user_subjects`, `public.timetable_blocks`, `public.study_sessions`, `public.quiz_attempts`, `public.revision_schedules`, and `public.xp_transactions` — verify 0 rows belonging to User B are returned.
  4. Attempt to `UPDATE public.user_subjects SET user_id = '<User B UUID>'` as User A — verify PostgreSQL raises SQLSTATE `42501` from `trg_user_subjects_immutable_owner`.
  5. Attempt to `INSERT INTO public.questions` as an ordinary student — verify PostgreSQL rejects the write via `questions_admin_all` (`public.is_trusted_admin() = false`).
