# ZUSTUDY — 02. Security, RLS & Authentication Audit Report

## 1. Environment Variable & Secret Hygiene Audit
- **Client Environment Prefix**: Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_ENV`, and `VITE_ENABLE_ADMIN_STUDIO` are read by browser code (`src/lib/supabase/config.ts`).
- **Service-Role Key Guard**: `readSupabaseConfig()` explicitly inspects `VITE_SUPABASE_ANON_KEY` and rejects any key containing `service_role` with a `SECURITY VIOLATION` classification before a client can be instantiated.
- **Repository Secret Scan**: Scanned the entire codebase for hardcoded JWTs, private keys, or `SUPABASE_SERVICE_ROLE_KEY` values — **0 secrets found**.
- **Git Ignore Protection**: `.gitignore` excludes `.env`, `.env.local`, `.env.*.local`, and sensitive credential files while preserving `.env.example`.

---

## 2. Authentication & Session Security Audit
- **Open Redirect Prevention**: `validateInternalRedirectPath()` and `buildSafeCallbackUrl()` in `src/services/auth/authService.ts` reject external URLs (`https://evil.com`), protocol-relative URLs (`//evil.com`), `javascript:`/`data:` URIs, and backslash tricks (`/\evil.com`), falling back safely to `/app/dashboard`.
- **Auth Rate Limiting**: Client-side rate-limit guards prevent rapid credential stuffing or OTP/reset-link spam while providing clear cooldown feedback.
- **Logout & Account-Switch Isolation (`AUD-005`)**: `handleAccountIdentityTransition()` in `src/services/auth/authSessionManager.ts` immediately clears the active sync user binding and invokes `cleanupAllCommunityChannels()` so no Realtime room channel or in-memory sync state persists across account switches.
- **Local-to-Cloud Ownership Conflict Protection**: `detectLocalDataOwnershipConflict()` prevents Account A's local study records from being silently uploaded into Account B's cloud workspace if another user signs in on the same browser.

---

## 3. PostgreSQL Row Level Security (RLS) Table-by-Table Audit (37 Tables)

### 3.1 Private Student Workspace Tables (16 Tables — `20261107000002_rls_and_security_policies.sql`)
Every private student table has `ENABLE ROW LEVEL SECURITY` and strict `auth.uid() = id` / `auth.uid() = user_id` policies for `SELECT`, `INSERT`, `UPDATE`, and `DELETE`:
1. `public.profiles` (`id = auth.uid()`)
2. `public.academic_profiles` (`user_id = auth.uid()`)
3. `public.user_preferences` (`user_id = auth.uid()`)
4. `public.user_subjects` (`user_id = auth.uid()`)
5. `public.user_subject_topics` (`user_id = auth.uid()`)
6. `public.timetable_blocks` (`user_id = auth.uid()`)
7. `public.study_sessions` (`user_id = auth.uid()`)
8. `public.study_goals` (`user_id = auth.uid()`)
9. `public.mission_instances` (`user_id = auth.uid()`)
10. `public.quiz_attempts` (`user_id = auth.uid()`)
11. `public.mistake_notebook_entries` (`user_id = auth.uid()`)
12. `public.saved_questions` (`user_id = auth.uid()`)
13. `public.revision_schedules` (`user_id = auth.uid()`)
14. `public.xp_transactions` (`user_id = auth.uid()`, immutable ledger — no `UPDATE`/`DELETE` policy)
15. `public.gamification_profiles` (`user_id = auth.uid()`)
16. `public.notification_records` (`user_id = auth.uid()`)

### 3.2 Taxonomy, Question Bank & Admin Tables (5 Tables — `20261107000002` & `20261107000003`)
17. `public.admin_roles`: Read-only self-check (`user_id = auth.uid() AND is_active = true`); writes restricted to service_role/DBA.
18. `public.taxonomy_exams`: Active & non-archived rows readable by `anon`/`authenticated`; all writes gated by `public.is_content_admin()`.
19. `public.taxonomy_subjects`: Active & non-archived rows readable by `anon`/`authenticated`; all writes gated by `public.is_content_admin()`.
20. `public.taxonomy_topics`: Active & non-archived rows readable by `anon`/`authenticated`; all writes gated by `public.is_content_admin()`.
21. `public.questions`: Non-admin users can only `SELECT` rows where `status = 'published'`; `draft`, `pending_review`, `approved`, `rejected`, and `archived` questions are restricted to `public.is_content_admin()`.

### 3.3 Community, Study Circles & Shared Focus Rooms Tables (16 Tables — `20261107000005` & `20261107000006`)
22. `public.community_profiles`: Owner full access; peer `SELECT` enforces `visibility != 'opt_out'`, block check (`NOT public.is_blocked_between(...)`), and friendship/circle visibility rules.
23. `public.friend_requests`: Visible only to `sender_id` or `recipient_id`; `INSERT` blocks self-requests and blocked users; `UPDATE` distinguishes sender cancellation from recipient acceptance/rejection.
24. `public.friendships` (**Remediated in `AUD-001`**): Visible and deletable by `user_low_id` or `user_high_id`; created exclusively via `SECURITY DEFINER` trigger `public.handle_accepted_friend_request()` when a recipient accepts a pending `friend_requests` row.
25. `public.user_blocks`: Strictly private to `blocker_user_id = auth.uid()`.
26. `public.study_circles`: Public circles visible to authenticated users; private circles visible only to active members, owners, or invitees; updates restricted to `public.can_moderate_circle(id, auth.uid())`.
27. `public.study_circle_members` (**Remediated in `AUD-003`**): Prevents removed/restricted members from self-restoring `status = 'active'` or escalating their role; allows invited or join-approved students to insert their `'member'` row.
28. `public.study_circle_invitations`: Visible to inviter, invitee, and circle moderators; invitee can accept/decline.
29. `public.study_circle_join_requests`: Requester can create/cancel; circle moderators can approve/reject.
30. `public.study_circle_goals`: Readable by active circle members; created/updated by circle moderators.
31. `public.study_circle_goal_contributions`: Active circle members can log their own positive contributions (`user_id = auth.uid()`).
32. `public.study_circle_messages`: Readable and insertable only by active circle members (`public.is_active_circle_member(circle_id, auth.uid())`).
33. `public.study_rooms`: Public rooms or active circle rooms visible to authorized students; host/moderator controls room lock and lifecycle.
34. `public.study_room_members` (**Remediated in `AUD-002`**): Self-inserts and self-updates by non-hosts are restricted to `role = 'participant'`, enforce active circle membership for circle rooms, and prevent removed room members from rejoining.
35. `public.shared_room_sessions`: Readable by room participants; `INSERT`/`UPDATE` restricted to `public.can_control_room_timer(room_id, auth.uid())`.
36. `public.study_room_messages`: Readable and insertable only by active room members (`public.is_active_room_member(room_id, auth.uid())`) when not blocked.
37. `public.community_reports` & `public.moderation_actions`: Reporters can create and view their own reports; moderators/admins can review reports and log moderation actions.
