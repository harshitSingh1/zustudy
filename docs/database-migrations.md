# ZUSTUDY — Database Migrations Guide

## 1. Migration Files
All SQL migrations are stored in `supabase/migrations/` in chronological order:
- `supabase/migrations/20261107000001_initial_zustudy_schema.sql`: Normalized tables, primary keys, foreign keys, check constraints, and indexes.
- `supabase/migrations/20261107000002_rls_and_security_policies.sql`: Row Level Security (`ENABLE ROW LEVEL SECURITY`) and access policies across all 20 tables.

## 2. Applying Migrations via Supabase CLI
```bash
# Start local Supabase stack (requires Docker)
npx supabase start

# Apply all pending migrations to local database
npx supabase db reset

# Link to remote Supabase project and push migrations
npx supabase link --project-ref <your-project-id>
npx supabase db push

# Check migration status
npx supabase migration list
```

## 3. Generating TypeScript Database Types
```bash
npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
```
