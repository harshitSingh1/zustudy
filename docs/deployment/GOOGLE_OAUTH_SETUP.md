# ZUSTUDY — Google OAuth & Email OTP Configuration Guide

This document provides step-by-step instructions for enabling **Google OAuth** and **6-Digit Email OTP Verification** in your Supabase project and Google Cloud Console.

---

## 1. Why `"Unsupported provider: provider is not enabled"` Happens

When clicking **Continue with Google**, if Supabase returns:

```json
{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}
```

**Root Cause:**
1. The frontend application correctly invokes `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } })`.
2. However, the **Google provider** is still toggled **OFF** inside the external **Supabase Dashboard -> Authentication -> Providers -> Google** configuration.
3. ZUSTUDY catches this provider error and displays a localized, user-friendly message (`"Google sign-in is temporarily unavailable. Please try again later or use email and password."`) instead of exposing raw JSON to students.

---

## 2. Architecture & Credential Reference

Never confuse client-side environment variables with server-side OAuth credentials.

| Value | Where It Is Configured | Safe in Frontend `.env`? | Purpose |
|---|---|---|---|
| **Supabase Project URL** (`VITE_SUPABASE_URL`) | `.env` / Deployment Environment Variables | **Yes** (Public endpoint) | Connects the browser SDK to your Supabase project (`https://<project-ref>.supabase.co`). |
| **Supabase Anon Key** (`VITE_SUPABASE_ANON_KEY`) | `.env` / Deployment Environment Variables | **Yes** (Public anon key enforced by RLS) | Authenticates public client requests under Row Level Security. |
| **Google OAuth Client ID** | Google Cloud Console -> Supabase Dashboard (`Auth -> Providers -> Google`) | **Not required in frontend** (Managed by Supabase Auth) | Identifies your application to Google's OAuth 2.0 server. |
| **Google OAuth Client Secret** | Google Cloud Console -> Supabase Dashboard (`Auth -> Providers -> Google`) | **NEVER** (Strictly confidential) | Used server-side by Supabase Auth to exchange authorization codes for tokens. Never place in `.env` or frontend code. |
| **Supabase Callback URL** | Copy from Supabase Dashboard -> Paste into Google Cloud Console **Authorized redirect URIs** | N/A | `https://<project-ref>.supabase.co/auth/v1/callback` — Where Google redirects after the user approves sign-in. |
| **App Redirect URLs** | Supabase Dashboard (`Authentication -> URL Configuration -> Redirect URLs`) | N/A | `<app-origin>/auth/callback` — Where Supabase redirects the browser after establishing the session. |

---

## 3. Step-by-Step Setup Instructions

### Step 1 — Copy Your Supabase Callback URL
1. Sign in to the [Supabase Dashboard](https://supabase.com/dashboard) and select your ZUSTUDY project.
2. Navigate to **Authentication -> Providers -> Google**.
3. Copy the **Callback URL (for OAuth)** displayed in the panel:
   ```text
   https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback
   ```

### Step 2 — Configure Google Cloud Console OAuth Credentials
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select or create a Google Cloud project for **ZUSTUDY**.
3. Go to **APIs & Services -> OAuth consent screen**:
   - Choose **External**.
   - Set **App name**: `ZUSTUDY`
   - Add your support email and developer contact email.
   - Under **Authorized domains**, add `supabase.co` and your production domain.
   - Ensure scopes `.../auth/userinfo.email`, `.../auth/userinfo.profile`, and `openid` are enabled.
4. Go to **APIs & Services -> Credentials**:
   - Click **Create Credentials -> OAuth client ID**.
   - Choose **Application type**: `Web application`.
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:3000` (for local development)
     - Your preview/staging and production origins
   - Under **Authorized redirect URIs**, paste the **Supabase Callback URL** from Step 1:
     ```text
     https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback
     ```
   - Click **Create** and copy the generated **Client ID** and **Client Secret**.

### Step 3 — Enable Google Provider in Supabase Dashboard
1. Return to **Supabase Dashboard -> Authentication -> Providers -> Google**.
2. Toggle **Enable Sign in with Google** to **ON**.
3. Paste the **Client ID (for OAuth)** and **Client Secret (for OAuth)** from Step 2.
4. Click **Save**.

### Step 4 — Configure Allowed App Redirect URLs in Supabase
1. In the Supabase Dashboard, navigate to **Authentication -> URL Configuration**.
2. Set **Site URL** to your primary application origin (e.g. `https://your-production-domain.com` or `http://localhost:3000` in local dev).
3. Under **Redirect URLs**, add every allowed application callback URL:
   - Local development:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/verify`
     - `http://localhost:3000/reset-password`
   - Preview / Staging environments:
     - `https://ais-dev-6lqkd4lv736i3dlanausax-703432630141.asia-northeast1.run.app/auth/callback`
     - `https://ais-pre-6lqkd4lv736i3dlanausax-703432630141.asia-northeast1.run.app/auth/callback`
   - Production domain:
     - `https://<YOUR_PRODUCTION_DOMAIN>/auth/callback`
     - `https://<YOUR_PRODUCTION_DOMAIN>/verify`
     - `https://<YOUR_PRODUCTION_DOMAIN>/reset-password`
4. Click **Save**.

---

## 4. Configuring 6-Digit Email OTP Templates in Supabase

ZUSTUDY uses a 6-digit OTP exclusively for:
1. **Account signup email verification** (`verifyOtp({ email, token, type: 'signup' })`)
2. **Forgot-password recovery verification** (`verifyOtp({ email, token, type: 'recovery' })`)

To ensure Supabase emails include the 6-digit OTP code (`{{ .Token }}`):
1. Open **Supabase Dashboard -> Authentication -> Email Templates**.
2. In the **Confirm signup** template, include `{{ .Token }}` prominently in the email body so students receive their 6-digit signup verification code.
3. In the **Reset password** template, include `{{ .Token }}` prominently in the email body so students receive their 6-digit password recovery code.
4. Under **Authentication -> Providers -> Email**, ensure **Confirm email** is enabled and **OTP Length** is set to `6`.
