# Google OAuth Configuration Guide

## 1. Overview
ZUSTUDY integrates Google OAuth via `supabase.auth.signInWithOAuth({ provider: 'google' })` in `src/services/auth/authService.ts`. No Google OAuth client secrets are ever stored in the frontend repository.

## 2. Google Cloud Console Setup
1. Open **Google Cloud Console** → **APIs & Services** → **OAuth consent screen**.
2. Configure the application name (`ZUSTUDY`), support email, and scopes (`.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid`).
3. Navigate to **Credentials** → **Create Credentials** → **OAuth client ID** → **Web application**.
4. Add **Authorized JavaScript origins**:
   - Local development: `http://localhost:3000`
   - Production: `https://your-production-domain.example.com`
5. Add **Authorized redirect URIs**:
   - `https://<your-project-ref>.supabase.co/auth/v1/callback`
6. Copy the generated **Client ID** and **Client Secret**.

## 3. Supabase Dashboard Configuration
1. Open **Supabase Dashboard** → **Authentication** → **Providers** → **Google**.
2. Enable **Sign in with Google**.
3. Paste the **Client ID** and **Client Secret** from Google Cloud Console (stored securely on Supabase's backend).
4. Open **Authentication** → **URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (local) or your production HTTPS origin.
   - Add **Redirect URLs**:
     - `http://localhost:3000/app/dashboard`
     - `http://localhost:3000/verify`
     - `http://localhost:3000/reset-password`
     - `https://your-production-domain.example.com/**`

## 4. Callback Safety in ZUSTUDY
- `buildSafeCallbackUrl` and `validateInternalRedirectPath` ensure that only relative internal routes starting with `/` (and never `//`, `http:`, `https:`, or `javascript:`) are accepted after OAuth sign-in.
- Profile creation on OAuth callback is idempotent (`ON CONFLICT (id) DO NOTHING`), preventing duplicate profile errors or overwriting user-edited academic profiles.
