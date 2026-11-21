# ZUSTUDY — Data Recovery & Account Isolation Report

**Objective:** Recover or reconcile legitimate student records safely across devices and browser sessions without ever merging accounts, overwriting real student progress with default values, or deleting production records.

---

## 1. Non-Negotiable Data Safety Guarantees
1. **Zero Destructive Operations:** No `DROP TABLE`, `TRUNCATE`, or bulk `DELETE` of student profiles, sessions, quizzes, XP, achievements, or league scores.
2. **Strict Identity Ownership:** Every local record is evaluated against its owning `userId` via `isLegacyOrActiveOwner(record.userId, cleanUid)` in `src/services/sync/localToRemoteReconciler.ts`. Foreign UUID records belonging to another student are **strictly ignored and never uploaded or merged**.
3. **Never Overwrite Authoritative Remote Data with Defaults:** Remote hydration (`remotePullService.ts`, `localIqArenaRepository.ts`, `leagueRepository.ts`, `communityRepository.ts`) merges/upserts by canonical primary key or idempotent `event_id` and preserves higher personal bests, earned XP transactions, and customized avatars.
4. **Incident Account Preservation:** Revoking unauthorized admin privileges from `555ad668-c421-4987-a51d-5dd5b240c46a` (`harsh`) removes **only** its row from `public.admin_roles`, leaving its `auth.users` account, `profiles` row, and 100% of student learning records completely untouched.

---

## 2. Read-Only Local Diagnostic Export (`exportUnreconciledLocalDiagnostics`)
Added `exportUnreconciledLocalDiagnostics(userId)` in `src/services/sync/localToRemoteReconciler.ts`:
- Inspects every local store (`academic_profiles`, `user_preferences`, `user_subjects`, `timetable_blocks`, `study_sessions`, `study_goals`, `user_missions`, `quiz_attempts`, `mistake_notebook`, `saved_questions`, `revision_schedules`, `xp_transactions`, `achievements`, `daily_subject_stories`, `daily_subject_targets`, `study_activity_records`, and `pendingSyncOutboxCount`).
- Separates **owned/legacy records** (`subjectsOwnedOrLegacy`, `studySessionsOwnedOrLegacy`, etc.) from **foreign UUID records** (`subjectsForeignUuid`) so support/admin tooling can diagnose browser-local unsynced data with zero mutation and zero risk of cross-account merging.

---

## 3. Idempotent Reconciliation & Account Switching
- **Namespace Isolation:** Switching accounts invokes `resetAllStudentStoresForIdentityTransition(nextUserId)`, which switches the `localStorage` namespace to `uid::...`, clears in-memory Zustand stores (including `useAdminStore`), and reloads the active user's namespace.
- **Idempotent Upserts:** `reconcileLocalStudentDataToSupabase(authUser)` uses deterministic UUIDs / `event_id` keys so re-running reconciliation after offline recovery or repeated logins produces **zero duplicate rows** (verified in Scenario 5 of `tests/twoAccountFullRecoveryIntegration.test.ts`).
- **Admin Telemetry Truthfulness:** `fetchAdminStudentDetail` in `src/services/admin/adminUserRepository.ts` now returns `dataStatus: 'loaded' | 'missing_record' | 'permission_denied' | 'sync_error'` and `syncWarnings[]`, surfaced in `AdminUserDetailPage.tsx` so an unsynced or permission-blocked record is never mistaken for genuine zero activity.

---

## 4. Verification Boundary
- **Verified Locally:** Idempotent offline sync, foreign-UUID isolation, `exportUnreconciledLocalDiagnostics`, clean device `localStorage.clear()` remote hydration, and non-destructive SQL migration syntax are verified locally via automated tests.
- **Pending Production Verification:** After deploying `20261120000003` and the frontend build to production, sign in as Harshit Singh (`a4f8892c-0218-4bef-bbb1-431f963fbbdc`) in a clean browser/incognito window to confirm live XP, level, achievements, avatar, and study history match across devices.
