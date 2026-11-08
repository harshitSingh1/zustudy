# ZUSTUDY — 06. PWA, Service Worker & Offline Resilience Audit Report

## 1. Web App Manifest & Installability Audit
- **Manifest Configuration (`vite.config.ts`)**:
  - `name`: `ZUSTUDY`
  - `short_name`: `ZUSTUDY`
  - `display`: `standalone`
  - `start_url`: `/`
  - `theme_color` / `background_color`: `#080D1B`
  - **Icons**: Includes `192x192` and `512x512` standard and `maskable` PNG icons in `/public`.
  - **App Shortcuts**: Direct shortcuts to Focus Timer (`/app/focus`), Practice Arena (`/app/practice`), Timetable (`/app/timetable`), and Revision Centre (`/app/revision`).
- **Install & Update UX**:
  - `PWAUpdatePrompt.tsx` uses `registerType: 'prompt'` so active study sessions or timed quizzes are never interrupted by a forced mid-session page reload when a new service worker version becomes available.

---

## 2. Offline Study Capability Matrix

| Feature / Workflow | Offline Behavior | Reconnect Behavior | Verified Status |
| :--- | :--- | :--- | :--- |
| **App Shell & Navigation** | Served from Workbox precache (`index.html`, JS/CSS/font assets) | Seamless navigation | **Passed** |
| **Dashboard, Subjects & Timetable** | Full read/write against local repositories | Queued in `syncQueue` outbox; flushed on reconnect | **Passed** |
| **Personal Focus Timer** | Runs 100% locally with timestamp-based drift recovery | Completed sessions queued in outbox and synced | **Passed** |
| **Practice Arena & Cached Questions** | Full quiz execution and evaluation using locally cached published questions | Quiz attempts & mistakes queued for cloud sync | **Passed** |
| **Mistake Notebook & Spaced Repetition** | Full review queue and interval calculation offline | Updated `revision_schedules` synced on reconnect | **Passed** |
| **Community & Shared Focus Rooms** | Displays honest `offline` / `backend_unavailable` status badge; local circle/room state remains readable without crashing | Re-subscribes Realtime presence/broadcast channel when online | **Passed** |
