# ZUSTUDY 2.0 Production Deployment Guide (`https://zustudy.xyz`)

**Production Domain:** `https://zustudy.xyz`  
**Domain Registrar:** `gen.xyz`  
**Recommended Static Edge Host:** Cloudflare Pages (primary recommendation for India PoP latency, built-in WAF, free Universal SSL, and native support for `public/_redirects` and `public/_headers`) or Netlify.  
**Backend:** Supabase (`ytdkzdjlpnqzkaafeaqi`) — PostgreSQL + Auth + Realtime + 6 Deno Edge Functions.

---

## 1. Architecture Topology

- **Frontend SPA + PWA**: Built via `npm run build` into `dist/` (Vite 7 + `vite-plugin-pwa`), served from `https://zustudy.xyz` over HTTPS/HTTP3 with `public/_headers` (CSP, HSTS, immutable `/assets/*`, `no-cache` on `/index.html` and `/sw.js`) and `public/_redirects` (`www` -> apex 301 + SPA fallback `/* /index.html 200`).
- **Backend & Database**: Supabase PostgreSQL with 18 sequential migrations (`supabase/migrations/20261113000001_...` through `20261119000004_production_security_hardening.sql`), 86 RLS-protected tables, and 6 Edge Functions under `supabase/functions/`.
- **Safe Default Launch Policy**: All three commerce monetization switches start `false` in production:
  - `COMMERCE_LIVE_ENABLED=false`
  - `RAZORPAY_INTERNATIONAL_ENABLED=false`
  - `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`

---

## 2. Step 1 — DNS & SSL Setup (`gen.xyz` -> Cloudflare Pages)

### Option A (Recommended): Cloudflare DNS + Cloudflare Pages
1. Create a free/Pro Cloudflare zone for `zustudy.xyz`.
2. In your **`gen.xyz`** registrar dashboard, replace the default nameservers with the two nameservers assigned by Cloudflare. Wait for propagation (`dig NS zustudy.xyz`).
3. Connect the ZUSTUDY Git repository to **Cloudflare Pages**:
   - **Framework preset**: Vite
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node version**: `20` or `24` (`NODE_VERSION=24`)
4. Configure **Build Environment Variables** in Cloudflare Pages (client-safe `VITE_*` only — NEVER place secrets here):
   - `VITE_SUPABASE_URL=https://ytdkzdjlpnqzkaafeaqi.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=<your-supabase-publishable-anon-key>`
5. In Cloudflare Pages -> **Custom domains**, add both:
   - `zustudy.xyz` (primary apex domain)
   - `www.zustudy.xyz` (automatically redirects `301` to `https://zustudy.xyz/:splat` via `public/_redirects` and/or Cloudflare Redirect Rule)
6. In Cloudflare **SSL/TLS**:
   - Set Encryption Mode to **Full (Strict)**.
   - Enable **Always Use HTTPS** and **Automatic HTTPS Rewrites**.
   - Enable **HSTS** (already declared in `public/_headers`: `max-age=31536000; includeSubDomains; preload` — enable `preload` only after confirming all subdomains use HTTPS).

### Option B: Direct DNS at `gen.xyz` -> Netlify
1. Connect Git repo to Netlify (`npm run build`, publish dir `dist`, same `VITE_SUPABASE_*` env vars).
2. Add custom domain `zustudy.xyz` (primary) and `www.zustudy.xyz` (alias).
3. In `gen.xyz` DNS records:
   - Apex `@`: `A` / `ALIAS` / `ANAME` record pointing to Netlify's load balancer IP (`75.2.60.5`) as instructed by Netlify UI.
   - `www`: `CNAME` pointing to `<your-site>.netlify.app`.
4. Provision Netlify Let's Encrypt SSL certificate and confirm `public/_redirects` and `public/_headers` are applied in the deploy log.

---

## 3. Step 2 — Supabase Database Migrations (`20261119000004` Included)

Ensure all 18 migrations (including the new `20261119000004_production_security_hardening.sql`) are pushed to the production Supabase project:

```bash
# 1. Authenticate Supabase CLI
supabase login

# 2. Link to production project
supabase link --project-ref ytdkzdjlpnqzkaafeaqi

# 3. Preview pending migrations before applying
supabase db push --dry-run

# 4. Apply migrations to production
supabase db push
```

### Post-Migration SQL Sanity Check (Run in Supabase SQL Editor)
```sql
-- 1. Confirm all 3 commerce launch switches are locked to false
SELECT setting_key, setting_value, is_server_locked
FROM public.commerce_settings
WHERE setting_key IN (
  'COMMERCE_LIVE_ENABLED',
  'RAZORPAY_INTERNATIONAL_ENABLED',
  'ENABLE_SUBSCRIPTION_COIN_REDEMPTION'
);

-- 2. Confirm 0 public tables lack RLS
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public' AND rowsecurity = false;

-- 3. Confirm coin_ledger immutability trigger and membership_periods unique index exist
SELECT tgname FROM pg_trigger WHERE tgname = 'trg_prevent_coin_ledger_mutation';
SELECT indexname FROM pg_indexes WHERE indexname = 'idx_membership_periods_order_id_unique';
```

---

## 4. Step 3 — Supabase Edge Functions & Secrets Deployment

### 4.1 Set Production Secrets (Never Commit Real Values)
```bash
# Safe launch defaults (keep false for soft launch!)
supabase secrets set \
  ALLOWED_ORIGINS="https://zustudy.xyz,https://www.zustudy.xyz" \
  COMMERCE_LIVE_ENABLED="false" \
  RAZORPAY_INTERNATIONAL_ENABLED="false" \
  ENABLE_SUBSCRIPTION_COIN_REDEMPTION="false"

# Add Razorpay TEST credentials for pre-launch staging verification
# (Replace with live credentials ONLY after passing all Payment Audit gates)
supabase secrets set \
  RAZORPAY_KEY_ID="rzp_test_REPLACE_ME" \
  RAZORPAY_KEY_SECRET="REPLACE_WITH_TEST_SECRET" \
  RAZORPAY_WEBHOOK_SECRET="REPLACE_WITH_TEST_WEBHOOK_SECRET"
```

> Note: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by the Supabase Edge Runtime.

### 4.2 Deploy All 6 Edge Functions
```bash
supabase functions deploy get-checkout-summary
supabase functions deploy validate-coupon
supabase functions deploy create-razorpay-order
supabase functions deploy verify-razorpay-payment
supabase functions deploy get-membership-status

# razorpay-webhook MUST be deployed with --no-verify-jwt because Razorpay
# authenticates via HMAC-SHA256 x-razorpay-signature, not a Supabase user JWT:
supabase functions deploy razorpay-webhook --no-verify-jwt
```

---

## 5. Step 4 — Supabase Auth & Google OAuth Production URLs

### Supabase Dashboard -> Authentication -> URL Configuration
- **Site URL**: `https://zustudy.xyz`
- **Additional Redirect URLs**:
  - `https://zustudy.xyz/auth/callback`
  - `https://zustudy.xyz/reset-password`
  - `https://zustudy.xyz/verify`
  - `https://zustudy.xyz/**`
- Remove any temporary staging/localhost preview URLs once production testing is complete (keep localhost only in a separate staging project if available).
- Configure custom **SMTP** (e.g., Resend / Postmark / AWS SES authenticated with SPF, DKIM, DMARC on `zustudy.xyz`) because Supabase's built-in email sender has strict hourly rate limits unsuitable for national student traffic.

### Google Cloud Console -> OAuth 2.0 Client ID (for Google Sign-In)
- **Authorized JavaScript origins**:
  - `https://zustudy.xyz`
- **Authorized redirect URIs**:
  - `https://ytdkzdjlpnqzkaafeaqi.supabase.co/auth/v1/callback`
- Complete Google OAuth Consent Screen verification (privacy policy: `https://zustudy.xyz/privacy`, terms: `https://zustudy.xyz/terms`, verified domain: `zustudy.xyz`).

---

## 6. Step 5 — Razorpay Webhook Registration (TEST Mode First)

1. In Razorpay Dashboard (toggle **Test Mode** ON):
   - Go to **Developers -> Webhooks -> Add New Webhook**.
   - **Webhook URL**: `https://ytdkzdjlpnqzkaafeaqi.supabase.co/functions/v1/razorpay-webhook`
   - **Secret**: Strong 32+ char random secret matching `RAZORPAY_WEBHOOK_SECRET` in Supabase secrets.
   - **Active Events**:
     - `payment.captured`
     - `order.paid`
     - `payment.failed`
     - `refund.processed`
2. Execute all 8 scenarios from `PAYMENT_AUDIT.md` Section 4.

---

## 7. Step 6 — Post-Deploy Smoke Verification Commands

Run these checks immediately after DNS propagates to `https://zustudy.xyz`:

```bash
# 1. Verify www -> apex 301 redirect and HTTPS headers
curl -sI https://www.zustudy.xyz | head -n 15

# 2. Verify security headers & no-cache on index.html
curl -sI https://zustudy.xyz | grep -iE "strict-transport|content-security-policy|x-frame-options|x-content-type|cache-control"

# 3. Verify robots.txt and sitemap.xml are served cleanly
curl -s https://zustudy.xyz/robots.txt
curl -s https://zustudy.xyz/sitemap.xml | head -n 20

# 4. Verify SPA deep-link fallback returns 200 OK
curl -sI https://zustudy.xyz/privacy | head -n 5

# 5. Verify forged webhook is rejected with 401
curl -s -o /dev/null -w "%{http_code}\n" -X POST \
  -H "Content-Type: application/json" \
  -H "x-razorpay-signature: invalid_sig" \
  -d '{"event":"payment.captured"}' \
  https://ytdkzdjlpnqzkaafeaqi.supabase.co/functions/v1/razorpay-webhook
# Expected output: 401
```

---

## 8. Rollback & Incident Kill-Switch Procedures

1. **Instant Payment Kill-Switch (Zero Redeploy Required, < 15 Seconds)**:
   ```bash
   supabase secrets set COMMERCE_LIVE_ENABLED="false"
   ```
   Because `loadCommerceFlags()` enforces `envEnabled && dbEnabled`, setting the server secret to `false` immediately halts new Razorpay orders across all Edge Functions while existing Pro subscribers keep uninterrupted access.
2. **Frontend Rollback**:
   - In Cloudflare Pages / Netlify -> **Deployments**, click **Rollback to previous deployment** (takes < 30 seconds). Because `/sw.js` and `/index.html` are served with `Cache-Control: no-cache`, returning students receive the rolled-back build on next reload.
3. **Database Migration Policy**:
   - Migrations are strictly additive (`20261119000004` does not drop tables or alter existing data destructively). Enable **Supabase Point-in-Time Recovery (PITR)** on Pro plan before national paid launch.

---

## 9. Recommended Production Monitoring & Alerts

- **Uptime Checks**: Monitor `https://zustudy.xyz`, `https://zustudy.xyz/robots.txt`, and Supabase Auth health endpoint every 1 minute from India (Mumbai/Bengaluru) probes.
- **Error Tracking**: Integrate Sentry (browser SDK + Edge Function error capture) before scaling paid traffic.
- **Edge WAF Rate Limits (Cloudflare)**:
  - Auth endpoints & OTP verification: throttle abusive IP bursts.
  - `validate-coupon` & `create-razorpay-order`: per-IP rate limits to block coupon brute-forcing.
- **Daily Commerce Reconciliation**: Compare Razorpay captured settlement totals against `public.membership_payments` (`status = 'captured'`) and investigate any webhook `processing_error` rows in `public.payment_webhook_events`.
