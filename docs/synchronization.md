# ZUSTUDY — Synchronization Outbox & Conflict Resolution

## 1. Outbox Processing Architecture
- **Coalescing Queue (`syncQueue.ts`)**: Repeated local updates to the same entity are coalesced in-place; a `CREATE` followed by `DELETE` before remote sync removes the entry from the outbox.
- **Dependency Ordering (`orderSyncOperationsByDependency`)**: Operations are sorted by parent-child priority (`profile` -> `subject` -> `timetable` -> `study_session` -> `goal` -> `mission` -> `quiz_attempt` -> `mistake` -> `saved_question` -> `revision_schedule` -> `xp_transaction`) so foreign-key dependencies are always satisfied first.
- **Idempotency & Retries**: Failed operations remain in the outbox until remote success is confirmed. Transient errors use bounded exponential backoff (`computeRetryBackoffMs`), while `AUTH_REQUIRED` and `PERMISSION_DENIED` halt immediately.

## 2. Conflict Resolution Policies (`conflictResolver.ts`)
- `quiz_attempt` & `study_session`: `IMMUTABLE_LOG` — finalized attempts and completed focus sessions are never overwritten.
- `xp_transaction`: `IMMUTABLE_LOG` — deduplicated by `(user_id, event_id)` primary key.
- `timetable`: `MERGE_SCHEDULES` — locked or completed blocks are protected against silent overwrites.
- `profile` & preferences: `LAST_WRITE_WINS` by ISO timestamp.
