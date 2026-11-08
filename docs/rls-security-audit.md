# Comprehensive Row Level Security (RLS) Audit

## 1. Audited Private Tables (16 Tables)
All 16 private student tables have `ENABLE ROW LEVEL SECURITY`, `USING (auth.uid() = user_id)` / `WITH CHECK (auth.uid() = user_id)` policies, and `BEFORE UPDATE` ownership-immutability triggers:

| Table | SELECT | INSERT | UPDATE | DELETE | Immutability Trigger |
|---|---|---|---|---|---|
| `profiles` | `auth.uid() = id` | `auth.uid() = id` | `auth.uid() = id` | Cascade via `auth.users` | `trg_profiles_immutable_owner` |
| `academic_profiles` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cascade | `trg_academic_profiles_immutable_owner` |
| `user_preferences` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cascade | `trg_user_preferences_immutable_owner` |
| `user_subjects` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_user_subjects_immutable_owner` |
| `user_subject_topics` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_user_subject_topics_immutable_owner` |
| `timetable_blocks` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_timetable_blocks_immutable_owner` |
| `study_sessions` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_study_sessions_immutable_owner` |
| `study_goals` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_study_goals_immutable_owner` |
| `mission_instances` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cascade | `trg_mission_instances_immutable_owner` |
| `quiz_attempts` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | Denied (Immutable) | `trg_quiz_attempts_immutable_owner` |
| `mistake_notebook_entries` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_mistake_notebook_entries_immutable_owner` |
| `saved_questions` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_saved_questions_immutable_owner` |
| `revision_schedules` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | `trg_revision_schedules_immutable_owner` |
| `xp_transactions` | `auth.uid() = user_id` | `auth.uid() = user_id` | Denied (Append-Only) | Denied (Append-Only) | `trg_xp_transactions_immutable_owner` |
| `gamification_profiles` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cascade | `trg_gamification_profiles_immutable_owner` |
| `notification_records` | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cascade | `trg_notification_records_immutable_owner` |

## 2. Shared Content & Admin Role Tables (5 Tables)
- `taxonomy_exams`, `taxonomy_subjects`, `taxonomy_topics`: Public `SELECT` restricted to `is_archived = false`; writes restricted to `public.is_trusted_admin()`.
- `questions`: Public `SELECT` restricted to `status = 'published'`; writes restricted to `public.is_trusted_admin()`.
- `admin_roles`: `SELECT` restricted to `auth.uid() = user_id`; zero client write policies (administrators can only be provisioned via server-side SQL migrations or `service_role`).
