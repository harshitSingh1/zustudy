# ZUSTUDY Onboarding Architecture

Status: Implemented in Prompt 07. Product name: **ZUSTUDY**.

## 1. Overview

The ZUSTUDY interactive student onboarding experience collects a structured academic profile across an eight-step wizard (`/onboarding`). It prepares the student's workspace and stores all parameters required by the future deterministic ZUSTUDY timetable engine (`buildPlan`) without coupling components directly to browser storage.

## 2. Eight-Step Onboarding Flow

| Step | Step ID | Title | Required / Optional | Key Data Collected |
|---|---|---|---|---|
| 1 | `welcome` | Welcome & Basic Profile | Required | `fullName`, `displayName`, `avatarKey`, `preferredLanguage` (`en` \| `hi` \| `hinglish`), `timezone` (auto-detected IANA string) |
| 2 | `examinations` | Examination Preparation | Optional | Multi-select `ExamSelection[]` across SSC, Banking, Railway, State Govt, Other, custom exams, optional `targetYear`, `expectedMonth`, `preparationStage`, and `exploringExaminations` flag |
| 3 | `education` | College or School Information | Optional | Conditional details by `education.type` (`college`, `school`, `aspirant`, `independent`), institution, course/branch/semester, board/class/stream, or coaching schedule |
| 4 | `subjects` | Subjects & Syllabus | Required (≥ 1 subject) | Competitive & custom `StudentSubject[]` with `category`, `iconKey`, `colorKey`, `priority`, `difficulty`, `dailyTargetMinutes`, and `examIds` |
| 5 | `availability` | Daily Availability | Required | Optional `wakeUpTime` & `sleepTime`, `preferredPeriods`, `dailyAvailableMinutes`, `availableDays` (1–7), and `fixedCommitments` (`Commitment[]`) |
| 6 | `preferences` | Study Preferences | Optional | `sessionDurationMinutes`, `breakDurationMinutes`, `learningStyles`, `studyEnvironment`, and `preferredLanguage` |
| 7 | `goals` | Goals & Motivation | Required | `primaryGoal`, optional `customGoalNote`, `dailyStudyMinutes`, `weeklyStudyMinutes`, and `challenges` |
| 8 | `review` | Review & Confirmation | Required | Complete summary of all 7 sections with per-section edit jump links, KPI strip, prototype notice, and final `"Create My Study Space"` confirmation |

## 3. Data Types & Units

Defined in `src/types/onboarding.ts` and re-exported through `src/types/domain.ts`:

- **`StudentOnboardingProfile`**: Authoritative onboarding profile record keyed by `userId`.
- **`OnboardingDraftRecord`**: In-progress draft state holding `currentStepIndex`, `completedSteps`, `profile`, and `updatedAt`.
- **Consistent Units**:
  - All durations (`dailyAvailableMinutes`, `dailyTargetMinutes`, `sessionDurationMinutes`, `breakDurationMinutes`, `dailyStudyMinutes`, `weeklyStudyMinutes`) are stored as integer **minutes**.
  - All timestamps (`createdAt`, `updatedAt`, `onboardingCompletedAt`) are stored as ISO 8601 UTC strings.
  - All clock times (`wakeUpTime`, `sleepTime`, `startTime`, `endTime`) use 24-hour `HH:mm` strings.

## 4. Validation Rules

Defined in `src/lib/validation/onboarding.ts` using Zod:

1. **Identity**: `fullName` (2–80 chars trimmed) and `displayName` (2–40 chars trimmed) are mandatory in Step 1 and at completion.
2. **Subjects**: At least one subject must be selected or created before completing Step 4 and Step 8. Subject names are validated for case-insensitive uniqueness (`hasDuplicateSubjectName`).
3. **Time Ranges & Midnight Crossing**:
   - `evaluateTimeRange(startTime, endTime)` validates 24-hour `HH:mm` strings.
   - Identical start and end times (`09:00` to `09:00`) are rejected.
   - Commitments crossing midnight (e.g., `22:00` to `02:00`) are supported and automatically flagged with `crossesMidnight: true`.
   - Commitments shorter than 15 minutes or longer than 16 hours (`960` minutes) are rejected.
4. **Study Targets**:
   - `dailyAvailableMinutes`: `30` to `960` minutes.
   - `sessionDurationMinutes`: `10` to `180` minutes.
   - `breakDurationMinutes`: `1` to `60` minutes.
   - `dailyStudyMinutes`: `15` to `960` minutes; `weeklyStudyMinutes`: `15` to `6720` minutes.

## 5. Local-First Persistence & Resume Behavior

1. **Centralized Storage Layer**:
   - `src/services/repositories/interfaces/OnboardingRepository.ts` defines the async contract.
   - `src/services/repositories/local/localOnboardingRepository.ts` implements persistence using `createVersionedStore` (`zustudy.v1.onboarding.profile` and `zustudy.v1.onboarding.draft`).
   - Components never call `window.localStorage` directly.
2. **Draft Recovery**:
   - Meaningful field updates, step changes, and the header `"Save progress"` action persist an `OnboardingDraftRecord`.
   - Refreshing the browser on `/onboarding` automatically restores `profile`, `currentStepIndex`, and `completedSteps`.
3. **Completed Profile Protection**:
   - Once `completeOnboarding()` succeeds, `onboardingCompleted` is set to `true` with `onboardingCompletedAt` recorded, and the temporary draft is cleared.
   - Revisiting `/onboarding` when a completed profile already exists does **not** overwrite the completed profile with a blank draft. Instead, the student sees their completed profile summary with an explicit `"Edit My Study Profile"` action (or `/onboarding?mode=edit`).
   - Repeated calls to `completeOnboarding()` without explicit edit mode are idempotent and preserve the original `onboardingCompletedAt` timestamp.

## 6. Localization (Bilingual Support)

- All onboarding strings live in `src/i18n/locales/en/onboarding.ts` and `src/i18n/locales/hi/onboarding.ts` and are merged into `enMessages` / `hiMessages`.
- Students can switch between `English` and `हिंदी` in the onboarding header or select `English`, `Hindi`, or `Hinglish` inside Step 1 and Step 6 without losing any form state or draft progress.

## 7. Future Supabase Migration Considerations (Phase 6)

- Replace `createLocalOnboardingRepository` in `src/services/repositories/index.ts` with a Supabase implementation writing to `profiles`, `exams`, and `subjects` tables scoped by `auth.uid()` Row Level Security.
- Export local records where `source === 'user'` during one-time account migration so students who completed onboarding in local mode keep their setup after signing in.
