# ZUSTUDY 2.0 Privacy, Student Safety & Indian Regulatory Compliance Guide

**Production Domain:** `https://zustudy.xyz`  
**Important Legal Disclaimer:** *This document is a technical engineering and compliance-readiness assessment prepared to guide legal counsel, tax advisors, and platform operators. It is **not** formal legal, regulatory, or tax advice. Qualified Indian legal counsel and a Chartered Accountant (CA) must review and approve all final Terms of Service, Privacy Policy, Refund Policy, GST invoices, and under-18 consent workflows before enabling paid transactions or national student marketing.*

---

## 1. Personal Data Inventory (What ZUSTUDY Collects & Stores)

| Data Category | Examples | Storage Location | Purpose | User Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Account Identity** | Email address, display name, auth UUID, Google OAuth avatar URL (if used) | Supabase Auth + `public.profiles` | Account authentication, multi-device sync | Edit profile, sign out; full cloud deletion pending `delete-user-account` Edge Function |
| **Academic & Study Profile** | Target competitive exams, education stage, daily availability, subjects, timetable sessions, focus timer logs | IndexedDB (`study_app_db` v9), `localStorage`, Supabase user-owned tables (RLS) | Adaptive Study Planner, Progress heatmap, Focus tracking | Export JSON backup, clear local data, edit subjects/goals anytime |
| **Practice & Revision Telemetry** | Quiz attempts, Mistake Notebook entries, Saved Questions, 1v1 Knockout history (pruned to latest 7 matches), IQ Arena personal bests | IndexedDB + Supabase user-owned tables (RLS) | Personalized spaced revision, Weak Area Insights, fair Elo rating | Auto-cleared on mastery; local JSON export |
| **Community & Social Data** | Study Room names/messages, invite codes, friend requests, moderation reports | Supabase Community tables (RLS + Realtime) | Collaborative peer focus sessions | Leave/delete rooms, remove friends, report inappropriate content (`ReportContentDialog`) |
| **Commerce & Billing Metadata** | Billing country, plan code, order totals (minor units), coupon usage, Razorpay `order_id` / `payment_id` (NO card/UPI credentials stored) | Supabase commerce tables (`service_role` write, owner `SELECT`) | Prepaid Pro access fulfillment, tax compliance, refund handling | View order/membership status on `/app/membership`; zero recurring auto-debit mandates |
| **Closed-Loop Z-Coins & Cosmetics** | Z-Coin balance, append-only ledger entries, owned avatar frames/themes/auras, referral codes | Supabase commerce tables + local mirror | Student engagement rewards | Transparent ledger on `/app/wallet` |
| **Client Storage & Preferences** | Theme (`light`/`dark`), UI language (`en`/`hi`/`hinglish`), tour completion, PWA offline caches | Browser `localStorage`, IndexedDB, Cache Storage | Offline-first UX & zero-FOUC theme loading | Clearable in Settings or browser storage |

**What ZUSTUDY Explicitly Does NOT Collect or Store:**
- No credit/debit card numbers, CVVs, netbanking passwords, or UPI PINs (handled exclusively by Razorpay Checkout).
- No third-party ad-tech tracking pixels, behavioral advertising profiles, or cross-site data brokers.
- No Aadhaar numbers, PANs, government IDs, or biometric identifiers for students.

---

## 2. India DPDP Act 2023 & DPDP Rules 2025 Alignment

### Official Enforcement Timeline (Verified Against MeitY Gazette Notification)
The Ministry of Electronics and Information Technology (MeitY) notified the **Digital Personal Data Protection Rules, 2025** via Gazette Notification **G.S.R. 846(E)** on **November 13, 2025**, with a phased 18-month rollout:

1. **Phase 1 — November 13, 2025 (Immediate)**: Rules 1, 2, and 17–21 (definitions and establishment of the Data Protection Board of India).
2. **Phase 2 — November 13, 2026 (12 Months)**: Rule 4 (Consent Managers framework and registration standards).
3. **Phase 3 — May 13, 2027 (18 Months — Mandatory Core Compliance Deadline)**: Rules 3, 5–16, 22, and 23, including:
   - Notice & itemized consent requirements (Rule 3).
   - Reasonable security safeguards & logging (Rule 6).
   - Mandatory Data Protection Board & user personal data breach notifications (Rule 7).
   - Data retention & erasure obligations (Rule 8).
   - Contact details of Grievance Officer / Data Protection Officer (Rule 9).
   - **Rule 10 — Verifiable Parental Consent for Children (Under 18 Years of Age)** and prohibitions on tracking, behavioral monitoring, and targeted advertising directed at children (Section 9 of DPDP Act 2023).

### ZUSTUDY Readiness Assessment for Students & Minors (Under-18)

| Requirement | Current Implementation Status | Required Pre-Launch / Pre-May 2027 Action |
| :--- | :--- | :--- |
| **No Targeted Ads / Behavioral Ad Tracking** | **Compliant by Design**: Zero third-party ad networks or behavioral profiling scripts. | Maintain zero-ad-tracker policy for all student routes. |
| **Clear Privacy Notice (`/privacy`)** | **Updated in Stage B**: Added under-18 student safety notice, cookies/localStorage/export notice, and operator/Grievance Officer placeholders in `LegalPage.tsx`. | Legal counsel to replace `[OPERATOR LEGAL ENTITY]`, `[REGISTERED ADDRESS]`, and `[GRIEVANCE OFFICER EMAIL]` placeholders before national launch. |
| **Security Safeguards (Rule 6)** | **Implemented**: 100% RLS on 86 tables, TLS/HSTS, CSP headers, HMAC-verified webhooks, append-only coin ledger, admin audit logs. | Enable Supabase database backups/PITR and Cloudflare WAF logs on `zustudy.xyz`. |
| **Data Principal Access & Portability** | **Partially Implemented**: Full JSON backup export available in Settings (`backupService.ts`). | Add structured cloud data export endpoint covering Supabase commerce/community records. |
| **Right to Erasure (Account Deletion)** | **Gap Identified (P1)**: Client-side `deleteAccount()` safely reports `server_function_unavailable` until server Edge Function is deployed. | Implement & deploy `delete-user-account` Edge Function (`auth.admin.deleteUser` + cascade + statutory invoice retention handling) before scaling paid users and well ahead of May 13, 2027. |
| **Under-18 Verifiable Parental Consent (Rule 10)** | **Tracked Roadmap Milestone**: Current signup collects email/password or Google OAuth without age-gate / verifiable parent token flow. | Implement age declaration during signup/onboarding and MeitY-compliant verifiable parental consent workflow before May 13, 2027 (and restrict public Community room messaging for minors as advised by counsel). |
| **Breach Notification Runbook (Rule 7)** | **Process Required**: Technical logging exists in Supabase & `admin_audit_logs`. | Establish 72-hour internal incident response & DPB/user notification SOP before paid launch. |

---

## 3. E-Commerce, Consumer Protection & Pricing Transparency

1. **Prepaid One-Time Access Only (No Dark Patterns / No Auto-Debit Traps)**:
   - ZUSTUDY Pro uses **one-time prepaid access passes** (Monthly, Quarterly, Annual) with **zero recurring auto-debit mandates** (no e-NACH, UPI AutoPay, or card-on-file auto-renewal). Students must explicitly choose to renew when their period expires.
2. **30-Day Price History Honesty (`pricingEngine.ts` + `membership_price_history`)**:
   - Strikethrough comparison prices and "% Off" badges are rendered **only** when backed by a verifiable 30-day lowest-price baseline (`isComparisonPriceVerified`), preventing inflated anchor-price dark patterns prohibited under India's Consumer Protection Act, 2019 & CCPA Guidelines for Prevention and Regulation of Dark Patterns, 2023.
3. **Clear Refund & Cancellation Policy (`/terms`)**:
   - `LegalPage.tsx` includes draft Terms of Service, prepaid refund principles, and community safety rules with explicit placeholders for final operator details and refund window approval by legal counsel.
   - Technical refund enforcement is complete: Razorpay `refund.processed` webhooks atomically revoke the refunded Pro period via `revoke_membership_period_for_refund`.

---

## 4. Closed-Loop Z-Coins Economy & Regulatory Boundaries

- **Strictly Closed-Loop**: Z-Coins are earned solely through in-app study milestones, League participation/ranks, and qualified referrals. They **cannot be purchased for real money**, **cannot be transferred between users**, and **cannot be withdrawn, redeemed for cash, or exchanged outside ZUSTUDY** — avoiding classification as a Prepaid Payment Instrument (PPI) under RBI Master Directions.
- **Conservative Launch Default (`ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`)**:
  - For national launch safety, Z-Coins redeem **only** for permanent in-app cosmetic items (profile themes, avatar frames, auras, outfits) by default.
  - Z-Coins-to-Pro pass redemption (`shop_pro_1m`, `shop_pro_3m`, `shop_pro_12m`) is locked to `false` at both the database (`commerce_settings.is_server_locked = true`) and Edge Function environment ceiling (`ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`) until legal/tax counsel confirms GST/accounting treatment of loyalty-redeemed paid passes.

---

## 5. GST, Tax & Invoicing Readiness (India)

- **Server-Side Tax Computation**: `computeServerTaxBreakdown()` in `supabase/functions/_shared/commerce.ts` and `pricingEngine.ts` tracks `tax_rate_bps` and `tax_amount_minor` in integer minor units (paise).
- **Pre-Paid-Launch CA / Tax Sign-Off Required**:
  - Confirm whether the operating entity is below or above GST registration threshold (₹20 lakh / ₹10 lakh special category states) or subject to mandatory GST registration.
  - Confirm applicable SAC code (e.g., `999293` / `998439` for online educational / digital services) and whether prices are **GST-inclusive** or **GST-exclusive** (must match checkout UI copy and Razorpay order total 100%).
  - Configure compliant tax invoice / receipt generation with verified **GSTIN**, legal entity name, registered address, sequential invoice numbers, and SAC breakdown prior to enabling `COMMERCE_LIVE_ENABLED=true`.

---

## 6. Legal Placeholder Checklist (Must Replace Before Paid Launch)

The following fields in `src/features/landing/pages/LegalPage.tsx` are intentionally kept as explicit non-fabricated placeholders and **must** be replaced with verified legal data before national paid launch:
- `[Operator Legal Entity Name]`
- `[Registered Business Address, India]`
- `[Grievance Officer Name & Support Email — e.g. grievance@zustudy.xyz]`
- `[Verified GSTIN — if applicable]`
- `[Jurisdiction / Courts City, India]`
