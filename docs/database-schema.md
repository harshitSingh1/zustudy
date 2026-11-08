# ZUSTUDY — PostgreSQL Database Schema

## 1. Domain Table Inventory (20 Tables)

### A. User & Academic Profile Domain
1. `public.profiles` — Root user record (`id UUID PRIMARY KEY REFERENCES auth.users(id)`).
2. `public.academic_profiles` — Onboarding profile, exam goals, study availability, and fixed commitments.
3. `public.user_preferences` — Interface language (`en`, `hi`, `hinglish`), practice language, theme (`light`, `dark`), reduced motion, and `data_saver`.

### B. Subjects & Syllabus Domain
4. `public.user_subjects` — Private student subjects (`(user_id, id)` composite PK) with color key, priority, difficulty, and target minutes.
5. `public.user_subject_topics` — Syllabus topics linked to `(user_id, subject_id)`.

### C. Timetable & Study Sessions Domain
6. `public.timetable_blocks` — Master timetable blocks, recurrence rules (`JSONB`), exclusions, overrides, and `is_locked` protection.
7. `public.study_sessions` — Completed focus timer and manual study sessions (`TIMESTAMPTZ` in UTC, preserving `source IN ('timer', 'manual')` and excluding paused time).

### D. Goals, Missions & Consistency Domain
8. `public.study_goals` — Daily/weekly/exam study goals.
9. `public.mission_instances` — Daily and weekly mission progress snapshots.

### E. Practice, Revision & Gamification Domain
10. `public.quiz_attempts` — Immutable practice attempts containing frozen `question_snapshots` and `answers`.
11. `public.mistake_notebook_entries` — Failed questions with personal notes and mistake counts (`UNIQUE (user_id, question_id)`).
12. `public.saved_questions` — Bookmarked questions (`UNIQUE (user_id, question_id)`).
13. `public.revision_schedules` — Spaced-repetition intervals, stages, and review history (`UNIQUE (user_id, question_id)`).
14. `public.xp_transactions` — Append-only idempotent XP ledger (`PRIMARY KEY (user_id, event_id)`).
15. `public.gamification_profiles` — Unlocked achievements, cosmetic rewards, and avatar personalization.
16. `public.notification_records` — Notification preferences, quiet hours, reminders, and study digests.

### F. Global Taxonomy & Question Bank Domain
17. `public.taxonomy_exams` — Global competitive exam catalog.
18. `public.taxonomy_subjects` — Global subject taxonomy.
19. `public.taxonomy_topics` — Global topic taxonomy (`REFERENCES public.taxonomy_subjects(id)`).
20. `public.questions` — Normalized question bank supporting all 6 question types (`single_choice`, `multiple_select`, `true_false`, `numerical`, `fill_in_blank`, `short_answer`) and workflow statuses (`draft`, `in_review`, `published`, `rejected`, `archived`).
