# User Ownership & Data Isolation Security

## 1. Authoritative Ownership Principle
Every private student record in PostgreSQL is owned by the authenticated user's UUID (`auth.uid()`). Client-supplied `user_id` values are never trusted over `auth.uid()`.

## 2. Database-Level Ownership Controls (Migration 003)
1. **Idempotent Profile Trigger (`public.handle_new_auth_user`)**:
   - Triggered `AFTER INSERT ON auth.users`.
   - Runs with `SECURITY DEFINER SET search_path = public` and has `EXECUTE` revoked from `PUBLIC`, `anon`, and `authenticated`.
   - Provisions `public.profiles`, `public.academic_profiles`, and `public.user_preferences` using `ON CONFLICT DO NOTHING`.
2. **Ownership Immutability Triggers (`public.prevent_user_ownership_mutation` & `public.prevent_profile_id_mutation`)**:
   - Applied `BEFORE UPDATE` on all 16 private user tables.
   - Rejects any attempt to change `user_id` or `profiles.id` with SQLSTATE `42501`.
3. **Cross-User Foreign-Key Protection**:
   - Composite foreign keys (`FOREIGN KEY (user_id, subject_id) REFERENCES public.user_subjects(user_id, id)`) on `user_subject_topics`, `timetable_blocks`, and `study_sessions` make it impossible for User A to link a session or timetable block to User B's subject.

## 3. Client Adapter & Outbox Ownership Guards
- `applySyncOperationToSupabase` validates that `authenticatedUserId` is a non-empty, non-placeholder UUID and overwrites `user_id` in every outbound row payload.
- `syncEngine.trackMutation` stamps queued operations with `ownerUserId`.
- `syncEngine.processOutbox` checks each operation's `ownerUserId` against the currently signed-in `verifiedUserId` and holds any mismatched operation without uploading.
