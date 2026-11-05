# Studyverse Product Architecture

Status: Planning baseline (Prompt 01). Authoritative product source: the Studyverse Project Knowledge document.

## 1. Product statement

Studyverse is a student study operating system. Its job is to help Indian competitive-exam aspirants and college students plan their time, track real study effort, practise questions, revise mistakes and see whether their preparation is improving.

Core loop: PLAN -> STUDY -> TRACK -> PRACTICE -> ANALYZE -> IMPROVE -> ACHIEVE.

Priority order (never reversed):
1. Timetable, study timer, subject tracking, daily and weekly analytics.
2. Practice Arena, question bank, quiz engine, mistake notebook, revision.
3. XP, achievements, streaks, daily missions.
4. Hindi/Hinglish, guided tour, notifications, PWA and offline support.
5. Community, study groups, focus rooms, AI assistant, advanced analytics.

## 2. User personas

| Persona | Need | What the product must do well |
|---|---|---|
| Full-time aspirant (SSC, Banking, RRB, Police, State PSC) | A realistic daily plan across many subjects and mock practice | Subject rotation, daily targets, quizzes, accuracy trends |
| College student preparing for exams | Fit college classes, assignments and exams into one timetable | Subject categories (competitive, college, personal), exam-date awareness, conflict detection |
| Small-town or first-time digital user | Simple, guided, low-jargon experience | Onboarding wizard, plain labels, Hindi/Hinglish UI, large touch targets |
| Student who restarts often | Motivation without shame | Gentle "welcome back" flow, smart rescheduling, streaks that forgive gaps, no negative copy |

## 3. Core workflows

### 3.1 Plan a day
1. Student opens Timetable > Day view (default view for the Plan tab on mobile).
2. Either adds a block manually or taps "Build my plan" to run the scheduler (see TECHNICAL_ARCHITECTURE section 8).
3. Blocks are saved to the timetable repository. Planned minutes are shown per subject.

### 3.2 Study and track
1. Student taps Start Study on the dashboard, a timetable block or a subject workspace.
2. The study timer starts a session linked to the subject (and block, if chosen).
3. Pauses, breaks and end actions are recorded as session events. Ending the session writes a timer-recorded study session.
4. Dashboard, subject progress and analytics update from the saved session.

### 3.3 Practise and learn
1. Student opens Practice Arena, picks subject, topic, difficulty and question language.
2. Quiz runs with a timer and question navigator. Each answer is saved as a question attempt.
3. Results show score, accuracy and time per question. Wrong answers go to the mistake notebook and create revision tasks.

### 3.4 Revise
1. Revision Centre lists due revision tasks (spaced intervals: 1, 3, 7, 14, 30 days).
2. Completing a task moves its next due date forward. Missed tasks stay visible with no penalty copy.

### 3.5 Review progress
1. Analytics shows daily, weekly and monthly views of planned versus actual study time, subject distribution, consistency heatmap and accuracy.
2. Achievements and XP are awarded only from real, saved activity.

### 3.6 Return after absence
1. On return after 2 or more missed days, the dashboard shows a "Welcome back" card with a one-tap "Rebuild my week" action.
2. Missed blocks are rescheduled into free future slots within daily workload limits.

## 4. Application modules

| Module | Responsibility | Phase |
|---|---|---|
| Shell | Sidebar, bottom navigation, header, language switch, profile menu, active-session bar | 1 |
| Landing (public) | Explain product, CTA to sign up or try demo | 1 |
| Auth (demo) | Login, signup and forgot-password UI backed by a local demo session | 1 |
| Onboarding | Name, language, exam target, subjects, daily study hours | 1 |
| Dashboard | Summary of today, active session, next session, subject rings, missions | 1 |
| Subjects | Subject list, create/edit, subject workspace with topics | 1 |
| Timetable | Day, week and month views, block editor, scheduler | 1 |
| Study timer (Focus) | Timer lifecycle, recovery, session history | 1 |
| Practice Arena | Question browsing, quiz, results, explanations | 2 |
| Mistake notebook and Revision | Saved wrong answers, spaced revision | 2 |
| Analytics | Daily/weekly/monthly reports and charts | 3 |
| Achievements and XP | Progress, badges, streaks, daily missions | 3 |
| Preferences and profile | Language, practice language, reduced motion, data controls | 1 (basic), 4 (full) |
| Notifications, PWA, offline | Reminders, install, cached shell | 4 |
| Community, groups, focus rooms, AI assistant | Social and advanced features | 5 |

## 5. MVP scope

MVP is Phase 1 plus Phase 2 (see DEVELOPMENT_ROADMAP.md). The MVP runs entirely on local demo persistence with no paid services. Analytics beyond simple daily totals, gamification and Hindi translations are not required for MVP completion, but the i18n keys and repository layers they depend on must exist from the start.

## 6. Future features (explicitly not in MVP)

- Real authentication, cloud sync, multi-device use (Phase 6).
- Community, study groups, focus rooms, AI assistant, leaderboards (Phase 5, optional leaderboards only).
- Admin console (/admin) for question bank curation (Phase 6).
- Mobile app wrapper (after PWA is complete).

## 7. Scope guardrails

- Studyverse does not track usage of other apps, does not verify offline reading, and does not invent study time.
- Timer, manual and practice data are never merged into one "study time" number (see DATA_MODEL.md section 3).
- No public study profiles by default.
- Sample data is always labelled as demo.
