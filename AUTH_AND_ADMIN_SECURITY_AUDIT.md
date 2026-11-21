# ZUSTUDY — Auth & Admin Security Audit (P0 Incident Investigation)

**Incident Summary:** A newly registered Google OAuth student account (`harsh`, UUID `555ad668-c421-4987-a51d-5dd5b240c46a`) received unexpected administrator privileges in production. Additionally, legacy migration/allowlist code previously referenced a secondary email (`sharshitsingh015@gmail.com`). Only Harshit Singh (`sharshitsingh007@gmail.com`, UUID `a4f8892c-0218-4bef-bbb1-431f963fbbdc`) is an authorized administrator.

---

## 1. Root Cause Analysis

1. **Over-broad Legacy Allowlist (`adminAuthService.ts` & DB trigger):**
   - `ALLOWLISTED_ADMIN_EMAILS` and legacy `handle_new_user_admin_check()` previously included a secondary email (`sharshitsingh015@gmail.com`) alongside `sharshitsingh007@gmail.com`.
   - Earlier draft of `20261120000003` also dropped the `ELSE DELETE` safety branch in `handle_new_user_admin_check()` and dropped the `email_confirmed_at IS NOT NULL` check from `is_admin()`/`get_my_admin_role()`.
2. **Stale Admin Store State Across Account Switches (`useAdminStore.ts` & `userSessionReset.ts`):**
   - Switching accounts within the same browser session previously risked leaving stale `isAdmin: true` state in memory until an explicit re-check completed.
3. **Missing Identity Binding in Route Guard (`RequireAdmin.tsx`):**
   - `RequireAdmin` previously checked `isAdmin && authCheckStatus === 'authorized'` without asserting `adminUserId === authUser.id`.
4. **Schema Clarifications on `public.profiles`:**
   - Verified against the full 21-migration PostgreSQL schema: `public.profiles` does **not** have a `role` column (which previously broke `20261118000001_user_tour_progress.sql`'s admin policy). Admin privileges exist strictly in `public.admin_roles`, and `guard_profiles_role_column()` is attached conditionally only if a legacy `profiles.role` column exists in a given database.

---

## 2. Remediations Implemented & Verified on Real PostgreSQL 18.7

### Database Layer (`supabase/migrations/20261120000003_full_backend_recovery_security_matchmaking_community.sql`)
- **Hardened `handle_new_user_admin_check()`:**
  - Grants `super_admin` in `public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)` **exclusively** when `lower(trim(NEW.email)) = 'sharshitsingh007@gmail.com'` AND `NEW.email_confirmed_at IS NOT NULL`.
  - Restored `ELSE DELETE FROM public.admin_roles WHERE user_id = NEW.id AND lower(trim(COALESCE(NEW.email, ''))) <> 'sharshitsingh007@gmail.com' AND NEW.id <> 'a4f8892c-0218-4bef-bbb1-431f963fbbdc'::uuid;` so unauthorized/unconfirmed users can never self-provision via signup or email-change triggers.
- **Hardened `is_admin()` & `get_my_admin_role()`:**
  - Strictly join `public.admin_roles ar` to `auth.users u ON u.id = ar.user_id` requiring `ar.role IN ('admin', 'super_admin')` AND `u.email_confirmed_at IS NOT NULL`. Never trust JWT claims or client metadata.
- **Audited, Non-Destructive Incident Revocation (`A1`, `A2` repaired):**
  - Idempotently ensures primary admin `a4f8892c-0218-4bef-bbb1-431f963fbbdc` (`sharshitsingh007@gmail.com`, confirmed email) holds `super_admin`.
  - Revokes **only** `public.admin_roles` rows matching either UUID `555ad668-c421-4987-a51d-5dd5b240c46a` OR email `sharshitsingh015@gmail.com` across **any** UUID (while strictly guarding `ar.user_id <> 'a4f8892c-0218-4bef-bbb1-431f963fbbdc'::uuid`).
  - Records every revocation in `public.admin_audit_logs (admin_id, admin_email, action_type, target_type, target_id, details, reason)` with a guaranteed non-NULL `v_actor_admin_id`.
  - Preserves 100% of revoked accounts' `auth.users`, `profiles`, `study_sessions`, `quiz_attempts`, `xp_transactions`, and `gamification_profiles` rows.
- **Hardened `admin_revoke_role(UUID, TEXT)` RPC:**
  - Enforces verified `super_admin` caller (`email_confirmed_at IS NOT NULL`), refuses revoking the sole remaining `super_admin`, and logs non-NULL `admin_id` audit rows.
- **Repaired `20261118000001_user_tour_progress.sql`:**
  - Replaced broken `p.role IN ('admin', 'super_admin')` policy with `USING (public.is_admin())`.

### Frontend & Session Layer
- **`src/services/admin/adminAuthService.ts`:** `ALLOWLISTED_ADMIN_EMAILS` strictly equals `['sharshitsingh007@gmail.com']`.
- **`src/store/useAdminStore.ts` & `src/services/storage/userSessionReset.ts`:** Synchronous `resetAdminAuth()` executes on every account switch/sign-out; `silentIfAuthorized` checks `adminUserId === activeAuthUserId`.
- **`src/components/auth/RequireAdmin.tsx`:** Requires `isAdmin && authCheckStatus === 'authorized' && Boolean(authUser?.id) && adminUserId === authUser?.id` before rendering `<Outlet />`.

---

## 3. Additional Security Hardening Verified
- **OAuth Flow:** PKCE-only (`flowType: 'pkce'`) preserved; no implicit token fallback.
- **Knockout Match Integrity:** `finalize_knockout_match` enforces `auth.uid() IN (participant_one_id, participant_two_id)` (verified under real PostgreSQL 18.7 Test 7: third-party student rejected).
- **Study Room & Friend RLS:** `study_room_messages_insert` enforces `current_user_is_joined_room_member(room_id)` AND `chat_enabled = true`; private rooms isolated from non-members; `friendships` has zero client `INSERT` policy (all verified on real PostgreSQL 18.7 Tests 8–11).
- **Commerce Kill Switches & Secrets:** `COMMERCE_LIVE_ENABLED`, `RAZORPAY_INTERNATIONAL_ENABLED`, and `ENABLE_SUBSCRIPTION_COIN_REDEMPTION` verified `false` in both SQL (`is_server_locked = true`) and `supabase/functions/_shared/commerce.ts`; zero live Razorpay/service-role credentials in `src/` or `public/`.

---

## 4. Verification Status
- **Verified on Real PostgreSQL 18.7 (Tests 1 & 2):** Executed as `SET LOCAL ROLE authenticated` with `request.jwt.claim.sub`. Confirmed:
  - Primary admin `a4f8892c-0218-4bef-bbb1-431f963fbbdc` (`sharshitsingh007@gmail.com`, confirmed) has `is_admin() = true` and `get_my_admin_role() = 'super_admin'`.
  - Both `555ad668-c421-4987-a51d-5dd5b240c46a` (`harsh`) and a test UUID with email `sharshitsingh015@gmail.com` had their unauthorized `admin_roles` rows revoked and logged in `admin_audit_logs`, with 100% of their student profiles, XP, and study sessions preserved.
  - Unconfirmed admin email returns `is_admin() = false` and `get_my_admin_role() = NULL`.
  - Ordinary Google/student signups receive zero `admin_roles` rows, cannot insert into `admin_roles`, cannot call `admin_revoke_role()`, and cannot call `get_admin_user_emails()`.
- **Verified via Vitest (`tests/twoAccountFullRecoveryIntegration.test.ts` & `tests/adminCenterAndSecurity.test.tsx`):** Verified frontend allowlist, `RequireAdmin` identity check, synchronous store resets, and policy `DROP POLICY IF EXISTS` hygiene.
- **Pending Production Deployment:** Apply `20261120000003` in production and run the Step 3 verification queries in `PRODUCTION_DEPLOYMENT_RUNBOOK.md`.
