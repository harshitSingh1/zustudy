# ZUSTUDY 2.0 Payment, Razorpay, Coupon & Z-Coins Integrity Audit

**Target Domain:** `https://zustudy.xyz`  
**Payment Gateway:** Razorpay (Prepaid One-Time Orders Only — Zero Auto-Debit / Zero Mandates)  
**Default Launch State:** `COMMERCE_LIVE_ENABLED=false`, `RAZORPAY_INTERNATIONAL_ENABLED=false`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`

---

## 1. End-to-End Prepaid Checkout Architecture

```mermaid
sequenceDiagram
    participant Student as Browser (zustudy.xyz)
    participant Summary as Edge: get-checkout-summary
    participant Create as Edge: create-razorpay-order
    participant DB as Supabase PostgreSQL (RLS + RPCs)
    participant RZP as Razorpay API / Checkout
    participant Verify as Edge: verify-razorpay-payment
    participant Hook as Edge: razorpay-webhook

    Student->>Summary: POST planCode, billingCountry, couponCode (JWT)
    Summary->>DB: Load plans, prices, 30d history, promos, flags
    Summary-->>Student: Authoritative minor-unit breakdown (INR paise)

    Student->>Create: POST planCode, billingCountry, couponCode, idempotencyKey (JWT)
    Create->>DB: Check idempotencyKey scoped to user_id
    Create->>DB: Compute authoritative price + promo + coupon + GST
    Create->>DB: reserve_coupon_hold_atomic (FOR UPDATE row lock, 15m TTL)
    alt 100% Free Scholarship Coupon (finalAmountMinor === 0)
        Create->>DB: Convert hold + activate_pro_membership_period
        Create-->>Student: Instant Pro activation (no Razorpay charge)
    else Paid Order (finalAmountMinor > 0)
        Create->>RZP: POST /v1/orders (server Razorpay key/secret)
        RZP-->>Create: razorpay_order_id
        Create->>DB: Insert membership_purchase_orders (pending_payment)
        Create-->>Student: razorpayOrderId, keyId, amountMinor, currency
    end

    Student->>RZP: Complete UPI / Card / Netbanking in Razorpay Modal
    RZP-->>Student: razorpay_order_id, razorpay_payment_id, razorpay_signature
    Student->>Verify: POST orderId + Razorpay proof (JWT)
    Verify->>Verify: Constant-time HMAC-SHA256(order_id|payment_id)
    Verify->>DB: Conditional update WHERE status <> 'paid'
    Verify->>DB: convert_coupon_hold_to_redemption + activate_pro_membership_period
    Verify-->>Student: Verified Pro entitlement

    RZP->>Hook: POST webhook (payment.captured / order.paid / payment.failed / refund.processed)
    Hook->>Hook: Constant-time HMAC-SHA256(rawBody) BEFORE JSON.parse or DB write
    Hook->>DB: Insert verified event_id (deduplicated)
    Hook->>DB: Verify amount & currency match order; idempotent activation or refund revocation
    Hook-->>RZP: 200 OK
```

---

## 2. Core Financial Integrity Controls Verified

| Control | Implementation Location | Status |
| :--- | :--- | :--- |
| **Integer Minor-Unit Arithmetic** | `src/services/commerce/pricingEngine.ts`, `supabase/functions/_shared/commerce.ts`, `membership_prices` (`BIGINT` paise/cents) | Verified — zero floating-point currency math |
| **Server-Authoritative Pricing** | `computeAuthoritativePlanPricing()` in `_shared/commerce.ts`; `create-razorpay-order` & `validate-coupon` ignore client prices/subtotals | Verified & Hardened |
| **Server Flag Ceiling (`&&`)** | `loadCommerceFlags()` in `_shared/commerce.ts` requires **both** server env var `true` AND DB setting `true` | Verified & Hardened |
| **30-Day Price History Guard** | `membership_price_history` + `isComparisonPriceVerified` in `pricingEngine.ts` | Verified |
| **Idempotent Order Creation (IDOR-Safe)** | `.eq('idempotency_key', ...).eq('user_id', user.id)` in `create-razorpay-order` & `commerceRepository.ts` | Verified + Unit Tested |
| **Atomic Coupon Concurrency Lock** | `reserve_coupon_hold_atomic` (`FOR UPDATE` lock on `coupon_codes`) & `convert_coupon_hold_to_redemption` in `20261119000004` | Verified in SQL |
| **Payment Signature Verification** | Constant-time HMAC-SHA256 over `${razorpayOrderId}|${razorpayPaymentId}` using `RAZORPAY_KEY_SECRET` | Verified + Unit Tested |
| **Webhook Signature Before Parsing/DB** | `razorpay-webhook/index.ts` verifies `x-razorpay-signature` over `rawBody` prior to `JSON.parse()` or DB inserts | Verified + Unit Tested |
| **Webhook Amount & Currency Check** | `razorpay-webhook/index.ts` validates `payment.amount === order.final_amount_minor` and `currency` match before activation | Verified |
| **Double-Activation Race Prevention** | Atomic `.neq('status', 'paid')` order transition + partial unique index `idx_membership_periods_order_id_unique` + RPC short-circuit | Verified in SQL + Edge Functions |
| **UTC Calendar-Month Stacking** | `add_calendar_months()` in SQL & `addCalendarMonthsUtc()` in `calendarDuration.ts` (month-end clamping & leap-year safe) | Verified + Unit Tested |
| **Refund Entitlement Revocation** | `revoke_membership_period_for_refund(UUID, TEXT)` RPC called on `refund.processed`; preserves separate unrevoked active periods | Verified + Unit Tested |
| **Z-Coin Append-Only Ledger** | `trg_prevent_coin_ledger_mutation` blocks `UPDATE`/`DELETE` on `public.coin_ledger`; `apply_zcoin_ledger_entry_atomic` enforces non-negative balances & idempotency | Verified in SQL + Unit Tested |
| **No Client Direct Writes** | `REVOKE INSERT, UPDATE, DELETE` from `anon, authenticated` on all 23 commerce tables in `20261119000004` | Verified in SQL |

---

## 3. Razorpay Failure & Edge-Case Matrix

| Edge Case | Expected System Behavior | Verified Mechanism |
| :--- | :--- | :--- |
| User closes Razorpay modal without paying | Order stays `pending_payment`; held coupon expires automatically after 15 minutes (`expires_at`) or releases on `payment.failed` | Coupon hold TTL + `failOrCancelOrder()` |
| User pays, browser crashes before `verify-razorpay-payment` runs | Razorpay delivers `payment.captured` / `order.paid` webhook; server verifies HMAC + amount and activates Pro automatically | `razorpay-webhook/index.ts` |
| `verify-razorpay-payment` and `razorpay-webhook` arrive at the exact same millisecond | Only one atomic `.neq('status', 'paid')` update wins; partial unique index on `membership_periods(order_id)` guarantees at most one Pro period per paid order | SQL unique index + conditional update |
| Razorpay retries the same webhook `event_id` 3 times | First verified event inserts into `payment_webhook_events`; retries detect existing `event_id` and return `200 OK` `{ deduplicated: true }` | `payment_webhook_events.event_id` UNIQUE |
| Attacker sends forged webhook with invalid signature using a real `event_id` | Rejected immediately with HTTP `401` before any DB write; genuine Razorpay webhook with the same `event_id` still succeeds | Verified in `tests/productionSecurity.test.tsx` |
| Delayed `payment.failed` webhook arrives after `payment.captured` | Out-of-order guard skips downgrade when `order.status === 'paid'` | `razorpay-webhook/index.ts` & `commerceRepository.ts` |
| Partial or full refund processed in Razorpay Dashboard | `refund.processed` webhook transitions order/payment to `refunded` and invokes `revoke_membership_period_for_refund`; user drops to Free unless another unrevoked active period exists | Verified in SQL + `tests/productionSecurity.test.tsx` |
| Two users attempt to redeem the final remaining seat of a limited coupon simultaneously | `reserve_coupon_hold_atomic` acquires PostgreSQL `FOR UPDATE` row lock on `coupon_codes`; second user cleanly receives `COUPON_USAGE_LIMIT_REACHED` | `20261119000004` SQL RPC |
| Student attempts to redeem Z-Coins for Pro pass while launch policy is active | Blocked at UI, client repo, Edge Function ceiling, and `redeem_zcoin_reward_atomic` RPC (`ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`) | Verified in `tests/commercePart2.test.tsx` & `tests/productionSecurity.test.tsx` |

---

## 4. Mandatory Razorpay TEST-Mode Verification Runbook (Before Going Live)

Before ever touching `COMMERCE_LIVE_ENABLED=true`, operators **must** execute these 8 end-to-end tests against Supabase Production/Staging using **Razorpay TEST keys (`rzp_test_...`)**:

1. **Test 1 — Standard INR Prepaid Checkout (`pro_monthly`)**: Complete UPI/Card test payment via Razorpay Checkout -> confirm `verify-razorpay-payment` returns `200`, `membership_purchase_orders.status = 'paid'`, `membership_periods` has exactly 1 active row (+1 calendar month), and `/app/membership` displays Pro badge.
2. **Test 2 — Webhook-Only Activation (Browser Crash Simulation)**: Block/abort `verify-razorpay-payment` in DevTools after Razorpay payment succeeds -> confirm Razorpay TEST webhook (`payment.captured`) activates Pro within 10 seconds with zero manual intervention.
3. **Test 3 — Webhook Deduplication & Forged Signature Test**:
   - Send a `curl` POST to `razorpay-webhook` with an invalid `x-razorpay-signature` -> verify `401` response and **0** new rows in `payment_webhook_events`.
   - Replay a valid captured webhook payload from Razorpay Dashboard -> verify `200` `{ deduplicated: true }` and expiry timestamp unchanged.
4. **Test 4 — Coupon Hold, Release & 100% Scholarship**:
   - Create a 1-use test coupon in `/app/admin/commerce`, start checkout, cancel modal -> verify hold releases/expires cleanly.
   - Create a 100% scholarship test coupon -> verify `create-razorpay-order` activates Pro directly with `gateway = 'free_coupon'` and `final_amount_minor = 0`.
5. **Test 5 — Active Pro Extension Stacking**: While Test 1 user has active Pro, purchase `pro_quarterly` -> verify expiry extends accurately by +3 calendar months from the existing `expires_at` (not from `now`).
6. **Test 6 — Refund Revocation**: Issue a full TEST refund from Razorpay Dashboard -> verify `refund.processed` webhook marks order `refunded` and revokes only that order's Pro period.
7. **Test 7 — Regional International Block**: Switch billing country to `US` while `RAZORPAY_INTERNATIONAL_ENABLED=false` -> verify checkout is blocked cleanly with honest notice and zero broken payment modal.
8. **Test 8 — Direct RLS Abuse Check**: Using an authenticated student JWT via browser console / `curl` to PostgREST, attempt `INSERT`/`UPDATE` on `user_membership_entitlements`, `coin_wallets`, `coin_ledger`, and `commerce_settings` -> verify HTTP `403` / PostgreSQL permission denied on every table.

---

## 5. Strict Go-Live Gate Criteria for Real Money (`COMMERCE_LIVE_ENABLED=true`)

Do **not** set `COMMERCE_LIVE_ENABLED=true` until **100%** of the following gates are signed off:
- [ ] Razorpay Merchant KYC, bank settlement account, and website verification (`https://zustudy.xyz`) approved by Razorpay.
- [ ] Legal counsel sign-off on `/terms`, `/privacy`, Refund Policy, and verified operator/Grievance Officer details (zero placeholders).
- [ ] CA/Tax advisor sign-off on GST registration status, SAC code, inclusive/exclusive tax display, and invoicing process.
- [ ] All 8 Razorpay TEST-mode scenarios above passed and documented with order IDs and screenshots.
- [ ] Live Razorpay API keys (`rzp_live_...`), Live Webhook Secret (`RAZORPAY_WEBHOOK_SECRET`), and Live Webhook URL registered in Supabase Edge Function secrets (never in `.env` or Git).
- [ ] ₹1 / low-value live smoke purchase executed by founder, verified end-to-end, and refunded via Razorpay Dashboard to confirm live refund revocation.
