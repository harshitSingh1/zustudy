# ZUSTUDY — Staging Cross-Device Persistence and Free/Pro Audit (2026-11-21)

**Scope:** Work on `fix/staging-social-match-lifecycle` only. Do not merge to `main`, deploy to production, reset staging, or claim all pages synced until two-device verification succeeds.

## Current verification

- Weekly/Biweekly League standings and scoring reported functional by user.
- All 60 practice opponents seeded and active; six in each tier; no overlap with real `league_profiles.student_id`; live 1v1 works.
- Local Vitest targeted League suite passed 10/10 before the changes below.
- No claim of end-to-end cross-device completeness: local-only browser state cannot automatically appear on a different device without a successful authenticated remote write and read.

## Existing authoritative remote backing

| Module | Remote data / existing plumbing | Remaining verification |
|---|---|---|
| Auth, onboarding, student preferences | Supabase Auth; `profiles`, `academic_profiles`, `user_preferences` | Two-device profile, language and theme changes |
| Subjects, timetable, study goals | `user_subjects`, `user_subject_topics`, `timetable_blocks`, `study_goals` | Cross-device updates/deletions and offline edits |
| Focus and study history | `study_sessions`, `study_activity_records` | Complete focus sessions, historical totals |
| Practice and revision | `quiz_attempts`, `mistake_notebook_entries`, `saved_questions`, `revision_schedules` | Resume in-progress quiz, submitted results, saved notes |
| XP, achievement unlocks and avatar | `xp_transactions`, `gamification_profiles` (personalization + unlocked arrays) | Avatar frame/equipment, achievement union, XP after refresh |
| Missions | `mission_instances` | Verify UUID-owned mission completion sync to fresh device |
| League & 1v1 | `league_profiles`, `league_seasons`, `league_participations`, `league_matches`, `league_match_answers` | New device match history, tier/rating and season attempts |
| Study Rooms, friends, notifications | Supabase social tables and RPCs | Permissions, persistent notifications across browsers |
| Membership entitlements | `user_membership_entitlements` RLS, server `get_current_user_membership()` | Free/Pro grants/expiry, server enforcement on EVERY premium operation |

## Bugs fixed in this staging branch

1. Practice UI: hint reveal, mark-for-review, pause/resume, and ownership takeover now enqueue `quiz_attempt` updates for remote sync, matching answer and submission updates.
2. Quiz remote hydration: formerly ignored newer in-progress remote answers if a local in-progress attempt existed. Now uses `updatedAt`, never downgrades a finalized result to in-progress, and preserves newer unsynced local work.
3. Identity isolation: remote pull captures the storage namespace before the asynchronous query and discards stale results on account changes, rather than writing Account A data into Account B's cache.
4. Membership: async entitlement hydration uses an epoch to prevent a delayed Account A response from overwriting Account B's Free/Pro privileges.
5. Missions: remote pull now includes `mission_instances`, and the Consistency/Missions store resolves the authenticated UUID rather than hard-coded `DEMO_USER_ID`.
6. Consistency preference and Comeback Mode snapshots: added owner-only RLS schema (`00022`), queued writes, and timestamp-based cloud hydration, pending staging deployment and test.
7. Added regression unit tests for quiz reconciliation across devices and delayed Free/Pro entitlement responses.

## Important unverified or incomplete areas

- **Full cloud coverage is NOT achieved.** Migration `20261121000022_user_consistency_snapshots.sql` now adds a tightly restricted `user_module_snapshots` table for Consistency preferences and Comeback Mode, with owner-only RLS and a last-write guard. Frontend writes use the existing retryable sync outbox, and account hydration reads only its own snapshots. **This is committed but NOT DEPLOYED/TESTED in staging.** Motivational notifications and some focus/planner/revision UI preferences remain browser-local. Never imply they will survive a device switch until implemented and verified.
- **Free/Pro security:** UI gating is not a database security boundary. The current membership RLS protects membership records from normal user writes and the backend has an entitlement helper for quota and topic limit, but each premium data-mutation RPC and each premium source read still needs an actual authenticated Free-vs-Pro negative test. Avoid inventing an entitlement grant by modifying the browser.
- **Legacy demo/local-only data:** data created without an authenticated Supabase account is not yet guaranteed to transfer across devices. Authenticate and verify sync before clearing browser storage.
- **Offline:** failed mutations are queued locally. Clearing local browser storage before the outbox syncs can irretrievably remove unuploaded changes.
- **No absolute “never lost” promise:** successful remote writes, backups, RLS policies, conflict resolution, versioning, and two-device testing must all pass to support such a claim.

## Staging acceptance tests (must be recorded before production approval)

1. Sign in as authenticated Account A on browser/device 1; create onboarding profile, change avatar and preferences, save a question, answer a topic quiz halfway, mark a question, pause the quiz, create a goal, earn XP/achievement, and complete a mission.
2. Confirm the outbox drains and Supabase tables have matching rows for A; do not clear device 1 cache.
3. Sign in as A on an independent clean browser/device 2; verify every snapshot and progress state matches, resume/complete the quiz, modify avatar and a saved note.
4. Return to device 1 and force a fresh authenticated sync; verify the new state appears without overwriting completed results or earned unlocks.
5. Sign in as Account B on the same browser and independently on another device; verify none of A's personal information or paid entitlements render for B.
6. As verified Free, test only 25 topic questions, standard planner horizons, one public room and no private room creation, no Pro-only cosmetics or endless mode. Repeat with server-granted Pro, then server-expire Pro and verify downgrade without deleting historic content.
7. Network-offline edit, reconnect, verify outbox success and remote hydration. Verify proper errors on intentionally blocked RLS operations.
8. Ensure production `ytdkzdjlpnqzkaafeaqi` has never been linked, mutated, or deployed.

**Release rule:** No production deployment until every area is verified, not merely typechecked or covered by a local-only test.
