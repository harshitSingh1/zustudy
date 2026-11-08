# ZUSTUDY — Repository Strategy & Data Boundary

## 1. Domain Boundary Principles
- **Zero Direct Supabase Calls in UI**: Components and pages interact exclusively with Zustand stores and domain services.
- **Authoritative Local Persistence**: `VersionedStore` (`window.localStorage`) remains the immediate local store so offline study actions never block on network latency.
- **Explicit Mappers**: `src/services/repositories/supabase/mappers.ts` translates between snake_case PostgreSQL rows and camelCase TypeScript domain records.
- **Typed Error Translation**: `src/lib/supabase/errors.ts` converts PostgREST/PostgreSQL error codes (`42501`, `23505`, `23503`, `PGRST301`) into typed `SupabaseBackendError` instances with `isRetryable` classification.
