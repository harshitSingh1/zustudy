# ZUSTUDY — 10. Known Limitations & Operational Dependencies

In accordance with our strict honesty and evidence-based audit rules, the following operational boundaries and external infrastructure dependencies are documented transparently:

## 1. External Supabase Project & Live Cloud Execution
- **What Was Verified Locally**:
  - All 6 PostgreSQL migration files (`20261107000001` through `20261107000006`) were audited statement-by-statement for DDL completeness, foreign-key constraints, indexes, `SECURITY DEFINER` search-path safety, and Row Level Security (`ENABLE ROW LEVEL SECURITY` across all 37 tables).
  - Client-side Supabase adapters, error translators, auth session managers, sync outbox processors, and Realtime presence services were verified against deterministic mocked Supabase clients in Vitest.
- **External Requirement for Production**:
  - Executing the SQL migrations against a live hosted Supabase PostgreSQL instance (`supabase db push`) and testing live multi-browser WebSocket round-trips require provisioning a production Supabase project and supplying `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in deployment environment variables.

## 2. Third-Party OAuth & Transactional Email Delivery
- **What Was Verified Locally**:
  - OAuth redirect initiation (`signInWithOAuthProvider`), callback URL validation (`buildSafeCallbackUrl`), open-redirect blocking (`validateInternalRedirectPath`), email verification pending screens (`VerifyEmailPage`), and password recovery state machines (`ForgotPasswordPage`, `ResetPasswordPage`) are fully implemented and unit-tested.
- **External Requirement for Production**:
  - Live Google/GitHub OAuth login and live transactional email delivery (signup confirmation, magic links, password reset emails) require configuring OAuth client credentials and custom SMTP settings inside the hosted Supabase Dashboard.

## 3. Admin Content Studio Role Bootstrap
- **Operational Note**:
  - By security design (`20261107000003_auth_ownership_and_admin_rbac.sql`), standard authenticated users cannot insert rows into `public.admin_roles`. The initial content administrator (`super_admin` or `content_admin`) must be granted by a project administrator via the Supabase SQL Editor (`INSERT INTO public.admin_roles (user_id, role, is_active) VALUES ('<user-uuid>', 'super_admin', true);`).
