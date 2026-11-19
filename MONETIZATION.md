# ZUSTUDY 2.0 Monetization & Membership Architecture (Part 1)

## 1. Strategic Philosophy

ZUSTUDY follows a **student-first, academic-integrity freemium model**:

1. **Generous Free Habit Engine**: Every student on ZUSTUDY Free receives a complete daily study workspace, including Focus Timer, daily and 7-day Timetable & Study Planner, 25 deterministic difficulty-balanced MCQs per topic across all subjects, Mistake Notebook and Spaced Repetition queue, Top 3 Weak Area Insights, 12-Month Activity Calendar, XP/Level/Streak progression, 36 Achievements, 1v1 Academic Knockout, and IQ Arena cognitive training.
2. **Equal Competition Fairness**: Paid membership never grants competitive advantages in 1v1 Academic Knockout, Weekly League leaderboards, XP earning rates, or streak rules.
3. **Zero Data Loss on Downgrade**: Students never lose historical sessions, schedules, earned XP/level rewards, or previously created private study rooms if a Pro membership expires.
4. **Centralized Entitlement Architecture**: All feature limits and Pro checks are governed by `src/services/membership/` and `src/store/useMembershipStore.ts`, backed by the `public.user_membership_entitlements` table and RLS policies in Supabase.

---

## 2. Free vs Pro Feature Matrix (Part 1)

| Feature Domain | ZUSTUDY Free | ZUSTUDY Pro |
| :--- | :--- | :--- |
| **Topic Question Bank & Quizzes** | 25 deterministic, difficulty-balanced MCQs per topic | All 50 MCQs per topic (100% topic bank unlocked) |
| **Study Planner Horizons** | Today, Tomorrow, Next 7 Days | Today, Tomorrow, Next 7 Days, Next 14 Days, 1 Month (30 Days), Custom Date Range |
| **1v1 Academic Knockout** | 100% Free and Equal (Full Arena Access) | 100% Free and Equal (No paid gameplay advantage) |
| **IQ Arena & Speed Math Sprint** | 2-Minute Time Attack + All Other IQ Arena Games 100% Free | Adds **Endless Survival Mode** in Speed Math Sprint |
| **Collaborative Study Rooms** | Join public/invited rooms + create **1 Public Study Room** (existing private rooms grandfathered) | Create up to **5 Study Rooms** (Public or Private with Passcode/Invite) |
| **Progress & Performance Analytics** | Core KPIs, Subject Breakdown, Session History, 12-Month Activity Calendar | Adds **Advanced Performance Analytics** (7-Day Rolling Velocity, Focus Efficiency Score, Subject Balance Index, Peak Window Analysis) |
| **Weak Area Insights** | Mistake Notebook, Solved vs Left, Subject Mistake Load, Top 3 Priority Weak Topics | Full Weak Topic Ranking, Monthly/Weekly Resolution Trends, Easy/Medium/Hard Difficulty Breakdown |
| **Avatar Studio & Cosmetics** | Full Core Avatar Studio + All XP, Level, and Achievement Rewards | Adds **ZUSTUDY Pro Collection** frames, outfits, hairstyles, cosmic auras, titles, and themes (Free users can live-preview in Avatar Studio) |

---

## 3. Centralized Technical Architecture

### 3.1 Database & RLS Layer (`supabase/migrations/20261119000001_user_membership_entitlements.sql`)
- Table: `public.user_membership_entitlements`
  - `user_id` (`uuid`, primary key, references `auth.users(id)` on delete cascade)
  - `membership_tier` (`'free' | 'pro'`, default `'free'`)
  - `membership_status` (`'active' | 'expired' | 'canceled' | 'grace_period'`, default `'active'`)
  - `started_at`, `expires_at`, `source`, `metadata`, `created_at`, `updated_at`
- Row-Level Security (RLS):
  - Authenticated users have `SELECT` access only to their own row (`auth.uid() = user_id`).
  - Client-side `INSERT`, `UPDATE`, and `DELETE` are blocked by RLS; tier mutations are restricted to `service_role` backend functions.
- Database RPC Helpers:
  - `public.get_current_user_membership()`
  - `public.check_user_study_room_creation_quota(p_privacy text)`
  - `public.get_entitled_topic_question_limit()`

### 3.2 Service & Store Layer
- `src/services/membership/membershipTypes.ts`: Canonical types for tiers, statuses, feature keys, and resolved entitlements.
- `src/services/membership/membershipPolicy.ts`: Authoritative constants (`FREE_ENTITLEMENT_LIMITS`, `PRO_ENTITLEMENT_LIMITS`, `PRO_FEATURE_COMPARISON_ITEMS`).
- `src/services/membership/entitlementService.ts`:
  - `resolveEffectiveTierFromRecord`: Evaluates active vs expired/canceled status and expiration timestamps.
  - `selectEntitledTopicQuestions`: Deterministic, difficulty-balanced (`easy`, `medium`, `hard`) 25-question selector for Free tier and 50-question selector for Pro tier.
  - `evaluatePlannerHorizonAccess`: Validates planner horizon presets against tier entitlements.
  - `evaluateStudyRoomCreationAccess`: Enforces Free (1 public room, no new private rooms, grandfathered existing private rooms) vs Pro (up to 5 public or private rooms).
- `src/store/useMembershipStore.ts`: Reactive Zustand store providing `effectiveTier`, `entitlements`, `isPro()`, `canAccess(featureKey)`, `openProDialog(featureKey)`, and a development-only tier override switcher (`setDevOverrideTier`).

### 3.3 Reusable Membership UI Components (`src/components/membership/`)
- `ProBadge.tsx`: Consistent `PRO` pill badge used across navigation, cards, and option selectors.
- `UsageLimitIndicator.tsx`: Displays transparent quota usage (such as `"25 of 50 questions available in Free"` or `"1 / 1 Public Room created"`).
- `ProLockOverlay.tsx`: Non-destructive overlay for Pro analytics previews.
- `ProFeatureCard.tsx`: Structured feature preview card with benefit bullets and `"Explore Pro Benefits"` modal trigger.
- `UpgradePrompt.tsx`: Calm, student-friendly inline banner shown after completing topic practice or reaching a Free quota boundary.
- `ProFeatureDialog.tsx`: Global Free vs Pro comparison dialog mounted in `AppLayout.tsx`, with direct routing to `/app/membership`.

---

## 4. ZUSTUDY 2.0 Part 2: Pro Subscriptions, Regional Pricing, Razorpay, Coupons, Z-Coins, Referrals & Admin Commerce Center

Part 2 builds directly on Part 1 `public.user_membership_entitlements`, `src/services/membership/`, and `src/store/useMembershipStore.ts` without duplicating any membership entitlement system.

### 4.1 Regional Pricing & Price-History Compliance
- **Integer Minor Units Only**: All prices, discounts, taxes, and payment amounts are stored and calculated in integer minor units (INR paise, USD cents).
- **Seeded Launch Plans**:
  - **India (INR)**: Monthly ₹99 (`9900`, standard reference ₹199), Quarterly ₹249 (`24900`, standard reference ₹499), Annual ₹499 (`49900`, standard reference ₹1,249).
  - **International (USD)**: Monthly $3.99 (`399`, standard reference $7.99), Quarterly $9.99 (`999`, standard reference $19.99), Annual $19.99 (`1999`, standard reference $49.99).
- **Price-History Compliance (India Consumer Protection E-Commerce Rules)**:
  - `evaluatePlanPricing()` in `src/services/commerce/pricingEngine.ts` inspects `membership_price_history` over the preceding 30 days.
  - Crossed-out reference prices and "% off" labels are shown **only** when a higher verifiable charged price existed in the past 30 days.
  - Otherwise, prices are displayed transparently as **Introductory Launch Price** or **Standard Price** without fabricated strikethrough discounts.
- **Regional Honesty**:
  - India resolves to INR; International resolves to USD.
  - While `RAZORPAY_INTERNATIONAL_ENABLED=false`, international students see USD prices and a clear notice that international checkout is not yet enabled; the app never silently charges INR.

### 4.2 One-Time Prepaid Subscriptions & UTC Calendar Arithmetic
- Every Pro purchase is a **one-time prepaid payment** (1, 3, or 12 UTC calendar months). No recurring auto-debit or UPI autopay mandates are created.
- `addCalendarMonthsUtc()` handles month-end clamping and leap years deterministically (for example, Jan 31 + 1 month -> Feb 28 or Feb 29 in leap years).
- Purchasing while Pro is already active extends from the existing `expires_at` timestamp so zero paid days are lost.

### 4.3 Razorpay Server-Side Flow & Supabase Edge Functions
Located under `supabase/functions/`:
- `_shared/commerce.ts`: Shared CORS, auth, admin verification, Web Crypto HMAC-SHA256 verification, and server pricing helpers.
- `get-checkout-summary/index.ts`: Server-side checkout pricing, promotion, coupon, and tax breakdown.
- `validate-coupon/index.ts`: Validates normalized coupon codes against region, plan, date window, min purchase, audience, per-user, and total redemption/hold limits.
- `create-razorpay-order/index.ts`: Creates `membership_purchase_orders`, reserves coupon hold (`coupon_reservation_holds`), activates Pro directly for valid 100% coupons, or creates a Razorpay order via Razorpay Orders API using server-only secrets (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
- `verify-razorpay-payment/index.ts`: Verifies `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` in constant time and atomically activates Pro via `public.activate_pro_membership_period`.
- `razorpay-webhook/index.ts`: Verifies `X-Razorpay-Signature` against raw request body using `RAZORPAY_WEBHOOK_SECRET`, deduplicates by `provider_event_id` in `payment_webhook_events`, ignores late `payment.failed` events for already-paid orders, and releases coupon holds on genuine failures.
- `get-membership-status/index.ts`: Returns authoritative membership entitlement, active periods, and purchase history.

### 4.4 Z-Coins Economy, League Rewards & Referrals
- **Closed-Loop Study Tokens**: Z-Coins are strictly separate from Study XP, never sold for cash, never transferable, never withdrawable, and never expire.
- **Immutable Double-Entry Ledger**: `user_coin_wallets` and `coin_ledger_entries` with atomic idempotent mutations (`apply_zcoin_ledger_entry_atomic`). Balances can never drop below zero.
- **Default Earning Rules** (admin-configurable for future events):
  - Verified Signup Welcome Bonus: `+200` Z-Coins (once per account)
  - First League Participation (Weekly or Biweekly, global one-time): `+50` Z-Coins
  - Valid League Season Submission: `+10` Z-Coins per season
  - League Final Standings: Rank #1 `+700`, Rank #2 `+300`, Ranks #3 to #10 `+100` Z-Coins
  - Qualified Friend Referral: `+300` Z-Coins to the inviter once the invited friend verifies their account, finishes onboarding, and completes their first study activity
- **Season Snapshot Immutability**: Each League season freezes its reward config in `league_season_reward_snapshots` at season creation so mid-season admin edits only apply to future seasons.

### 4.5 Rewards Shop, Bespoke Collectible Artwork & Feature Flags
- **Permanent Cosmetic Ownership**: Cosmetics redeemed with Z-Coins (`user_reward_inventory`) remain unlocked and equippable in `rewardEngine.ts` and `useGamificationStore.ts` even if a student's Pro subscription expires or the student is on ZUSTUDY Free.
- **Live Avatar Preview Studio & Custom Vector Collectibles**: `RewardsShopPage` includes an interactive multi-slot avatar preview studio, custom layered SVG artwork for every pass/theme/frame/aura/effect/outfit/accessory (`CosmeticArtworkPreview.tsx`, `ZCoinIcon.tsx`, `StudentAvatarRenderer.tsx`), a balance-math confirmation modal, instant `Equip Now`, and an unlock celebration modal.
- **Z-Coins to ZUSTUDY Pro Closed-Loop Loyalty Redemption (Enabled by Default)**:
  - `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=true` by default as a closed-loop study loyalty redemption benefit (`supabase/migrations/20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql`).
  - Students can redeem earned Z-Coins for **1-Month (1,200 ZC)**, **3-Month (3,000 ZC)**, or **12-Month (8,000 ZC)** ZUSTUDY Pro passes with atomic ledger debit, strict idempotency protection, and automatic active-membership extension stacking.
  - Administrators can enable or disable `ENABLE_SUBSCRIPTION_COIN_REDEMPTION` at any time from the **Admin Commerce Center -> Plans & Pricing** tab (`admin_set_subscription_coin_redemption` RPC) with mandatory audit logging.
- **Safe External Payment Defaults** (remain `false` until external setup & legal sign-off):
  - `COMMERCE_LIVE_ENABLED=false`
  - `RAZORPAY_INTERNATIONAL_ENABLED=false`

### 4.6 Global ZUSTUDY Rewards Navigation & Student / Admin Routes
- **Global Navigation Hub (`ZustudyRewardsMenu.tsx` & `MobileMoreMenu.tsx`)**: A 2x2 **ZUSTUDY Rewards** popover in `AppHeader` (and 2x2 quick hub in mobile navigation) providing single-click access to **ZUSTUDY Pro**, **Z-Coin Wallet** (with live balance), **Rewards Shop**, and **Explore ZUSTUDY** (Website Tour).
- **Student Routes**: `/app/membership` (`MembershipPage`), `/app/wallet` (`WalletPage`), `/app/rewards-shop` (`RewardsShopPage`), plus referral capture on `/signup?ref=CODE` and compact referral/wallet cards on `/app/profile`.
- **Admin Route**: `/app/admin/commerce` (`AdminCommercePage`) with 11 management tabs (Overview, Plans & Pricing including the `ENABLE_SUBSCRIPTION_COIN_REDEMPTION` toggle, Promotions & Coupons, Subscriptions & Customers, Payments & Transactions, Z-Coins Config, League Rewards, Referrals, Rewards Catalog with inline editing and validated cosmetic asset creation, Coin Transactions, and Audit Logs).

### 4.7 Production Activation Checklist
1. Complete Razorpay KYC, business entity verification, and GST registration / tax counsel sign-off.
2. Approve final Terms of Service, Privacy Policy, Refund Policy, and Grievance Officer contact details (replace draft disclosures in `LegalPage.tsx`).
3. Apply SQL migrations `20261119000001_user_membership_entitlements.sql`, `20261119000002_commerce_monetization_and_zcoins.sql`, and `20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql` to production Supabase.
4. Set server-only secrets via Supabase CLI (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `COMMERCE_LIVE_ENABLED`, `RAZORPAY_INTERNATIONAL_ENABLED`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION`).
5. Deploy all 6 Edge Functions (`get-checkout-summary`, `validate-coupon`, `create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, `get-membership-status`).
6. Register the `razorpay-webhook` URL in Razorpay Dashboard (`payment.captured`, `order.paid`, `payment.failed`, `refund.processed`).
7. Set `VITE_RAZORPAY_KEY_ID` (public key ID only) in frontend build environment and run an end-to-end ₹1 / test-mode checkout before toggling `COMMERCE_LIVE_ENABLED=true`.


