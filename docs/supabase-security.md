# ZUSTUDY — Supabase Security & Row Level Security (RLS)

## 1. Security Invariants
- **RLS Enabled on All 20 Tables**: See `supabase/migrations/20261107000002_rls_and_security_policies.sql`.
- **Strict Ownership (`auth.uid() = user_id`)**: Private tables (`profiles`, `academic_profiles`, `user_preferences`, `user_subjects`, `user_subject_topics`, `timetable_blocks`, `study_sessions`, `study_goals`, `mission_instances`, `quiz_attempts`, `mistake_notebook_entries`, `saved_questions`, `revision_schedules`, `xp_transactions`, `gamification_profiles`, `notification_records`) restrict `SELECT`, `INSERT`, `UPDATE`, and `DELETE` strictly to `authenticated` users where `auth.uid() = user_id`.
- **Service-Role Key Protection**: `readSupabaseConfig()` inspects `VITE_SUPABASE_ANON_KEY` and rejects any key containing `service_role` claims.
- **Public Content Isolation**: Anonymous and authenticated users can only `SELECT` from `questions` where `status = 'published'` and from taxonomy tables where `is_archived = false`. Client writes to global taxonomy and questions are blocked by default.
