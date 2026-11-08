# ZUSTUDY — 07. Data Integrity, Sync, Backup/Restore & Migration Audit Report

## 1. Local Persistence & Schema Versioning
- **Storage Envelopes**: Local repositories persist versioned JSON envelopes with defensive parsing (`safeParseJson`) so corrupted or manually tampered `localStorage` keys fall back safely to default state rather than throwing unhandled render exceptions.
- **Deterministic IDs & Idempotency**:
  - Sync outbox operations generate stable `idempotencyKey` values (`createSyncOperation` in `src/services/sync/syncQueue.ts`).
  - Gamification XP awards (`XpTransactionRecord`) carry a deterministic `eventId` (`unique(user_id, event_id)` in PostgreSQL) so retrying a sync batch or re-running achievement evaluation never awards duplicate XP.

---

## 2. Dependency-Ordered Outbox Synchronization (`src/services/sync/`)
- **Topological Entity Ordering**: `orderSyncOperationsByDependency()` guarantees parent entities are uploaded before dependent child entities:
  1. `profile`
  2. `subject`
  3. `timetable` / `goal` / `mission`
  4. `study_session` / `quiz_attempt` / `mistake` / `saved_question` / `revision_schedule`
  5. `xp_transaction` / `notification_preference` / `tour_state`
- **Partial Failure Preservation**: If a network timeout or transient error occurs mid-batch, applied operations are removed from the outbox while failed and remaining operations are preserved with incremented `retryCount` and exponential backoff (`computeRetryBackoffMs`).

---

## 3. Workspace Backup Export/Restore & Local-to-Cloud Migration
- **JSON Workspace Backup (`src/services/storage/backupRestoreService.ts`)**:
  - Exports all `zustudy_*` workspace keys with a schema version header and timestamp.
  - Validates backup structure before restoring and preserves existing keys on invalid payload rejection.
- **Local-to-Cloud Migration (`src/services/migration/`)**:
  - `scanLocalStudentData()` inventories all local subjects, sessions, goals, quizzes, mistakes, and XP records.
  - `executeLocalToCloudMigration()` requires a verified authenticated Supabase UUID (rejecting `demo-student` or unauthenticated callers), records resumable checkpoints, skips already-migrated records idempotently, and never deletes local data on cloud upload failure.
