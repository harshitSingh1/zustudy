# ZUSTUDY — Safe Local-to-Cloud Data Migration

## 1. Migration Workflow (`src/services/migration/`)
1. **Read-Only Inventory (`localDataScanner.ts`)**: Scans all local stores, deduplicates IDs, filters malformed records, and computes byte estimates.
2. **Migration Preview (`migrationPlanner.ts`)**: Generates a 12-step dependency-ordered migration preview for user confirmation.
3. **Resumable Batch Executor (`migrationExecutor.ts`)**:
   - **Strict Authentication Guard**: Refuses to upload any private records if the user is unauthenticated or using `demo-user` / `demo-student`.
   - **Per-Record Checkpointing**: Persists migrated record keys in `localStorage` so interrupted migrations resume without duplicating records.
   - **Non-Destructive**: Original local records are 100% preserved after migration for offline availability.
