# API, Environment & Secret Security

## 1. Environment Variable Policy
- **Allowed Public Browser Variables (`.env` / `.env.example`)**:
  - `VITE_SUPABASE_URL`: HTTPS project endpoint (`https://<project-ref>.supabase.co`).
  - `VITE_SUPABASE_ANON_KEY`: Public anonymous JWT key (enforces PostgreSQL RLS).
- **Strictly Forbidden in Browser / `VITE_*` Variables**:
  - `SUPABASE_SERVICE_ROLE_KEY` (`readSupabaseConfig` actively scans for `service_role` and blocks initialization if detected).
  - Google OAuth Client Secret (configured only in Supabase Dashboard).
  - Database passwords or connection strings.

## 2. Rate Limiting & Abuse Prevention
1. **Supabase Auth Server-Side Rate Limits (Configure in Supabase Dashboard → Authentication → Rate Limits)**:
   - Email sign-in / sign-up: 30 requests per hour per IP.
   - OTP / verification email resend: 1 request per 30–60 seconds.
   - Password recovery emails: 1 request per 60 seconds.
   - Token verification attempts: 30 attempts per hour.
2. **Client-Side Cooldown Guards (`src/services/auth/authService.ts`)**:
   - Enforces per-action cooldown windows (`otp_resend`: 30s, `password_recovery`: 30s, `signup`: 3s, `login`: 1.5s, `account_deletion`: 10s) and surfaces remaining cooldown seconds in `AuthServiceError`.
3. **Bounded Sync Backoff (`src/services/sync/syncQueue.ts`)**:
   - `computeRetryBackoffMs` caps exponential backoff at `30,000ms` and halts retries immediately on `AUTH_REQUIRED` or `PERMISSION_DENIED` (`42501`).
