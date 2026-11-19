# ZUSTUDY 2.0 Production Readiness Audit Report

**Production Target Domain:** `https://zustudy.xyz` (Registrar: `gen.xyz`)  
**Supabase Project Reference:** `ytdkzdjlpnqzkaafeaqi`  
**Audit Date:** November 19, 2026  

---

## 1. Executive Launch Verdict

> **LAUNCH VERDICT: CONDITIONAL GO**
> - **Soft Launch (Free Tier + Z-Coins Cosmetics + Offline PWA on `https://zustudy.xyz`):** **READY** once DNS/SSL, Supabase migration `20261119000004`, Edge Functions, Supabase Auth/Google OAuth production URLs, and verified Legal/Grievance placeholders are configured.
> - **Paid National Launch (`COMMERCE_LIVE_ENABLED=true`):** **HOLD** until Razorpay Merchant KYC, legal/tax/GST sign-offs, all 8 Razorpay TEST-mode E2E verification scenarios, and custom SMTP/monitoring are signed off.

All **P0** and **P1** security, payment, webhook, coupon concurrency, RLS, TypeScript, hosting, and SEO defects identified during the audit have been remediated without altering existing migrations destructively or enabling live payments prematurely.

---

## 2. Automated Engineering Verification Results (Honest & Unfabricated)

| Verification Check | Command / Scope | Observed Result | Notes |
| :--- | :--- | :--- | :--- |
| **TypeScript Typecheck** | `npm run typecheck` (`tsc --noEmit -p tsconfig.app.json`) | **PASS (0 errors)** | Fixed all pre-existing TS errors across 13 files (`AppHeader`, `GamificationArtwork3D`, `HelpCentrePage`, `RevisionCentrePage`, `AdvancedProgressAnalyticsSection`, `ProductTourOverlay`, `ProductTourPage`, `entitlementService`, `membershipGates`, `localIqArenaRepository`, `localTourRepository`, `revisionInsightsEngine`, `membershipPart1.test.tsx`). |
| **Security, Auth, Membership & Commerce Suites** | `npx vitest run tests/productionSecurity.test.tsx tests/commercePart2.test.tsx tests/membershipPart1.test.tsx tests/authenticationAndSecurity.test.tsx` | **PASS (4/4 files, 47/47 tests)** | Covers Supabase auth/OAuth/redirect validation, Free vs Pro entitlements, Razorpay HMAC, webhook poisoning prevention, refund revocation, cross-user IDOR isolation, Z-Coins ledger, and policy-gated Pro redemption. |
| **Full Legacy Vitest Suite (Baseline)** | `npm run test` (baseline pre-remediation: 50 files) | **32 passed, 18 failed (456 passed, 34 failed)** | Pre-existing failures reside in older UI/navigation/timetable test suites from prior UI redesigns (e.g., removed sidebar items & refactored markup). Unhandled JSDOM exception (`arenaExperienceRef.current?.scrollIntoView is not a function` in `PracticeArenaPage.tsx`) was **fixed**. Full test suite modernization is tracked as **P2**. |
| **Production Build & Lint** | `compile_applet` (`npm run build`) + `lint_applet` (`npm run lint`) | **Verified on final pass** | Executed together after all code/doc changes. |
| **DOM XSS & Hardcoded Secrets Scan** | Static grep across `src/` | **PASS (0 matches)** | Zero `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval(`, `document.write`, `rzp_live_`, `rzp_test_`, `whsec_`, or `service_role` strings in `src/`. |
| **Dependency Vulnerability Audit** | `npm audit --omit=dev` | **NOT EXECUTABLE (`ENOLOCK`)** | Repository uses `bun.lock` instead of `package-lock.json`. Must execute `bun audit` / CI OSV scan prior to national launch. |
| **Live Lighthouse / Real-Device E2E** | Browser runtime on `https://zustudy.xyz` | **NOT RUN (Pre-Deploy)** | Must be executed after live deployment to `https://zustudy.xyz` (see `LAUNCH_CHECKLIST.md`). |

---

## 3. Severity-Ranked Audit Findings & Remediation Status

### P0 — Critical Launch Blockers (ALL REMEDIATED IN CODE / SQL)

| ID | Area | Finding | Remediation Applied | Status |
| :--- | :--- | :--- | :--- | :--- |
| **P0-1** | SQL / RPC | Migration `20261119000003` called nonexistent `is_admin_user()` and queried nonexistent `user_coin_wallets`; also defaulted `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=true`. | Created additive migration `supabase/migrations/20261119000004_production_security_hardening.sql` fixing `public.is_admin()`, `public.coin_wallets`, `public.admin_audit_logs`, and resetting all 3 monetization flags to `false` (`is_server_locked=true`). | **Fixed** (Requires `supabase db push`) |
| **P0-2** | Webhooks | `razorpay-webhook` parsed JSON and wrote unverified `event_id` rows before verifying HMAC-SHA256, enabling event-ID poisoning and unauthenticated DB DoS. | Verified HMAC-SHA256 on raw UTF-8 body **before** `JSON.parse()` or any DB access in `supabase/functions/razorpay-webhook/index.ts` and `src/services/commerce/commerceRepository.ts`. | **Fixed & Unit Tested** |
| **P0-3** | Payment Integrity | Concurrent `verify-razorpay-payment` and `razorpay-webhook` calls could race and activate Pro twice for one order. | Added atomic conditional `.neq('status', 'paid')` order updates, partial unique index `idx_membership_periods_order_id_unique`, and idempotent early-return inside `activate_pro_membership_period`. | **Fixed** |
| **P0-4** | Order IDOR & Pricing | `create-razorpay-order` checked `idempotency_key` without filtering `user_id` and lacked server-side promo, coupon hold, and GST calculations. | Scoped idempotency lookup by `.eq('user_id', user.id)`, centralized authoritative server pricing/coupon/tax in `_shared/commerce.ts`, and added `FOR UPDATE` row-locked `reserve_coupon_hold_atomic` + `convert_coupon_hold_to_redemption` RPCs. | **Fixed & Unit Tested** |
| **P0-5** | Refunds | `refund.processed` webhook marked orders refunded without revoking the corresponding Pro membership period. | Added atomic `revoke_membership_period_for_refund(UUID, TEXT)` RPC in `20261119000004` (and client fallback parity), preserving separate unrevoked active periods. | **Fixed & Unit Tested** |

### P1 — High-Priority Hardening & Launch Readiness (ALL REMEDIATED IN CODE)

| ID | Area | Finding | Remediation Applied | Status |
| :--- | :--- | :--- | :--- | :--- |
| **P1-1** | Coupons | `validate-coupon` accepted client-supplied `orderSubtotalMinor`. | Ignored client subtotal; computed authoritative plan/promo subtotal server-side in `supabase/functions/validate-coupon/index.ts`. | **Fixed** |
| **P1-2** | Feature Flags & CORS | `_shared/commerce.ts` used `||` flag precedence (DB could override server kill-switch) and wildcard `Access-Control-Allow-Origin: *`. | Enforced strict `&&` server env ceiling and origin allowlist (`https://zustudy.xyz`, `https://www.zustudy.xyz`, `ALLOWED_ORIGINS`) with `Cache-Control: no-store`. | **Fixed** |
| **P1-3** | Database Defense-in-Depth | Commerce tables lacked explicit `REVOKE INSERT, UPDATE, DELETE`, admin `SELECT` policies, and DB-level `coin_ledger` immutability trigger. | Added revocations on all 23 commerce tables, `service_role` RPC grants, `public.is_admin()` read policies, and `trg_prevent_coin_ledger_mutation` in `20261119000004`. | **Fixed** |
| **P1-4** | Admin Auth | `adminAuthService.ts` local email allowlist fallback could be reachable if misconfigured. | Disabled local fallback unconditionally whenever `isSupabaseConfigured()` is `true` OR `import.meta.env.PROD === true`. | **Fixed** |
| **P1-5** | Domain, Redirects, Headers & SEO | `public/_redirects` used Netlify-style absolute-URL rules and a self-looping `/* /index.html 200` rule incompatible with Cloudflare Workers Static Assets (`100324`); missing `public/_headers`, `robots.txt`, and `sitemap.xml`; broken favicon link in `index.html`. | Removed invalid `public/_redirects` (SPA deep-linking handled by Wrangler `not_found_handling: "single-page-application"`, canonical `www -> apex` configured via Cloudflare Redirect Rules + Always Use HTTPS); added Cloudflare Workers-compatible `public/_headers`, `public/robots.txt`, `public/sitemap.xml`, `src/hooks/useDocumentHeadSeo.ts`, and updated `index.html`. | **Fixed** |
| **P1-6** | Legal & Student Privacy | `LegalPage.tsx` lacked DPDP Act 2023 / DPDP Rules 2025 student/minor safety disclosures, localStorage/export disclosures, and clear operator placeholders. | Updated `src/features/landing/pages/LegalPage.tsx` with DPDP student notices and explicit non-fabricated legal/GST/Grievance Officer placeholders. | **Fixed** (Needs legal sign-off) |

### P2 / P3 — Non-Blocking Gaps & Post-Soft-Launch Backlog

| ID | Severity | Area | Honest Gap Description & Recommended Timeline |
| :--- | :--- | :--- | :--- |
| **P2-1** | P2 | Account Erasure | `authService.ts` safely returns `server_function_unavailable` for permanent cloud deletion until a server-side `delete-user-account` Edge Function (`auth.admin.deleteUser()`) is deployed. Implement before scaling paid tiers and well before May 13, 2027 DPDP Phase 3 enforcement. |
| **P2-2** | P2 | Dependency Audit | Run `bun audit` / CI OSV-Scanner against `bun.lock` and resolve any High/Critical runtime advisories before national marketing push. |
| **P2-3** | P2 | Legacy UI Tests | Reconcile the 18 older Vitest test files (34 failing assertions) whose DOM selectors drifted during earlier navigation/UI redesigns so `npm run test` reaches 100% green in CI. |
| **P2-4** | P2 | Placeholder Route | `/about` in `src/app/router.tsx` still renders `placeholder(ROUTES.about, 'page.about')`. Intentionally excluded from `public/sitemap.xml` until replaced with a real About page or redirected to `/`. |
| **P2-5** | P2 | Observability & SMTP | Integrate Sentry APM, Cloudflare WAF rate limits, and custom authenticated SMTP (SPF/DKIM/DMARC on `zustudy.xyz`) for Supabase Auth OTP emails before high-volume traffic. |
| **P3-1** | P3 | DPDP Rule 10 (Under-18) | Implement age declaration & verifiable parental consent workflow ahead of the mandatory **May 13, 2027** DPDP Rules 2025 Phase 3 enforcement date. |

---

## 4. Architecture, PWA & Mobile Readiness Notes

- **Offline-First Resilience**: IndexedDB (`study_app_db` v9) + `vite-plugin-pwa` + `public/sw.js` (`Cache-Control: no-cache` in `public/_headers`) ensure students in low-connectivity regions can continue focus timers, study notes, and offline practice seamlessly, with safe update prompts (`PWAUpdatePrompt.tsx`).
- **Performance & Bundle Hygiene**: Self-hosted `Plus Jakarta Sans`, `Manrope`, and `Noto Sans Devanagari` fonts, 100% inline SVG vector artwork (no fragile third-party image CDNs), and 1-year `immutable` caching for hashed `/assets/*`.
- **Trilingual & Dual-Theme Parity**: Full Light and Dark theme support with zero-FOUC initialization in `index.html`, and trilingual UI support (`en`, `hi`, `hinglish`) with zero em-dashes in user-facing UI strings.

---

## 5. Related Production Documents

- Security & Threat Model: [`SECURITY_AUDIT.md`](./SECURITY_AUDIT.md)
- Privacy, DPDP 2025 & Student Compliance: [`PRIVACY_AND_COMPLIANCE.md`](./PRIVACY_AND_COMPLIANCE.md)
- Payment, Razorpay, Coupon & Z-Coins Audit: [`PAYMENT_AUDIT.md`](./PAYMENT_AUDIT.md)
- Production Deployment Guide (`https://zustudy.xyz`): [`DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md)
- Go/No-Go Launch Checklist: [`LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md)
