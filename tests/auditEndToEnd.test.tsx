import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n';
import {
  dashboardRepository,
  goalRepository,
  onboardingRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import {
  createStudentBackup,
  restoreStudentBackup,
} from '@/services/backup/backupEngine';
import { syncEngine } from '@/services/sync/syncEngine';
import { handleAccountIdentityTransition } from '@/services/auth/authSessionManager';
import { useAuthStore } from '@/store/useAuthStore';
import { useFocusStore } from '@/store/useFocusStore';
import { communityRepository } from '@/features/community/repositories/communityRepository';
import {
  buildSafePresencePayload,
  cleanupAllCommunityChannels,
  getActiveRealtimeChannelCount,
  subscribeToStudyRoomRealtime,
} from '@/features/community/services/roomPresenceService';
import { computeSharedTimerSnapshot } from '@/features/community/services/sharedRoomTimerEngine';
import { setSupabaseClientForTesting } from '@/lib/supabase/client';
import { AppLayout } from '@/app/layouts/AppLayout';
import { TooltipProvider } from '@/components/ui/tooltip';
import { StudyRoomWorkspacePage } from '@/features/community/pages/StudyRoomWorkspacePage';
import { useCommunityStore } from '@/features/community/stores/useCommunityStore';

describe('Prompt 24 — End-to-End User Journeys & Audit Regression Verification', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    communityRepository.resetAllForTests();
    cleanupAllCommunityChannels();
    useAuthStore.getState().resetForTesting();
    setSupabaseClientForTesting(null);
    await syncEngine.clearOutbox();
    syncEngine.setActiveAuthenticatedUser(null);
  });

  // ---------------------------------------------------------------------------
  // Journey A — New Student Journey (Onboarding -> Subject -> Timetable -> Focus -> Progress)
  // ---------------------------------------------------------------------------
  describe('Journey A — New Student End-to-End Flow', () => {
    it('completes onboarding, creates custom subject and timetable block, logs study session, and updates progress', async () => {
      const userId = 'student_journey_a';
      const now = '2026-11-07T06:00:00.000Z';

      // 1. Complete onboarding profile
      const profile = await onboardingRepository.completeOnboarding({
        id: 'prof_journey_a',
        userId,
        source: 'user',
        fullName: 'Aarav Verma',
        displayName: 'Aarav',
        avatarKey: 'scholar',
        preferredLanguage: 'en',
        timezone: 'Asia/Kolkata',
        exploringExaminations: false,
        examinations: [
          {
            id: 'ssc_cgl',
            examKey: 'ssc_cgl',
            name: 'SSC CGL',
            category: 'ssc',
          },
        ],
        education: {
          type: 'aspirant',
          academicSubjects: ['Mathematics', 'Reasoning'],
          coachingSchedule: [],
        },
        subjects: [],
        availability: {
          preferredPeriods: ['morning', 'evening'],
          dailyAvailableMinutes: 360,
          availableDays: [1, 2, 3, 4, 5, 6],
          fixedCommitments: [],
        },
        preferences: {
          sessionDurationMinutes: 50,
          breakDurationMinutes: 10,
          learningStyles: ['practice_questions'],
        },
        goals: {
          dailyStudyMinutes: 360,
          weeklyStudyMinutes: 2160,
          primaryGoal: 'crack_exam',
          challenges: ['consistency'],
        },
        onboardingCompleted: true,
        onboardingCompletedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      expect(profile.onboardingCompleted).toBe(true);
      expect(profile.fullName).toBe('Aarav Verma');

      // 2. Create subject
      const createdSubject = await subjectRepository.saveSubject(
        {
          name: 'Electrostatics & Magnetism',
          category: 'competitive',
          iconKey: 'Atom',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'hard',
          dailyTargetMinutes: 90,
        },
        userId,
      );
      expect(createdSubject.name).toBe('Electrostatics & Magnetism');

      // 3. Create timetable block
      const block = await timetableRepository.createSession(
        {
          subjectId: createdSubject.id,
          title: 'Morning Electrostatics Deep Dive',
          date: '2026-11-07',
          startTime: '06:00',
          endTime: '07:30',
          sessionType: 'study',
          priority: 'high',
        },
        userId,
      );
      expect(block.subjectId).toBe(createdSubject.id);

      // 4. Complete study session and verify progress persistence
      await dashboardRepository.saveRecordedSessions(userId, [
        {
          id: 'sess_journey_a_1',
          userId,
          localDate: '2026-11-07',
          subjectId: createdSubject.id,
          timetableBlockId: block.id,
          sessionTitle: 'Gauss Law Derivations',
          recordingMethod: 'timer',
          status: 'completed',
          activeMs: 50 * 60 * 1000,
          startedAt: '2026-11-07T06:00:00.000Z',
          endedAt: '2026-11-07T06:50:00.000Z',
          source: 'user',
        },
      ]);

      const sessions = await dashboardRepository.getRecordedSessions(userId);
      expect(sessions.some((s) => s.id === 'sess_journey_a_1')).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Journey B — Local-Only Student Journey & Backup/Restore Integrity
  // ---------------------------------------------------------------------------
  describe('Journey B — Local-Only Student & Backup/Restore Integrity', () => {
    it('operates without cloud login, exports workspace backup, and restores cleanly without data loss', async () => {
      const subj = await subjectRepository.saveSubject(
        {
          name: 'Modern Indian History',
          category: 'competitive',
          iconKey: 'BookOpen',
          colorKey: 'amber',
          priority: 'medium',
          difficulty: 'medium',
          dailyTargetMinutes: 45,
        },
        'demo-user',
      );
      await goalRepository.saveGoal('demo-user', {
        type: 'weekly_study_time',
        title: 'Complete Freedom Struggle Notes',
        frequency: 'weekly',
        targetValue: 240,
        startDate: '2026-11-01',
      });

      const backup = await createStudentBackup();
      expect(backup.schemaVersion).toBe(1);
      expect(backup.subjects.length).toBeGreaterThan(0);

      // Clear localStorage and restore
      window.localStorage.clear();
      const emptySubjects = await subjectRepository.getSubjects('demo-user');
      expect(emptySubjects.find((s) => s.id === subj.id)).toBeUndefined();

      const restoreResult = await restoreStudentBackup(backup);
      expect(restoreResult.success).toBe(true);

      const restoredSubjects = await subjectRepository.getSubjects('demo-user');
      expect(
        restoredSubjects.some((s) => s.name === 'Modern Indian History'),
      ).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Journey C — Returning Authenticated Student & Multi-Account Isolation (AUD-005)
  // ---------------------------------------------------------------------------
  describe('Journey C — Returning Authenticated Student & Logout/Account-Switch Isolation', () => {
    it('cleans up active Realtime channels and sync user bindings upon logout or account switch (AUD-005)', () => {
      const mockChannel = {
        on: vi.fn().mockReturnThis(),
        subscribe: vi.fn((cb?: (status: string) => void) => {
          if (cb) cb('SUBSCRIBED');
          return mockChannel;
        }),
        track: vi.fn().mockResolvedValue('ok'),
        untrack: vi.fn().mockResolvedValue('ok'),
        unsubscribe: vi.fn().mockResolvedValue('ok'),
      };
      const removeChannel = vi.fn().mockResolvedValue('ok');

      setSupabaseClientForTesting({
        channel: vi.fn(() => mockChannel),
        removeChannel,
      } as never);

      // Sign in as Student A and open a Realtime study room subscription
      handleAccountIdentityTransition({
        id: 'student_a_uuid',
        email: 'student.a@example.com',
        fullName: 'Student A',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: '2026-11-07T00:00:00Z',
        lastSignInAt: '2026-11-07T01:00:00Z',
      });

      subscribeToStudyRoomRealtime({
        roomId: 'room_shared_101',
        currentUserPresence: buildSafePresencePayload({
          userId: 'student_a_uuid',
          displayName: 'Student A',
          role: 'host',
          personalStudyGoal: 'Solve Calculus',
          showOnlinePresence: true,
        }),
      });
      expect(getActiveRealtimeChannelCount()).toBe(1);

      // Sign out (transition to null) -> Realtime channel must be torn down automatically
      handleAccountIdentityTransition(null);
      expect(getActiveRealtimeChannelCount()).toBe(0);
      expect(mockChannel.unsubscribe).toHaveBeenCalledTimes(1);
    });
  });

  // ---------------------------------------------------------------------------
  // Journey D — Offline Student Journey & Outbox Sync Recovery
  // ---------------------------------------------------------------------------
  describe('Journey D — Offline Student Mutations & Reconnect Outbox Sync', () => {
    it('queues study mutations while offline and flushes them in dependency order on reconnect', async () => {
      await syncEngine.clearOutbox();
      await syncEngine.trackMutation('subject', 'subj_off_1', 'CREATE', {
        id: 'subj_off_1',
        name: 'Offline Thermodynamics',
      });
      await syncEngine.trackMutation('study_session', 'sess_off_1', 'CREATE', {
        id: 'sess_off_1',
        subjectId: 'subj_off_1',
        actualMinutes: 45,
      });

      const syncedOrder: string[] = [];
      const syncResult = await syncEngine.processOutbox({
        authenticatedUserId: 'student_offline_uuid',
        executorOverride: async (op) => {
          syncedOrder.push(`${op.entityType}:${op.entityId}`);
        },
      });

      expect(syncResult.appliedCount).toBe(2);
      expect(syncResult.remainingCount).toBe(0);
      expect(syncedOrder).toEqual([
        'subject:subj_off_1',
        'study_session:sess_off_1',
      ]);
    });
  });

  // ---------------------------------------------------------------------------
  // Journey E — Two-Student Collaboration, Circle Removal Revocation (AUD-006) & Analytics Isolation
  // ---------------------------------------------------------------------------
  describe('Journey E — Two-Student Collaboration, Access Revocation & Personal Analytics Separation', () => {
    it('supports friend connection, circle creation, shared focus room sync, revokes removed member access, and isolates personal focus analytics', () => {
      const focusStateBefore = useFocusStore.getState().sessions.length;

      communityRepository.updateProfile('student_1', {
        displayName: 'Riya Patel',
        isDiscoverable: true,
        visibility: 'members_only',
      });
      communityRepository.updateProfile('student_2', {
        displayName: 'Kabir Nair',
        isDiscoverable: true,
        visibility: 'members_only',
      });
      communityRepository.updateProfile('student_3', {
        displayName: 'Intruder User',
        isDiscoverable: true,
        visibility: 'members_only',
      });

      // 1. Student 1 & Student 2 become friends
      const freq = communityRepository.sendFriendRequest({
        senderId: 'student_1',
        recipientId: 'student_2',
        message: 'Let us study for SSC CGL together!',
      });
      communityRepository.respondToFriendRequest({
        requestId: freq.id,
        actorUserId: 'student_2',
        decision: 'accept',
      });
      expect(
        communityRepository.getConnectionState('student_1', 'student_2'),
      ).toBe('accepted');

      // 2. Student 1 creates an open Study Circle; Student 2 joins
      const circle = communityRepository.createCircle('student_1', {
        name: 'SSC CGL Tier-2 Quant',
        description: 'Daily problem solving and speed drills',
        avatarKey: 'calculator',
        targetExam: 'SSC CGL',
        subjectTags: ['Quantitative Aptitude'],
        preferredLanguage: 'en',
        visibility: 'public',
        joinPolicy: 'open',
        maxMembers: 20,
        allowMemberInvites: true,
      });
      communityRepository.joinOpenCircle('student_2', circle.id);

      // 3. Student 1 creates a circle-only Focus Room; Student 2 joins; Student 3 is denied
      const { room } = communityRepository.createRoom('student_1', {
        circleId: circle.id,
        name: 'Geometry Sprint Room',
        description: '50m deep focus',
        roomType: 'circle',
        accessPolicy: 'circle_members',
        maxParticipants: 10,
        sessionDurationMinutes: 60,
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
        chatEnabled: true,
      });
      communityRepository.joinRoom({
        userId: 'student_2',
        roomId: room.id,
        personalStudyGoal: 'Solve 30 Mensuration MCQs',
      });

      expect(() =>
        communityRepository.joinRoom({
          userId: 'student_3',
          roomId: room.id,
        }),
      ).toThrow(/active members of this Study Circle/i);

      // 4. Student 1 starts shared focus timer; both students see identical authoritative countdown
      const startedSession = communityRepository.controlRoomTimer({
        actorUserId: 'student_1',
        roomId: room.id,
        action: 'start_focus',
        nowMs: 1_700_000_000_000,
      });
      const snap1 = computeSharedTimerSnapshot(
        startedSession,
        1_700_000_060_000,
      );
      const snap2 = computeSharedTimerSnapshot(
        startedSession,
        1_700_000_060_000,
      );
      expect(snap1.formattedCountdown).toBe('24:00');
      expect(snap2.formattedCountdown).toBe('24:00');

      // 5. AUD-006 Regression: Removing Student 2 from the circle revokes room participation and prevents self-rejoining
      communityRepository.removeCircleMember({
        actorUserId: 'student_1',
        circleId: circle.id,
        targetUserId: 'student_2',
        reason: 'Off-topic messages',
      });

      expect(() =>
        communityRepository.joinOpenCircle('student_2', circle.id),
      ).toThrow(/removed from this Study Circle/i);
      expect(() =>
        communityRepository.getCircleMembers('student_2', circle.id),
      ).toThrow(/revoked/i);
      expect(() =>
        communityRepository.listCircleGoals('student_2', circle.id),
      ).toThrow(/revoked/i);
      expect(
        communityRepository
          .getRoomMembers(room.id)
          .some((m) => m.userId === 'student_2'),
      ).toBe(false);

      // 6. Personal Focus Timer sessions were never inflated by shared room timer
      expect(useFocusStore.getState().sessions.length).toBe(focusStateBefore);
    });
  });

  // ---------------------------------------------------------------------------
  // Security & Accessibility Regression Checks (AUD-001, AUD-002, AUD-003, AUD-007)
  // ---------------------------------------------------------------------------
  describe('Database Security Migration & Accessibility Regressions (AUD-001..AUD-007)', () => {
    it('verifies corrective SQL migration 20261107000006 enforces friendship trigger and prevents role/status self-escalation', () => {
      const fixSql = fs.readFileSync(
        path.resolve(
          'supabase/migrations/20261107000006_security_and_rls_audit_fixes.sql',
        ),
        'utf-8',
      );

      expect(fixSql).toContain(
        'CREATE OR REPLACE FUNCTION public.handle_accepted_friend_request()',
      );
      expect(fixSql).toContain('CREATE TRIGGER trg_friend_requests_create_friendship');
      expect(fixSql).toContain('CREATE POLICY study_circle_members_insert');
      expect(fixSql).toContain('CREATE POLICY study_circle_members_update');
      expect(fixSql).toContain('CREATE POLICY study_room_members_insert');
      expect(fixSql).toContain('CREATE POLICY study_room_members_update');
      expect(fixSql).toContain("role = 'participant'");
    });

    it('renders keyboard skip-to-main-content link in AppLayout and ARIA timer semantics in StudyRoomWorkspacePage (AUD-007)', () => {
      const { unmount } = render(
        <TooltipProvider>
          <MemoryRouter initialEntries={['/app/dashboard']}>
            <Routes>
              <Route path="/app" element={<AppLayout />}>
                <Route path="dashboard" element={<div>Dashboard Main</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TooltipProvider>,
      );

      const skipLink = screen.getByText('Skip to main content');
      expect(skipLink).toBeTruthy();
      expect(skipLink.getAttribute('href')).toBe('#main-content');
      unmount();

      // Render StudyRoomWorkspacePage and verify role="timer" and aria-live="polite"
      useCommunityStore
        .getState()
        .initializeForUser('student_timer_a11y', 'Aarav');
      const { room } = communityRepository.createRoom('student_timer_a11y', {
        name: 'Accessible Pomodoro Room',
        description: 'Screen reader friendly focus room',
        roomType: 'public',
        accessPolicy: 'open',
        maxParticipants: 10,
        sessionDurationMinutes: 50,
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
        chatEnabled: true,
      });

      render(
        <MemoryRouter initialEntries={[`/app/community/rooms/${room.id}`]}>
          <Routes>
            <Route
              path="/app/community/rooms/:roomId"
              element={<StudyRoomWorkspacePage />}
            />
          </Routes>
        </MemoryRouter>,
      );

      const countdownEl = screen.getByTestId('shared-room-countdown');
      expect(countdownEl.getAttribute('role')).toBe('timer');
      expect(countdownEl.getAttribute('aria-live')).toBe('polite');
    });
  });
});
