# ZUSTUDY — Supabase Backend Architecture

## 1. Architectural Overview
ZUSTUDY uses a **Local-First + Cloud-Ready Hybrid Architecture**. All UI components and Zustand stores interact strictly with domain repository interfaces (`src/services/repositories/interfaces/*`). Direct Supabase SDK calls from React components are prohibited.

- **Client Singleton**: `src/lib/supabase/client.ts` manages a single `SupabaseClient<Database>` instance configured via `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **Configuration Validation**: `src/lib/supabase/config.ts` validates URLs and keys at startup without crashing the app, rejects placeholder values, and blocks `service_role` keys from ever running in the browser.
- **Real Health Probing**: `checkSupabaseHealth()` verifies actual database connectivity by executing a lightweight head query against `public.taxonomy_exams` rather than assuming connectivity based on environment variables alone.

## 2. Environment Setup
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase Project Settings > API.
3. Never place the `service_role` secret in any `VITE_*` variable or frontend file.

## 3. Feature Availability Matrix (Prompt 21 vs Prompt 22)
| Capability | Status in Prompt 21 | Notes |
| :--- | :--- | :--- |
| Local-First Offline Operation | **Active** | Full functionality without internet or Supabase |
| PostgreSQL Schema & Migrations | **Prepared** | 20 tables + constraints + indexes in `supabase/migrations/` |
| Row Level Security (RLS) | **Prepared** | Strict `auth.uid() = user_id` ownership policies |
| Published Question Bank Reads | **Backend-Ready** | Public read of `status = 'published'` questions |
| Outbox Sync & Migration Engine | **Prepared** | Requires authenticated session from Prompt 22 |
| User Login / Signup / OAuth UI | **Pending (Prompt 22)** | Planned for Prompt 22 Authentication phase |
