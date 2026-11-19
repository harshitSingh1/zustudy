# ZUSTUDY 2.0 National Launch Go / No-Go Checklist (`https://zustudy.xyz`)

Use this operational checklist to move cleanly through **Stage 1 (Soft Launch — Free Tier + Z-Coins Cosmetics)** and **Stage 2 (Controlled Paid Launch — Razorpay Live INR Checkout)**. Do not skip gates.

---

## Phase A: Domain, DNS & Edge Hosting (`https://zustudy.xyz`)

- [ ] Point `zustudy.xyz` nameservers on **`gen.xyz`** to Cloudflare.
- [ ] Configure Cloudflare Workers Builds (`npm run build`, `npx wrangler deploy`, Node 20/24) with `wrangler.jsonc` using `assets.directory: "./dist"` and `assets.not_found_handling: "single-page-application"` (no `public/_redirects` file).
- [ ] Add **only** client-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Cloudflare Workers Build environment variables.
- [ ] Attach `zustudy.xyz` as a Worker Custom Domain, add a proxied `www` DNS record (`AAAA 100::`), and create the Cloudflare **Single Redirect Rule** (`www.zustudy.xyz` -> `https://zustudy.xyz` `301`, preserve query string).
- [ ] Enable **SSL/TLS Full (Strict)** and **Always Use HTTPS**.
- [ ] Verify `curl -sI https://zustudy.xyz` returns `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Cache-Control: no-cache, no-store, must-revalidate` on `/`, `/index.html`, `/sw.js`, and `/registerSW.js`.
- [ ] Verify `https://zustudy.xyz/robots.txt`, `https://zustudy.xyz/sitemap.xml`, and SPA deep-link routes (`https://zustudy.xyz/privacy`, `https://zustudy.xyz/terms`, `https://zustudy.xyz/app/dashboard`) return HTTP `200`.
- [ ] Verify zero CSP console errors across `/`, `/login`, `/app/dashboard`, `/app/membership`, and Google OAuth redirect.

---

## Phase B: Supabase Production Database, Auth & Edge Functions

- [ ] Run `supabase db push --dry-run` followed by `supabase db push` so migration `20261119000004_production_security_hardening.sql` is applied on project `ytdkzdjlpnqzkaafeaqi`.
- [ ] Run SQL sanity check confirming **0** public tables have `rowsecurity = false`.
- [ ] Confirm `public.commerce_settings` shows `COMMERCE_LIVE_ENABLED = false`, `RAZORPAY_INTERNATIONAL_ENABLED = false`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION = false` (`is_server_locked = true`).
- [ ] Set Supabase Edge Function secrets:
  - `ALLOWED_ORIGINS="https://zustudy.xyz,https://www.zustudy.xyz"`
  - `COMMERCE_LIVE_ENABLED="false"`
  - `RAZORPAY_INTERNATIONAL_ENABLED="false"`
  - `ENABLE_SUBSCRIPTION_COIN_REDEMPTION="false"`
- [ ] Deploy all 6 Edge Functions (`get-checkout-summary`, `validate-coupon`, `create-razorpay-order`, `verify-razorpay-payment`, `get-membership-status`, and `razorpay-webhook --no-verify-jwt`).
- [ ] Configure Supabase Auth **Site URL** (`https://zustudy.xyz`) and **Redirect URLs** (`/auth/callback`, `/reset-password`, `/verify`).
- [ ] Configure custom SMTP (SPF, DKIM, DMARC on `zustudy.xyz`) in Supabase Auth for reliable national OTP & password-reset delivery.
- [ ] Update Google Cloud OAuth 2.0 Authorized Origin (`https://zustudy.xyz`) and Redirect URI (`https://ytdkzdjlpnqzkaafeaqi.supabase.co/auth/v1/callback`).
- [ ] Verify at least one production founder account exists in `public.admin_users` and confirm non-admin accounts receive denied access on `/app/admin`.
- [ ] Enable Supabase daily database backups (and PITR before paid launch).

---

## Phase C: Security, Hygiene & Performance Verification

- [ ] Run `bun audit` (or CI OSV-Scanner) on `bun.lock` and resolve any Critical/High runtime vulnerabilities.
- [ ] Confirm forged `POST` to `razorpay-webhook` with invalid signature returns `401` and inserts **0** rows in `public.payment_webhook_events`.
- [ ] Confirm direct authenticated PostgREST `INSERT`/`UPDATE` attempts against `user_membership_entitlements`, `coin_wallets`, `coin_ledger`, and `commerce_settings` are denied (`403`).
- [ ] Configure Cloudflare WAF rate limiting on auth/OTP routes and commerce Edge Function endpoints.
- [ ] Run real-device mobile smoke test (Android Chrome + iOS Safari) on `https://zustudy.xyz`:
  - Onboarding -> Planner -> Focus Timer -> 50-MCQ Quiz -> Mistake Notebook -> IQ Arena -> Light/Dark toggle -> English/Hindi/Hinglish switch -> Offline PWA reload.
- [ ] Run Lighthouse mobile & desktop audit on `https://zustudy.xyz` and log actual baseline scores.
- [ ] Submit `https://zustudy.xyz/sitemap.xml` in Google Search Console and verify `/app/*` and `/admin/*` are excluded via `robots.txt` + `noindex`.

---

## Phase D: Legal, Privacy & Student Compliance (Pre-Soft-Launch & Pre-Paid-Launch)

- [ ] Replace all explicit legal placeholders in `src/features/landing/pages/LegalPage.tsx` (`[Operator Legal Entity Name]`, `[Registered Business Address]`, `[Grievance Officer Name & Email]`, `[Jurisdiction]`) and redeploy.
- [ ] Verify active support/grievance inbox (e.g., `support@zustudy.xyz` / `grievance@zustudy.xyz`) is receiving emails.
- [ ] Obtain legal counsel sign-off on `/terms`, `/privacy`, Community Guidelines, and Prepaid Refund Policy before enabling paid plans.
- [ ] Obtain CA/tax advisor sign-off on GST registration threshold, SAC code, GST-inclusive/exclusive pricing display, and invoice generation.
- [ ] Schedule implementation of `delete-user-account` Edge Function and DPDP Rules 2025 Rule 10 (under-18 verifiable parental consent) well ahead of May 13, 2027.

---

## Phase E: Soft Launch Gate (Free Tier + Z-Coins Cosmetics)

- [ ] Phases A, B, C, and soft-launch items in Phase D are 100% green.
- [ ] Confirm `/app/membership` clearly displays coming-soon / checkout-paused notice while `COMMERCE_LIVE_ENABLED=false` (zero broken Razorpay buttons).
- [ ] Confirm Z-Coins cosmetics purchase & permanent equip work smoothly while Z-Coins-to-Pro passes remain locked (`ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`).
- [ ] Open `https://zustudy.xyz` to initial student cohort (100–500 students) and monitor Auth signup success, sync latency, and error logs for 48–72 hours.

---

## Phase F: Razorpay TEST-Mode Verification & Controlled Paid Launch Gate

- [ ] Complete Razorpay Merchant KYC, bank settlement verification, and `https://zustudy.xyz` website approval.
- [ ] Register TEST webhook on Razorpay Dashboard (`payment.captured`, `order.paid`, `payment.failed`, `refund.processed`) and pass all 8 scenarios in `PAYMENT_AUDIT.md` Section 4.
- [ ] Swap Supabase Edge Function secrets from `rzp_test_*` to `rzp_live_*` and Live `RAZORPAY_WEBHOOK_SECRET`, and register the Live webhook URL in Razorpay Live Dashboard.
- [ ] Enable `COMMERCE_LIVE_ENABLED="true"` in Supabase secrets AND via Admin Commerce Center (keep `RAZORPAY_INTERNATIONAL_ENABLED="false"` and `ENABLE_SUBSCRIPTION_COIN_REDEMPTION="false"` until separately approved).
- [ ] Execute 1 real ₹1 / founder live purchase -> confirm instant Pro activation -> issue full refund from Razorpay Dashboard -> confirm automatic Pro revocation via `refund.processed` webhook.

---

## Phase G: Post-Launch 24h / 7d Monitoring & Rollback Triggers

- **24-Hour Checks**:
  - Auth OTP delivery rate & Google OAuth completion rate.
  - Zero unhandled `5xx` spikes in Supabase Edge Function logs.
  - Zero `processing_error` rows in `public.payment_webhook_events`.
  - Daily reconciliation: Razorpay captured revenue === `public.membership_payments` (`status = 'captured'`).
- **Immediate Rollback / Kill-Switch Triggers**:
  - Any discrepancy between Razorpay captured payments and granted `membership_periods` -> immediately run `supabase secrets set COMMERCE_LIVE_ENABLED="false"`.
  - Any auth loop, CSP regression, or PWA cache corruption -> immediately roll back Cloudflare Pages / Netlify deployment to previous green build.
