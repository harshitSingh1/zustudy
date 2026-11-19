# ZUSTUDY 2.0 Security Audit & Hardening Report

**Production Target Domain:** `https://zustudy.xyz` (Registrar: `gen.xyz`)  
**Backend Project Reference:** Supabase (`ytdkzdjlpnqzkaafeaqi`)  
**Audit Scope:** Database schema & RLS (18 migrations / 86 tables), 6 Supabase Edge Functions + shared helper, Authentication & Session Isolation, Admin RBAC, Razorpay Payments & Webhooks, Z-Coins Ledger, Hosting Security Headers (`public/_headers`), XSS/CSRF/IDOR/Open-Redirect controls, Secrets Hygiene, and Dependencies.

---

## 1. Executive Security Summary

All critical (**P0**) and high (**P1**) security vulnerabilities discovered during the pre-launch production audit have been remediated in code and via an additive PostgreSQL security migration (`supabase/migrations/20261119000004_production_security_hardening.sql`). Live monetary checkout (`COMMERCE_LIVE_ENABLED`), international billing (`RAZORPAY_INTERNATIONAL_ENABLED`), and Z-Coins-to-Pro subscription redemption (`ENABLE_SUBSCRIPTION_COIN_REDEMPTION`) are strictly locked to `false` by default across database settings, Edge Function server environment ceilings, and client fallback repositories.

### Security Posture Snapshot

| Security Domain | Pre-Audit Status | Post-Remediation Status | Verification Basis |
| :--- | :--- | :--- | :--- |
| PostgreSQL RLS Coverage | 86/86 tables RLS enabled | 86/86 tables RLS enabled + explicit `REVOKE INSERT, UPDATE, DELETE` on 23 commerce tables + admin `SELECT` policies | SQL audit across all 18 migrations |
| SQL RPC Integrity | **P0 Broken references** in `20261119000003` (`is_admin_user()`, `user_coin_wallets`) | **FIXED** in `20261119000004` (`public.is_admin()`, `public.coin_wallets`, `public.admin_audit_logs`) | Direct SQL review + additive migration |
| Razorpay Webhook Integrity | **P0 Event-ID poisoning & unauthenticated DB write DoS** | **FIXED**: HMAC-SHA256 verified on raw body **before** `JSON.parse` or any DB insert | Edge Function + Vitest regression test |
| Payment Double-Activation Race | **P0 Race condition** between `verify-razorpay-payment` and `razorpay-webhook` | **FIXED**: Atomic conditional `.neq('status', 'paid')` + partial unique index on `membership_periods(order_id)` + idempotent RPC | SQL migration + Edge Function audit |
| Order Creation IDOR & Pricing Tampering | **P0 Cross-user idempotency lookup**; missing server promo/coupon/GST computation | **FIXED**: Scoped by `.eq('user_id', user.id)`; authoritative server pricing, atomic row-locked `FOR UPDATE` coupon holds, and server GST calculation | Edge Function + Vitest regression test |
| Coupon Validation Tampering | **P1 Client-trusted `orderSubtotalMinor`** in `validate-coupon` | **FIXED**: Subtotal computed exclusively server-side from plan & active promotion tables | Edge Function audit |
| Feature Flag Override Precedence | **P1 DB could override server kill-switch** (`||` logic in `_shared/commerce.ts`) | **FIXED**: Strict `&&` server ceiling (`envEnabled && dbEnabled`) | `_shared/commerce.ts` audit |
| Edge Function CORS | **P1 Wildcard `Access-Control-Allow-Origin: *`** | **FIXED**: Origin allowlist (`https://zustudy.xyz`, `https://www.zustudy.xyz`, `ALLOWED_ORIGINS`; localhost only in non-prod) + `Cache-Control: no-store` | All 6 Edge Functions + `_shared/commerce.ts` |
| Z-Coin Ledger Immutability | **P1 Missing DB-level immutability trigger** | **FIXED**: `trg_prevent_coin_ledger_mutation` blocks `UPDATE` and `DELETE` on `public.coin_ledger` | SQL migration `20261119000004` |
| Admin RBAC Fallback | **P1 Local allowlist could activate if misconfigured** | **FIXED**: `adminAuthService.ts` disables local fallback whenever `isSupabaseConfigured()` or `import.meta.env.PROD` | `src/services/admin/adminAuthService.ts` |
| HTTP Security Headers & CSP | **P1 Missing `_headers` & invalid `_redirects`** | **FIXED**: Added Cloudflare Workers-compatible `public/_headers` (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`) and removed invalid Netlify-style `public/_redirects` (SPA routing handled by `not_found_handling: "single-page-application"`; `www -> apex` handled via Cloudflare Redirect Rules) | Static config inspection |
| XSS / Dangerous DOM Sinks | Clean | Clean: `0` occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval(`, `document.write` in `src/` | Static grep scan |
| Open Redirect Protection | Protected | Protected & verified via `validateInternalRedirectPath()` unit tests | `tests/authenticationAndSecurity.test.tsx`, `tests/productionSecurity.test.tsx` |
| Dependency CVE Audit (`npm audit`) | Blocked (`ENOLOCK` — repo uses `bun.lock`) | **ACTION REQUIRED IN CI**: Run `bun audit` or generate lockfile in CI before national launch | Honest limitation — not fabricated |

---

## 2. Threat Model for ZUSTUDY (National Student EdTech Scale)

| Threat Actor | Target Assets | Primary Attack Vectors | Mitigations Implemented |
| :--- | :--- | :--- | :--- |
| Malicious User / Script Kiddie | Pro membership entitlements, Z-Coins balances, coupon codes, other students' study/order data | Direct Supabase PostgREST writes to `user_membership_entitlements`, `coin_wallets`, `coin_ledger`; replaying order/payment requests; sharing idempotency keys (IDOR); client-side price/subtotal manipulation | RLS `SELECT`-only policies + explicit `REVOKE INSERT, UPDATE, DELETE` from `anon, authenticated`; `service_role`-only RPC grants; server-authoritative pricing; `.eq('user_id', user.id)` scoping; append-only `coin_ledger` trigger |
| Unauthenticated External Attacker | Razorpay webhook endpoint, account takeover, open redirect phishing | Forged webhook event-ID poisoning, unauthenticated DB write flood, OAuth redirect hijacking, clickjacking | Raw-body HMAC-SHA256 verification prior to JSON parsing or DB writes; `validateInternalRedirectPath()`; `X-Frame-Options: DENY` & `frame-ancestors 'none'` CSP |
| Concurrency / Race-Condition Exploiter | Single-use/limited coupons, double Pro extensions, double Z-Coin redemptions | Parallel checkout requests for last coupon seat; simultaneous `verify-razorpay-payment` + `razorpay-webhook` calls; double-click Rewards Shop spend | Row-level `FOR UPDATE` locking in `reserve_coupon_hold_atomic`; atomic `.neq('status', 'paid')` order transitions; partial unique index on `membership_periods(order_id)`; `idempotency_key` unique constraints on `coin_ledger` and `reward_redemption_transactions` |
| Compromised Client / LocalStorage Tampering | Admin panel access, Pro feature gates | Modifying `localStorage` or calling client dev-override toggles | `isDevOverrideAllowed()` locked to `import.meta.env.DEV`; `adminAuthService.ts` requires verified Supabase `admin_users` DB row in production (`import.meta.env.PROD` or `isSupabaseConfigured()`) |

---

## 3. Detailed Remediation Log (P0 & P1 Findings)

### P0-1: Broken SQL References in Migration `20261119000003`
- **Issue**: `20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql` referenced nonexistent `is_admin_user()` and `user_coin_wallets`, and enabled `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=true`.
- **Fix (`supabase/migrations/20261119000004_production_security_hardening.sql`)**:
  - Replaced `admin_set_subscription_coin_redemption` to check `public.is_admin()` and record audit events in `public.admin_audit_logs`.
  - Replaced `redeem_zcoin_reward_atomic` to lock and query `public.coin_wallets` (`FOR UPDATE`), verify `ENABLE_SUBSCRIPTION_COIN_REDEMPTION`, and atomically invoke `activate_pro_membership_period`.
  - Reset `COMMERCE_LIVE_ENABLED`, `RAZORPAY_INTERNATIONAL_ENABLED`, and `ENABLE_SUBSCRIPTION_COIN_REDEMPTION` to `false` with `is_server_locked = true`.

### P0-2: Razorpay Webhook Event-ID Poisoning & Unauthenticated DB Write DoS
- **Issue**: `supabase/functions/razorpay-webhook/index.ts` previously parsed JSON and wrote unverified requests to `payment_webhook_events` before validating the HMAC signature, allowing an attacker to block genuine Razorpay deliveries by pre-inserting an `event_id` or flooding storage.
- **Fix**: Signature is now computed over raw UTF-8 request bytes and compared via constant-time comparison **before** `JSON.parse()` or any database query. Invalid signatures immediately return `401` with zero DB side effects. Also mirrored in `src/services/commerce/commerceRepository.ts`.

### P0-3: Concurrent Payment Double-Activation Race
- **Issue**: Simultaneous execution of `verify-razorpay-payment` and `razorpay-webhook` (`payment.captured` / `order.paid`) could both read `status = 'pending_payment'` and invoke `activate_pro_membership_period` twice, granting double Pro duration.
- **Fix**:
  - Added atomic conditional transition `.update({ status: 'paid', ... }).eq('id', order.id).neq('status', 'paid').select('id').maybeSingle()` in both Edge Functions.
  - Added partial unique index `idx_membership_periods_order_id_unique ON public.membership_periods (order_id) WHERE order_id IS NOT NULL AND status <> 'revoked'` and an idempotent early-return guard inside `activate_pro_membership_period`.
  - Fixed `p_granted_by::text` type safety inside `activate_pro_membership_period`.

### P0-4: Order Creation IDOR & Incomplete Server Pricing/Coupon Logic
- **Issue**: `create-razorpay-order` checked `idempotency_key` without filtering by `user_id` (allowing cross-user order metadata leakage if keys collided) and omitted server-side promotions, coupon validation/holds, and GST calculation.
- **Fix**: Scoped idempotency query by `.eq('user_id', user.id)`, extracted authoritative pricing/promo/coupon/tax calculation into `supabase/functions/_shared/commerce.ts`, reserved coupons via row-locked `reserve_coupon_hold_atomic`, and handled 100% free scholarship coupons cleanly (`finalAmountMinor === 0`).

### P0-5: Refund Entitlement Revocation Gap
- **Issue**: `razorpay-webhook` updated order/payment status to `refunded` on `refund.processed` without revoking the corresponding `membership_periods` row or recomputing `user_membership_entitlements`.
- **Fix**: Added atomic `revoke_membership_period_for_refund(p_order_id UUID, p_reason TEXT)` RPC in `20261119000004` (and matching client-mode logic in `commerceRepository.ts`). Revokes the refunded period while preserving any separate unrevoked active Pro period.

### P1-1: Client-Trusted Subtotal in `validate-coupon`
- **Fix**: `supabase/functions/validate-coupon/index.ts` now ignores any client-supplied `orderSubtotalMinor` and computes authoritative subtotal server-side via `computeAuthoritativePlanPricing`.

### P1-2: Server Flag Ceiling Bypass & Wildcard CORS
- **Fix**: Updated `loadCommerceFlags()` in `supabase/functions/_shared/commerce.ts` to enforce `envEnabled && dbEnabled` so database rows can never activate live payments, international billing, or coin-to-Pro redemption when server secrets are `false`. Replaced `Access-Control-Allow-Origin: *` with strict origin allowlisting (`https://zustudy.xyz`, `https://www.zustudy.xyz`, plus `ALLOWED_ORIGINS`) and added `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.

### P1-3: Explicit Database Write Revocations & Ledger Immutability
- **Fix**: `20261119000004` executes `REVOKE INSERT, UPDATE, DELETE` from `anon, authenticated` across all 23 commerce tables, restricts server-only RPC execution to `service_role`, adds `public.is_admin()` `SELECT` policies for Admin Commerce Center inspection, and installs `trg_prevent_coin_ledger_mutation` to enforce append-only immutability on `public.coin_ledger`.

### P1-4: Admin Fallback & HTTP Security Headers
- **Fix**:
  - `src/services/admin/adminAuthService.ts` strictly disables local-mode admin allowlist checks whenever `isSupabaseConfigured()` is `true` or `import.meta.env.PROD === true`.
  - Added `public/_headers` with `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, Razorpay/Supabase/Google-compatible `Content-Security-Policy`, `no-cache` on `/index.html` and `/sw.js`, and 1-year `immutable` caching on `/assets/*`.

---

## 4. Static Security Checks & Secrets Hygiene

- **DOM XSS & Unsafe Eval Scan**: Verified `0` matches across `src/` for `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, and `new Function(`.
- **Secrets Scan**: Verified `0` hardcoded `rzp_live_`, `rzp_test_`, `whsec_`, or Supabase `service_role` keys in `src/` or `public/`. All client code reads only public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **Auth & Multi-Account Cache Isolation**:
  - `authSessionManager.ts` triggers `handleAccountIdentityTransition()` on sign-out and account switch, clearing active sync user context and closing community Realtime channels (`cleanupAllCommunityChannels()`).
  - `validateInternalRedirectPath()` rejects absolute external URLs (`https://...`), protocol-relative URLs (`//...`), `javascript:` schemes, backslash bypasses (`/\...`), and auth redirect loops (`/login`, `/auth/callback`).

---

## 5. Known Security & Operational Gaps (Honest Disclosure)

1. **Permanent Cloud Account Deletion (`delete-user-account` Edge Function)**:
   - `src/services/auth/authService.ts` currently returns `server_function_unavailable` safely rather than exposing `service_role` credentials in the browser. A dedicated server-side `delete-user-account` Edge Function (calling `supabaseAdmin.auth.admin.deleteUser()` + cascading cleanup + audit receipt) is required prior to full DPDP Rules 2025 Phase 3 enforcement and recommended before scaling paid tiers.
2. **Dependency Vulnerability Audit (`bun.lock` vs `package-lock.json`)**:
   - Running `npm audit --omit=dev` returned `ENOLOCK` because the repository maintains `bun.lock` rather than `package-lock.json`. Before national launch, run `bun audit` (or CI Dependabot / OSV-Scanner) and remediate any High/Critical runtime advisories.
3. **Production Error Monitoring & Rate Limiting**:
   - No external APM (e.g., Sentry) or edge WAF rate-limit rules are wired inside the repo yet. Configure Cloudflare WAF rate limits (login/signup/OTP, `validate-coupon`, `create-razorpay-order`, `razorpay-webhook`) during deployment on `zustudy.xyz`.
4. **CSP Verification on Live Host**:
   - After deploying `public/_headers` to Cloudflare Pages or Netlify, verify browser console logs during Google OAuth, Supabase Realtime, PWA Service Worker updates, and Razorpay TEST checkout to confirm zero unintended CSP violations.
