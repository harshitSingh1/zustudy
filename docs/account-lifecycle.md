# Account Lifecycle, Switching, Migration & Deletion

## 1. Local-Only to Cloud Account Upgrade
- A student can use ZUSTUDY offline in Local-Only Mode (`DEMO_USER_ID = 'demo-student'`).
- When the student signs up or logs in with Supabase Auth, `scanLocalStudentData()` and `buildMigrationPlanPreview()` inspect local records and offer an idempotent, resumable migration (`executeLocalToCloudMigration`) to upload their records under their verified `auth.uid()`.
- 100% of local study records are preserved on the device after migration completes.

## 2. Account Switching & Ownership Conflict Protection
- When the active authenticated identity changes (`handleAccountIdentityTransition`):
  1. `syncEngine.setActiveAuthenticatedUser(nextUserId)` increments `sessionEpoch`, immediately cancelling any in-flight sync batch from the previous user.
  2. Any pending outbox operations stamped with User A's `ownerUserId` are skipped (`skippedOwnershipMismatchCount`) and never uploaded under User B's session.
  3. `detectLocalDataOwnershipConflict` checks prior migration checkpoints and record ownership markers; if local data belongs to User A and User B signs in, automatic migration is blocked (`status = 'ownership_conflict'`) unless the user explicitly confirms transfer after exporting a backup.

## 3. Safe Logout
- Calling `signOut()` signs out of Supabase Auth, resets `useAuthStore` to `local_only`, pauses remote sync, and preserves all local study data and pending outbox items.

## 4. Account Deletion & Privacy Controls
- `AccountPrivacyAndDeletionCard` provides 1-click full JSON backup export (`createStudentBackup`).
- Permanent cloud account deletion requires typing `DELETE MY ACCOUNT` and invokes a server-side Edge Function (`delete-user-account`) that verifies the caller's JWT and executes `supabaseAdmin.auth.admin.deleteUser(user.id)` (which cascades across `public.profiles` and all 15 child tables while leaving global `questions` and `taxonomy_*` untouched).
- If the Edge Function is not yet deployed, the UI reports `server_function_unavailable` honestly and never fakes deletion.
