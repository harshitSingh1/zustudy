# Dynamic Knockout v2 — staging gate

## Current scope
- 91 deterministic bilingual templates: 27 SM, 42 QA, 22 VR.
- 15 questions in 120 seconds; 5 SM / 6 QA / 4 VR; ten rating bands.
- Server-only generation and answer keys; immutable private match snapshot, best-effort avoidance of previous 20 matches per player, legacy match lookup retained.
- New frontend category labels and completed-match review. Existing rating and scoring formula retained.
- Still pending: full 150-template target, complete independent mathematical review, admin configuration UI, subject-specific virtual opponent calibration, load/storage benchmark, local/demo dynamic generator.

## Staging only
1. Apply 20261124000011 and 20261124000012 after checking the Supabase CLI target is staging. New feature flag defaults to false.
2. Run supabase/tests/dynamic_knockout_v2_validation.sql as postgres in staging. The script is read-only and rolls back. It checks 1000 seeds per template, independent calculations for selected templates, 1000 match blueprints and privileges. If the editor times out use a direct staging PostgreSQL connection and run the script through psql with ON_ERROR_STOP=1.
3. Run npm run typecheck, npm run build, and npm test -- --testTimeout=30000 --maxWorkers=1 tests/leagueAndKnockout.test.tsx tests/quizCrossDeviceSync.test.ts tests/membershipAccountSwitchIsolation.test.ts. Keep the static MCQ release gate off. Confirm staging env, not production.
4. Enable ONLY after checks pass in staging SQL Editor:
   UPDATE public.knockout_v2_config SET enabled=true WHERE singleton;
5. Play two real-player matches from separate authenticated accounts, and two bot matches. Verify same question IDs/stems/options/order, 15-second human-only matchmaking, timer, skip, refresh/reconnect, expiry, forfeit, scoring and rating changes exactly once, no answer leakage during live match, complete bilingual review. Repeat legacy match with flag off. Check that weekly/biweekly League, Sprint and existing account data still work.
6. Inspect generated question quality in multiple rating bands; measure generation time, completion time and storage size. This is a release blocker, not an optional exercise.

## Rollback
UPDATE public.knockout_v2_config SET enabled=false WHERE singleton;

This stops assigning generated sets to new matches. Existing generated matches must retain the snapshot and scoring functions, so do not drop the new tables/functions or delete historical matches. Do not enable production until staging verification and remaining scope are explicitly accepted.

## Notes
The two migrations on this feature branch were amended before staging application. Do not replay or rewrite a migration already applied to an environment; if already applied use a new corrective migration. No production deployment or database push is included in this branch.
