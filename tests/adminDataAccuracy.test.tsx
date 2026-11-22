import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as supabaseClientModule from '@/lib/supabase/client';
import {
  calculateAuditedStudySeconds,
  calculateStreakFromDates,
  fetchAdminStudentDetail,
  fetchAdminStudents,
  updateStudentAcademicProfile,
} from '@/services/admin/adminUserRepository';
import { fetchAdminAuditLogs } from '@/services/admin/adminAuditService';
import {
  quizAttemptsStore,
  recordedSessionsStore,
} from '@/services/repositories';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { QuizAttemptRecord, RecordedStudySession } from '@/types/domain';

describe('Critical Admin Center Data Accuracy: User Directory, Profiles & Activity Attribution', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // These scenarios use local seeded students, not authenticated remote accounts.
    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
    useAdminStore.setState({
      isAdmin: false,
      adminRole: null,
      adminEmail: null,
      adminUserId: null,
      isCheckingAuth: false,
      error: null,
    });
    useAuthStore.setState({
      status: 'local_only',
      user: null,
    });
  });

  describe('1. Activity Ownership & Multi-User Isolation', () => {
    it('strictly isolates study sessions so User A never sees User B or User C activities', async () => {
      const now = Date.now();

      // Seed distinct sessions with authoritative userId
      const sessions: RecordedStudySession[] = [
        {
          id: 'sess-user-a-01',
          userId: 'usr-student-001',
          localDate: new Date(now).toISOString().slice(0, 10),
          subjectId: 'sub-quant',
          subjectName: 'Quantitative Aptitude',
          recordingMethod: 'timer',
          status: 'completed',
          activeMs: 1800000, // 30 min = 1800s
          focusedSeconds: 1800,
          startedAt: new Date(now - 1800000).toISOString(),
          endedAt: new Date(now).toISOString(),
          source: 'user',
        },
        {
          id: 'sess-user-b-01',
          userId: 'usr-student-002',
          localDate: new Date(now).toISOString().slice(0, 10),
          subjectId: 'sub-reasoning',
          subjectName: 'Reasoning & Aptitude',
          recordingMethod: 'timer',
          status: 'completed',
          activeMs: 2400000, // 40 min = 2400s
          focusedSeconds: 2400,
          startedAt: new Date(now - 2400000).toISOString(),
          endedAt: new Date(now).toISOString(),
          source: 'user',
        },
        {
          id: 'sess-user-c-01',
          userId: 'usr-student-003',
          localDate: new Date(now - 86400000).toISOString().slice(0, 10),
          subjectId: 'sub-history',
          subjectName: 'Modern Indian History',
          recordingMethod: 'manual',
          status: 'completed',
          activeMs: 3600000, // 60 min = 3600s
          focusedSeconds: 3600,
          startedAt: new Date(now - 86400000 - 3600000).toISOString(),
          endedAt: new Date(now - 86400000).toISOString(),
          source: 'user',
        },
      ];
      recordedSessionsStore.write(sessions);

      // Detail for User A (usr-student-001)
      const detailA = await fetchAdminStudentDetail('usr-student-001');
      expect(detailA).not.toBeNull();
      if (!detailA) return;

      // User A's study time must reflect ONLY User A's 1800s (not 1800 + 2400 + 3600)
      expect(detailA.goalsAndProgress.totalStudySeconds).toBe(1800);
      expect(detailA.student.totalStudySeconds).toBe(1800);

      // User A's timeline must NOT contain User B or User C's session
      const timelineIdsA = detailA.activityTimeline.map((item) => item.id);
      expect(timelineIdsA).toContain('act-sess-sess-user-a-01');
      expect(timelineIdsA).not.toContain('act-sess-sess-user-b-01');
      expect(timelineIdsA).not.toContain('act-sess-sess-user-c-01');

      // User A's subject distribution must contain ONLY Quantitative Aptitude
      const subjectsA = detailA.goalsAndProgress.subjectDistribution.map((s) => s.subject);
      expect(subjectsA).toContain('Quantitative Aptitude');
      expect(subjectsA).not.toContain('Reasoning & Aptitude');
      expect(subjectsA).not.toContain('Modern Indian History');

      // Detail for User B (usr-student-002)
      const detailB = await fetchAdminStudentDetail('usr-student-002');
      expect(detailB).not.toBeNull();
      if (!detailB) return;

      // User B's study time must reflect ONLY User B's 2400s
      expect(detailB.goalsAndProgress.totalStudySeconds).toBe(2400);
      expect(detailB.student.totalStudySeconds).toBe(2400);

      const timelineIdsB = detailB.activityTimeline.map((item) => item.id);
      expect(timelineIdsB).toContain('act-sess-sess-user-b-01');
      expect(timelineIdsB).not.toContain('act-sess-sess-user-a-01');
      expect(timelineIdsB).not.toContain('act-sess-sess-user-c-01');

      // Detail for User C (usr-student-003)
      const detailC = await fetchAdminStudentDetail('usr-student-003');
      expect(detailC).not.toBeNull();
      if (!detailC) return;

      expect(detailC.goalsAndProgress.totalStudySeconds).toBe(3600);
      expect(detailC.student.totalStudySeconds).toBe(3600);
      const timelineIdsC = detailC.activityTimeline.map((item) => item.id);
      expect(timelineIdsC).toContain('act-sess-sess-user-c-01');
      expect(timelineIdsC).not.toContain('act-sess-sess-user-a-01');
    });

    it('strictly isolates quiz attempts so User A never inherits User B quiz attempts', async () => {
      const now = Date.now();
      const quizzes: QuizAttemptRecord[] = [
        {
          id: 'quiz-user-b-mock-01',
          userId: 'usr-student-002',
          config: {
            mode: 'quick_practice',
            title: 'Banking Reasoning Practice',
            subjectIds: ['sub-reasoning'],
            difficulty: 'mixed',
            questionTypes: ['single_choice'],
            language: 'en',
            requestedQuestionCount: 20,
            timingMode: 'untimed',
            durationMinutes: null,
            pausePolicy: 'allowed',
            feedbackMode: 'review_at_end',
            shuffleQuestions: true,
            shuffleOptions: true,
            excludeAttemptedQuestions: false,
          },
          status: 'completed',
          currentQuestionIndex: 19,
          questionIds: Array.from({ length: 20 }, (_, i) => `q-${i}`),
          questionSnapshots: [],
          itemStates: {},
          timer: {
            timingMode: 'untimed',
            pausePolicy: 'allowed',
            configuredDurationMs: null,
            startedAtMs: now - 1200000,
            lastTransitionAtMs: now - 1200000,
            lastHeartbeatAtMs: now - 1200000,
            pausedAtMs: null,
            accumulatedPausedMs: 0,
            accumulatedElapsedMs: 1200000,
            submittedAtMs: now,
            expiredByTimer: false,
            ownerTabId: 'tab-1',
            hasClockAnomaly: false,
          },
          scoreSummary: {
            totalQuestions: 20,
            attemptedCount: 20,
            correctCount: 18,
            incorrectCount: 2,
            unansweredCount: 0,
            pendingManualReviewCount: 0,
            markedForReviewCount: 0,
            totalPossibleMarks: 20,
            autoGradablePossibleMarks: 20,
            marksEarned: 18,
            negativeMarksDeducted: 0.5,
            netScore: 17.5,
            scorePercentage: 90,
            accuracyPercentage: 90,
            isProvisionalScore: false,
            totalTimeTakenMs: 1200000,
            averageTimePerAttemptedMs: 60000,
          },
          selectionWarnings: [],
          startedAt: new Date(now - 1200000).toISOString(),
          submittedAt: new Date(now).toISOString(),
          createdAt: new Date(now - 1200000).toISOString(),
          updatedAt: new Date(now).toISOString(),
        },
      ];
      quizAttemptsStore.write(quizzes);

      // User A must show 0 quizzes
      const detailA = await fetchAdminStudentDetail('usr-student-001');
      expect(detailA?.goalsAndProgress.totalQuizzesAttempted).toBe(0);
      const quizInA = detailA?.activityTimeline.some((item) => item.id.includes('quiz-user-b-mock-01'));
      expect(quizInA).toBe(false);

      // User B must show 1 quiz
      const detailB = await fetchAdminStudentDetail('usr-student-002');
      expect(detailB?.goalsAndProgress.totalQuizzesAttempted).toBe(1);
      const quizInB = detailB?.activityTimeline.some((item) => item.id.includes('quiz-user-b-mock-01'));
      expect(quizInB).toBe(true);
    });
  });

  describe('2. Incomplete & Zero-Activity Profile Truthfulness', () => {
    it('displays incomplete student account honestly without fabricating missing details', async () => {
      const detail = await fetchAdminStudentDetail('usr-student-incomplete');
      expect(detail).not.toBeNull();
      if (!detail) return;

      expect(detail.student.name).toBe('Dev Sharma');
      expect(detail.student.email).toBe('dev.incomplete@zustudy.internal');
      expect(detail.student.profileCompletion).toBe(35);
      expect(detail.student.registrationStatus).toBe('incomplete');
      expect(detail.academicProfile.onboardingCompleted).toBe(false);

      // Must have 0 study seconds and 0 quizzes
      expect(detail.goalsAndProgress.totalStudySeconds).toBe(0);
      expect(detail.student.totalStudySeconds).toBe(0);
      expect(detail.goalsAndProgress.totalQuizzesAttempted).toBe(0);
      expect(detail.goalsAndProgress.completedGoalsCount).toBe(0);
      expect(detail.goalsAndProgress.subjectDistribution).toHaveLength(0);

      // Activity timeline should not borrow from other students
      const studySessions = detail.activityTimeline.filter((item) => item.type === 'focus_session' || item.type === 'manual_session');
      expect(studySessions).toHaveLength(0);
    });

    it('displays zero-activity verified student with authentic 0 metrics', async () => {
      const detail = await fetchAdminStudentDetail('usr-student-noactivity');
      expect(detail).not.toBeNull();
      if (!detail) return;

      expect(detail.student.name).toBe('Neha Gupta');
      expect(detail.student.totalStudySeconds).toBe(0);
      expect(detail.student.currentStreak).toBe(0);
      expect(detail.goalsAndProgress.totalStudySeconds).toBe(0);
      expect(detail.goalsAndProgress.currentStreak).toBe(0);
      expect(detail.goalsAndProgress.totalQuizzesAttempted).toBe(0);
      expect(detail.goalsAndProgress.subjectDistribution).toHaveLength(0);

      const studySessions = detail.activityTimeline.filter((item) => item.type === 'focus_session' || item.type === 'manual_session');
      expect(studySessions).toHaveLength(0);
    });
  });

  describe('3. Duration Auditing & Sanity Calculations', () => {
    it('correctly audits durations from activeMs, focusedSeconds, and duration_minutes', () => {
      // 1. focusedSeconds takes precedence if present
      expect(calculateAuditedStudySeconds({ focusedSeconds: 1500, activeMs: 999999 })).toBe(1500);

      // 2. activeMs is converted to whole seconds
      expect(calculateAuditedStudySeconds({ activeMs: 3600000 })).toBe(3600);
      expect(calculateAuditedStudySeconds({ activeMs: 125400 })).toBe(125);

      // 3. duration_minutes fallback
      expect(calculateAuditedStudySeconds({ duration_minutes: 45 })).toBe(2700);

      // 4. startedAt and endedAt fallback
      const start = '2026-11-12T10:00:00.000Z';
      const end = '2026-11-12T10:25:30.000Z';
      expect(calculateAuditedStudySeconds({ startedAt: start, endedAt: end })).toBe(1530);
    });

    it('rejects negative numbers and caps impossible durations (> 24 hours)', () => {
      // Negative values clamped to 0
      expect(calculateAuditedStudySeconds({ focusedSeconds: -500 })).toBe(0);
      expect(calculateAuditedStudySeconds({ activeMs: -10000 })).toBe(0);

      // Impossible duration (> 86,400s) capped at 86,400s (24 hours)
      expect(calculateAuditedStudySeconds({ focusedSeconds: 200000 })).toBe(86400);
      expect(calculateAuditedStudySeconds({ activeMs: 999999999 })).toBe(86400);
    });
  });

  describe('4. Authentic Streak Calculation from Real Activity Dates', () => {
    it('calculates streak from consecutive dates including today', () => {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const day1 = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
      const day2 = new Date(now.getTime() - 2 * 86400000).toISOString().slice(0, 10);

      const dates = [today, day1, day2];
      expect(calculateStreakFromDates(dates)).toBe(3);
    });

    it('calculates streak if student studied yesterday but not yet today', () => {
      const now = new Date();
      const day1 = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
      const day2 = new Date(now.getTime() - 2 * 86400000).toISOString().slice(0, 10);

      const dates = [day1, day2];
      expect(calculateStreakFromDates(dates)).toBe(2);
    });

    it('returns 0 if student has not studied today or yesterday (streak broken)', () => {
      const now = new Date();
      const day5 = new Date(now.getTime() - 5 * 86400000).toISOString().slice(0, 10);
      const day6 = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);

      const dates = [day5, day6];
      expect(calculateStreakFromDates(dates)).toBe(0);
    });

    it('returns 0 for empty activity dates', () => {
      expect(calculateStreakFromDates([])).toBe(0);
      expect(calculateStreakFromDates(new Set())).toBe(0);
    });
  });

  describe('5. Directory Filtering, Pagination & Search', () => {
    it('supports searching by student name and email with case-insensitivity', async () => {
      const resName = await fetchAdminStudents({ search: 'priya' });
      expect(resName.students.length).toBeGreaterThanOrEqual(1);
      expect(resName.students[0].name).toContain('Priya');

      const resEmail = await fetchAdminStudents({ search: 'verma@zustudy' });
      expect(resEmail.students.length).toBeGreaterThanOrEqual(1);
      expect(resEmail.students[0].email).toContain('rahul.verma');
    });

    it('supports filtering by target examination', async () => {
      const resBanking = await fetchAdminStudents({ targetExam: 'Banking / IBPS' });
      for (const s of resBanking.students) {
        expect(s.targetExam).toBe('Banking / IBPS');
      }

      const resUPSC = await fetchAdminStudents({ targetExam: 'UPSC' });
      for (const s of resUPSC.students) {
        expect(s.targetExam).toBe('UPSC');
      }
    });

    it('supports filtering by profile completion (completed vs in_progress)', async () => {
      const resCompleted = await fetchAdminStudents({ completionFilter: 'completed' });
      for (const s of resCompleted.students) {
        expect(s.profileCompletion).toBeGreaterThanOrEqual(100);
      }

      const resInProgress = await fetchAdminStudents({ completionFilter: 'in_progress' });
      for (const s of resInProgress.students) {
        expect(s.profileCompletion).toBeLessThan(100);
      }
    });

    it('paginates deterministically without skipping or duplicating records', async () => {
      const page1 = await fetchAdminStudents({ page: 1, pageSize: 2 });
      expect(page1.students).toHaveLength(2);
      expect(page1.page).toBe(1);
      expect(page1.pageSize).toBe(2);

      const page2 = await fetchAdminStudents({ page: 2, pageSize: 2 });
      expect(page2.students).toHaveLength(2);
      expect(page2.page).toBe(2);

      // Verify no duplicate student IDs across pages
      const idsPage1 = page1.students.map((s) => s.id);
      const idsPage2 = page2.students.map((s) => s.id);
      for (const id of idsPage2) {
        expect(idsPage1).not.toContain(id);
      }
    });
  });

  describe('6. Audited Profile Updates', () => {
    it('updates student academic profile and registers an immutable audit trail', async () => {
      const beforeLogs = await fetchAdminAuditLogs();
      const initialCount = beforeLogs.length;

      const success = await updateStudentAcademicProfile({
        studentId: 'usr-student-002',
        adminId: 'admin-auditor-01',
        adminEmail: 'sharshitsingh007@gmail.com',
        reason: 'Student switched specialisation to Financial Economics & Banking',
        updates: {
          stream: 'Financial Economics & Banking',
          studyHoursTarget: 5,
        },
      });

      expect(success).toBe(true);

      const updatedDetail = await fetchAdminStudentDetail('usr-student-002');
      expect(updatedDetail?.academicProfile.stream).toBe('Financial Economics & Banking');
      expect(updatedDetail?.academicProfile.studyHoursTarget).toBe(5);

      const afterLogs = await fetchAdminAuditLogs();
      expect(afterLogs.length).toBeGreaterThan(initialCount);
      expect(afterLogs[0].targetId).toBe('usr-student-002');
      expect(afterLogs[0].reason).toContain('Financial Economics');
    });
  });
});
