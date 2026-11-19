# ZUSTUDY 2.0 Implementation Roadmap

## Overview

ZUSTUDY 2.0 introduces a sustainable, student-friendly freemium and reward architecture rolled out in modular phases so that core academic workflows, offline reliability, and competitive fairness remain rock-solid at every step.

---

## Part 1: Free vs Pro Membership Architecture & Feature Access Controls (Completed)

### Scope Delivered
1. **Supabase Entitlement Schema & RLS**:
   - `public.user_membership_entitlements` table with read-only client RLS (`SELECT` own record only; mutations restricted to `service_role`).
   - Authoritative SQL helper functions (`get_current_user_membership`, `check_user_study_room_creation_quota`, `get_entitled_topic_question_limit`).
2. **Centralized Entitlement Service & Store**:
   - `src/services/membership/` (`membershipTypes.ts`, `membershipPolicy.ts`, `entitlementService.ts`, `membershipRepository.ts`, `membershipGates.ts`).
   - `src/store/useMembershipStore.ts` with reactive entitlement resolution and development/QA tier override switcher in Settings.
3. **Reusable Membership UI Components & Tri-Lingual Copy (`en`, `hi`, `hinglish`)**:
   - `ProBadge`, `UsageLimitIndicator`, `ProLockOverlay`, `ProFeatureCard`, `UpgradePrompt`, and `ProFeatureDialog`.
4. **Seven Feature Access Boundaries**:
   - **Topic Question Bank**: 25 deterministic, difficulty-balanced MCQs per topic in Free; all 50 MCQs per topic in Pro.
   - **Study Planner Horizons**: Today, Tomorrow, and Next 7 Days in Free; Next 14 Days, 1 Month (30 Days), and Custom Range in Pro.
   - **1v1 Academic Knockout**: 100% Free and equal for all students.
   - **Speed Math Sprint**: 2-Minute Time Attack and all other IQ Arena modules 100% Free; Endless Survival Mode exclusive to Pro.
   - **Study Rooms**: 1 user-created Public Study Room in Free (with existing private rooms grandfathered); up to 5 Public or Private Study Rooms in Pro.
   - **Progress & Advanced Analytics**: Core metrics and 12-Month Activity Calendar Free; Advanced Performance Analytics section exclusive to Pro.
   - **Weak Area Insights**: Mistake Notebook and Top 3 Priority Weak Topics Free; full weak topic ranking, difficulty breakdown, and resolution trends in Pro.
   - **Avatar Studio & Pro Cosmetics**: Core Avatar Studio and all XP/Level/Achievement rewards Free; ZUSTUDY Pro Collection cosmetics available for live preview in Free and full equip/save in Pro.

---

## Part 2: Complete Monetization System, Razorpay Checkout, Z-Coins, Referrals & Admin Commerce Center (Completed)

### Scope Delivered
1. **Database Schema, RLS & Atomic RPCs (`supabase/migrations/20261119000002_commerce_monetization_and_zcoins.sql`)**:
   - Extended `public.user_membership_entitlements` (no duplicate entitlement table) with `plan_code`, `active_period_id`, and `'payment'` / `'coin_redemption'` sources.
   - Created commerce tables for plans, regional prices, 30-day price history, promotions, coupon campaigns/codes/holds/redemptions, purchase orders, Razorpay payments, webhook events, membership periods, Z-Coin wallets, immutable coin ledger, reward configs, frozen League reward snapshots, referral codes/attributions/rewards, Rewards Shop catalog, user reward inventory, redemption transactions, and commerce settings.
   - Added atomic `SECURITY DEFINER` RPCs (`add_calendar_months`, `activate_pro_membership_period`, `apply_zcoin_ledger_entry_atomic`, `redeem_zcoin_reward_atomic`).
2. **Domain Engines & Store (`src/services/commerce/`, `src/store/useCommerceStore.ts`)**:
   - Integer minor-unit INR/USD pricing engine with 30-day lowest-price compliance verification.
   - UTC calendar-month duration arithmetic with month-end clamping, leap-year safety, and active Pro extension stacking.
   - Coupon engine supporting shared & bulk unique codes, hold reservations, hold release on failed orders, and 100% scholarship activation.
   - Web Crypto HMAC-SHA256 signature verification for Razorpay payments and webhooks.
   - Immutable Z-Coins ledger, League reward snapshot freezing, referral qualification & anti-abuse tracking, and permanent cosmetic ownership synced with `rewardEngine.ts`.
3. **Supabase Edge Functions (`supabase/functions/`)**:
   - `get-checkout-summary`, `validate-coupon`, `create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, and `get-membership-status`.
4. **Student & Admin Interfaces (Tri-Lingual `en`, `hi`, `hinglish`)**:
   - Student pages: `/app/membership`, `/app/wallet`, `/app/rewards-shop`, referral invite capture on `/signup?ref=CODE`, profile/settings/gamification touchpoints, and draft legal disclosures on `/terms` and `/privacy`.
   - Admin Commerce Center (`/app/admin/commerce`): 11 tabs covering Overview KPIs, Plans & Pricing, Promotions & Coupons, Subscriptions & Customers, Payments & Transactions, Z-Coins Config, League Rewards, Referrals, Rewards Catalog, Coin Transactions, and Audit Logs.

---

## Part 3: ZUSTUDY 2.0 Final Design System, Rewards Navigation, Enabled Z-Coins Pro Redemption & Storefront Polish (Completed)

### Scope Delivered
1. **Unified ZUSTUDY 2.0 Light & Dark Design System**:
   - Self-hosted `Plus Jakarta Sans` (display), `Manrope` (body), and `Noto Sans Devanagari` (Hindi) variable fonts with semantic Midnight Indigo, Electric Purple, Vivid Blue, Cyan, Coral, and Warm Gold tokens in `src/styles/globals.css`.
   - Normalized Revision Centre pages (`RevisionCentrePage`, `RevisionCalendarPage`, `RevisionQuestionDetailPage`) to semantic surface and border tokens for seamless Light and Dark parity.
2. **Global `ZUSTUDY Rewards` 2x2 Navigation Hub**:
   - Implemented `ZustudyRewardsMenu.tsx` in `AppHeader.tsx` and a matching 2x2 quick hub in `MobileMoreMenu.tsx` with direct access to **ZUSTUDY Pro**, **Z-Coin Wallet** (live balance), **Rewards Shop**, and **Explore ZUSTUDY** (Website Tour).
3. **Redesigned Storefront Pages, Custom Collectible SVG Artwork & Live Avatar Preview Studio**:
   - Rebuilt `MembershipPage.tsx`, `WalletPage.tsx`, `ReferralCard.tsx`, and `RewardsShopPage.tsx` with bespoke layered SVG artwork (`ZCoinIcon.tsx`, `CosmeticArtworkPreview.tsx`, upgraded `StudentAvatarRenderer.tsx`), multi-slot Live Avatar Preview Studio, instant `Equip Now`, balance-math confirmation modal, and animated unlock celebration modal.
   - Fixed permanent Z-Coin cosmetic ownership equip checks in `useGamificationStore.ts` so Free users can equip permanently purchased cosmetics without an active Pro subscription.
4. **Enabled Z-Coins to Pro Closed-Loop Loyalty Redemption & Admin Controls**:
   - Added migration `supabase/migrations/20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql` setting `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=true` by default with atomic idempotent Pro activation/stacking and an admin-controlled toggle (`admin_set_subscription_coin_redemption`) with audit logging.
   - Upgraded `AdminPlansPricingTab.tsx`, `AdminCommercePage.tsx`, and `AdminZCoinsRewardsTab.tsx` with the live redemption toggle, inline reward catalog editor, and validated cosmetic asset creation (`SUPPORTED_COSMETIC_ASSET_KEYS`).
5. **Trilingual Parity & Automated Verification**:
   - Completed 100% key parity across `en`, `hi`, and `hinglish` commerce dictionaries with zero em-dashes.

---

## Part 4: Production Readiness, Security Hardening & National Launch Preparation (Completed)

### Scope Delivered
1. **Additive PostgreSQL Security Hardening (`supabase/migrations/20261119000004_production_security_hardening.sql`)**:
   - Fixed broken SQL references from `20261119000003` (`public.is_admin()`, `public.coin_wallets`, `public.admin_audit_logs`).
   - Enforced national launch safety defaults (`COMMERCE_LIVE_ENABLED=false`, `RAZORPAY_INTERNATIONAL_ENABLED=false`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false` with `is_server_locked = true`).
   - Added append-only immutability trigger (`trg_prevent_coin_ledger_mutation`) on `public.coin_ledger`, explicit `REVOKE INSERT, UPDATE, DELETE` across all 23 commerce tables, `service_role` RPC execution locks, and admin `SELECT` policies.
   - Added partial unique index `idx_membership_periods_order_id_unique`, atomic `revoke_membership_period_for_refund(UUID, TEXT)`, and `FOR UPDATE` row-locked `reserve_coupon_hold_atomic` / `convert_coupon_hold_to_redemption` RPCs.
2. **Edge Function Hardening (`supabase/functions/`)**:
   - Enforced raw-body HMAC-SHA256 verification before `JSON.parse()` or DB writes in `razorpay-webhook` (eliminating webhook event-ID poisoning and unauthenticated DB DoS).
   - Fixed cross-user order idempotency IDOR, moved authoritative plan/promo/coupon/GST calculation to `_shared/commerce.ts`, enforced strict `&&` server environment flag ceiling, and replaced wildcard CORS with `https://zustudy.xyz` origin allowlisting.
3. **Frontend Security, Domain (`https://zustudy.xyz`), SEO & Legal Hardening**:
   - Locked `adminAuthService.ts` to prohibit local admin allowlist fallback when Supabase is configured or in production builds.
   - Removed invalid Netlify-style `public/_redirects` (SPA deep-linking handled by Cloudflare Workers `not_found_handling: "single-page-application"`, `www -> apex` configured via Cloudflare Redirect Rules + Always Use HTTPS), added Cloudflare Workers-compatible `public/_headers` (CSP, HSTS, `X-Frame-Options: DENY`, immutable `/assets/*`, `no-cache` on `/`, `/index.html`, `/sw.js`, `/registerSW.js`), created `public/robots.txt` and `public/sitemap.xml`, added `useDocumentHeadSeo.ts` (`noindex` on private `/app/*` and `/admin/*`), and updated `index.html` and `LegalPage.tsx` (DPDP Act 2023 / DPDP Rules 2025 student safety disclosures & explicit operator placeholders).
4. **TypeScript Zero-Error Cleanup & Security Regression Suite**:
   - Resolved all pre-existing `npm run typecheck` errors (now **0 errors**) and added `tests/productionSecurity.test.tsx` (47/47 passing across security, auth, membership, and commerce suites).
5. **Production Documentation Suite**:
   - Published `/PRODUCTION_READINESS_AUDIT.md`, `/SECURITY_AUDIT.md`, `/PRIVACY_AND_COMPLIANCE.md`, `/PAYMENT_AUDIT.md`, `/DEPLOYMENT_GUIDE.md`, and `/LAUNCH_CHECKLIST.md`.

### Remaining Pre-Paid-Launch & Post-Launch Milestones
- **Pre-Soft-Launch (External Ops)**: Configure `gen.xyz` DNS -> Cloudflare Pages/Netlify (`https://zustudy.xyz`), push migration `20261119000004` + Edge Functions + secrets, configure custom SMTP & Google OAuth production URIs, run `bun audit`, and replace legal placeholders in `LegalPage.tsx`.
- **Pre-Paid-Launch (External Legal/Gateway)**: Complete Razorpay KYC, pass all 8 TEST-mode scenarios in `PAYMENT_AUDIT.md`, obtain legal/CA GST sign-off, and integrate Sentry APM + Cloudflare WAF rate limits before setting `COMMERCE_LIVE_ENABLED=true`.
- **Post-Soft-Launch Engineering Backlog**:
  - Implement server-side `delete-user-account` Edge Function (`auth.admin.deleteUser()`) for full cloud account erasure.
  - Reconcile legacy UI/navigation Vitest tests (18 older test files) and replace `/about` placeholder route.
  - Implement DPDP Rules 2025 Rule 10 age-gate & verifiable parental consent workflow well ahead of the **May 13, 2027** mandatory Phase 3 enforcement deadline.



