import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n';
import { communityRepository } from '@/features/community/repositories/communityRepository';
import {
  computeSharedTimerSnapshot,
  transitionSharedRoomSession,
} from '@/features/community/services/sharedRoomTimerEngine';
import {
  buildSafePresencePayload,
  cleanupAllCommunityChannels,
  filterActiveParticipantPresence,
  getActiveRealtimeChannelCount,
  PRESENCE_TTL_MS,
  subscribeToStudyRoomRealtime,
} from '@/features/community/services/roomPresenceService';
import { useCommunityStore } from '@/features/community/stores/useCommunityStore';
import { useFocusStore } from '@/store/useFocusStore';
import { CommunityHubPage } from '@/features/community/pages/CommunityHubPage';
import { StudyCirclesPage } from '@/features/community/pages/StudyCirclesPage';
import { StudyCircleDetailPage } from '@/features/community/pages/StudyCircleDetailPage';
import { StudyRoomsPage } from '@/features/community/pages/StudyRoomsPage';
import { StudyRoomWorkspacePage } from '@/features/community/pages/StudyRoomWorkspacePage';

describe('Prompt 23 — Student Community, Study Circles & Collaborative Focus Rooms', () => {
  beforeEach(() => {
    communityRepository.resetAllForTests();
    cleanupAllCommunityChannels();
    useCommunityStore.getState().initializeForUser('student_a', 'Aarav Sharma');
  });

  // ---------------------------------------------------------------------------
  // 1. Community Profile & Privacy Boundaries
  // ---------------------------------------------------------------------------
  describe('Community Profile & Privacy Controls', () => {
    it('creates privacy-safe community profiles without exposing email or private analytics', () => {
      const profile = communityRepository.getOrCreateProfile(
        'student_a',
        'Aarav Sharma',
      );
      expect(profile.displayName).toBe('Aarav Sharma');
      expect(profile.isDiscoverable).toBe(false);
      expect(profile.visibility).toBe('members_only');
      expect('email' in profile).toBe(false);
    });

    it('enforces opt_out and friends_only visibility boundaries', () => {
      communityRepository.updateProfile('student_b', {
        displayName: 'Priya Verma',
        visibility: 'opt_out',
        isDiscoverable: false,
      });

      expect(
        communityRepository.getVisibleProfileForViewer('student_a', 'student_b'),
      ).toBeNull();

      communityRepository.updateProfile('student_b', {
        displayName: 'Priya Verma',
        visibility: 'friends_only',
        isDiscoverable: true,
      });

      // Not friends yet -> hidden from discovery and profile view
      expect(
        communityRepository.getVisibleProfileForViewer('student_a', 'student_b'),
      ).toBeNull();
      expect(
        communityRepository
          .discoverProfiles('student_a')
          .some((p) => p.userId === 'student_b'),
      ).toBe(false);

      // Become friends -> now visible
      const req = communityRepository.sendFriendRequest({
        senderId: 'student_a',
        recipientId: 'student_b',
      });
      communityRepository.respondToFriendRequest({
        requestId: req.id,
        actorUserId: 'student_b',
        decision: 'accept',
      });

      const visible = communityRepository.getVisibleProfileForViewer(
        'student_a',
        'student_b',
      );
      expect(visible?.displayName).toBe('Priya Verma');
    });
  });

  // ---------------------------------------------------------------------------
  // 2. Friend Request & Connection Lifecycle
  // ---------------------------------------------------------------------------
  describe('Friend System & Blocking Enforcement', () => {
    it('supports sending, accepting, declining, cancelling, and removing friends', () => {
      communityRepository.getOrCreateProfile('student_b', 'Rohan Gupta');
      const req = communityRepository.sendFriendRequest({
        senderId: 'student_a',
        recipientId: 'student_b',
        message: 'Let us study Organic Chemistry!',
      });

      expect(
        communityRepository.getConnectionState('student_a', 'student_b'),
      ).toBe('pending_outgoing');
      expect(
        communityRepository.getConnectionState('student_b', 'student_a'),
      ).toBe('pending_incoming');

      communityRepository.respondToFriendRequest({
        requestId: req.id,
        actorUserId: 'student_b',
        decision: 'accept',
      });

      expect(
        communityRepository.getConnectionState('student_a', 'student_b'),
      ).toBe('accepted');
      expect(communityRepository.listFriends('student_a')).toHaveLength(1);

      communityRepository.removeFriend('student_a', 'student_b');
      expect(
        communityRepository.getConnectionState('student_a', 'student_b'),
      ).toBe('none');
    });

    it('prevents self-friend requests and duplicate pending requests', () => {
      expect(() =>
        communityRepository.sendFriendRequest({
          senderId: 'student_a',
          recipientId: 'student_a',
        }),
      ).toThrow(/cannot send a friend request to yourself/i);

      communityRepository.getOrCreateProfile('student_b', 'Neha');
      communityRepository.sendFriendRequest({
        senderId: 'student_a',
        recipientId: 'student_b',
      });

      expect(() =>
        communityRepository.sendFriendRequest({
          senderId: 'student_a',
          recipientId: 'student_b',
        }),
      ).toThrow(/pending friend request already exists/i);

      expect(() =>
        communityRepository.sendFriendRequest({
          senderId: 'student_b',
          recipientId: 'student_a',
        }),
      ).toThrow(/pending friend request already exists/i);
    });

    it('severs friendships, cancels requests, and blocks future interactions when blocked', () => {
      communityRepository.getOrCreateProfile('student_b', 'Kabir');
      const req = communityRepository.sendFriendRequest({
        senderId: 'student_a',
        recipientId: 'student_b',
      });
      communityRepository.respondToFriendRequest({
        requestId: req.id,
        actorUserId: 'student_b',
        decision: 'accept',
      });

      communityRepository.blockUser({
        blockerId: 'student_a',
        blockedId: 'student_b',
        reason: 'Spamming',
      });

      expect(
        communityRepository.getConnectionState('student_a', 'student_b'),
      ).toBe('blocked');
      expect(communityRepository.listFriends('student_a')).toHaveLength(0);

      expect(() =>
        communityRepository.sendFriendRequest({
          senderId: 'student_b',
          recipientId: 'student_a',
        }),
      ).toThrow(/Cannot send a friend request/i);
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Study Circles, Roles, Ownership Transfer & Goals
  // ---------------------------------------------------------------------------
  describe('Study Circles & Role Permissions', () => {
    it('enforces public, private, and approval-required circle rules', () => {
      const privateCircle = communityRepository.createCircle('student_a', {
        name: 'Private Olympiad Cohort',
        visibility: 'private',
        joinPolicy: 'invite_only',
      });

      // Outsider cannot view private circle or join directly
      expect(
        communityRepository.getCircleById('student_b', privateCircle.id),
      ).toBeNull();
      expect(() =>
        communityRepository.joinOpenCircle('student_b', privateCircle.id),
      ).toThrow(/invitation or approval/i);

      // Invite student_b -> student_b can now view and accept
      const invite = communityRepository.inviteToCircle({
        inviterId: 'student_a',
        circleId: privateCircle.id,
        inviteeId: 'student_b',
      });
      communityRepository.respondToCircleInvitation({
        invitationId: invite.id,
        actorUserId: 'student_b',
        decision: 'accept',
      });

      const members = communityRepository.getCircleMembers(
        'student_b',
        privateCircle.id,
      );
      expect(members).toHaveLength(2);
    });

    it('enforces role hierarchy and prevents owners from leaving multi-member circles without ownership transfer', () => {
      const circle = communityRepository.createCircle('student_a', {
        name: 'JEE Physics Masters',
        visibility: 'public',
        joinPolicy: 'open',
      });
      communityRepository.joinOpenCircle('student_b', circle.id);

      // Regular member cannot edit circle details
      expect(() =>
        communityRepository.updateCircle('student_b', circle.id, {
          name: 'Hacked Name',
        }),
      ).toThrow(/Permission denied/i);

      // Owner cannot leave while student_b is active without transferring ownership
      expect(() =>
        communityRepository.leaveCircle('student_a', circle.id),
      ).toThrow(/must transfer ownership/i);

      // Transfer ownership to student_b -> student_a becomes admin and can leave
      communityRepository.transferCircleOwnership({
        ownerUserId: 'student_a',
        circleId: circle.id,
        newOwnerUserId: 'student_b',
      });

      communityRepository.leaveCircle('student_a', circle.id);
      const remaining = communityRepository.getCircleMembers(
        'student_b',
        circle.id,
      );
      expect(remaining).toHaveLength(1);
      expect(remaining[0].userId).toBe('student_b');
      expect(remaining[0].role).toBe('owner');
    });

    it('tracks shared circle accountability goals and member contributions', () => {
      const circle = communityRepository.createCircle('student_a', {
        name: 'NEET Biology Daily Target',
        visibility: 'public',
        joinPolicy: 'open',
      });
      communityRepository.joinOpenCircle('student_b', circle.id);

      const goal = communityRepository.createCircleGoal({
        actorUserId: 'student_a',
        circleId: circle.id,
        input: {
          title: 'Complete 10 NCERT Revision Sessions',
          unit: 'sessions',
          targetValue: 10,
        },
      });

      communityRepository.contributeToCircleGoal({
        userId: 'student_a',
        goalId: goal.id,
        amount: 6,
      });
      const updated = communityRepository.contributeToCircleGoal({
        userId: 'student_b',
        goalId: goal.id,
        amount: 4,
      });

      expect(updated.currentValue).toBe(10);
      expect(updated.status).toBe('completed');
      expect(updated.memberContributions['student_a']).toBe(6);
      expect(updated.memberContributions['student_b']).toBe(4);
    });
  });

  // ---------------------------------------------------------------------------
  // 4. Group Discussion & Message Moderation
  // ---------------------------------------------------------------------------
  describe('Group Discussion Messages & Sanitization', () => {
    it('sanitizes HTML tags, validates message length, and enforces author/moderator permissions', () => {
      const circle = communityRepository.createCircle('student_a', {
        name: 'Calculus Study Circle',
        visibility: 'public',
        joinPolicy: 'open',
      });
      communityRepository.joinOpenCircle('student_b', circle.id);

      // Non-member student_c cannot read or post messages
      expect(() =>
        communityRepository.sendCircleMessage({
          senderId: 'student_c',
          circleId: circle.id,
          content: 'Hello',
        }),
      ).toThrow(/Permission denied/i);

      // HTML sanitization
      const msg = communityRepository.sendCircleMessage({
        senderId: 'student_b',
        circleId: circle.id,
        content: '<script>alert("xss")</script>Integration by parts solved!',
      });
      expect(msg.content).toBe('alert("xss")Integration by parts solved!');

      // Empty message rejected
      expect(() =>
        communityRepository.sendCircleMessage({
          senderId: 'student_b',
          circleId: circle.id,
          content: '   ',
        }),
      ).toThrow(/cannot be empty/i);

      // Moderator/Owner can delete member's message and record moderation action
      const deleted = communityRepository.deleteCircleMessage({
        actorUserId: 'student_a',
        messageId: msg.id,
        reason: 'Off-topic',
      });
      expect(deleted.isDeleted).toBe(true);
      expect(deleted.content).toBe('[Message removed]');
      expect(communityRepository.listModerationActions().length).toBeGreaterThan(
        0,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Collaborative Focus Rooms & Authoritative Shared Timer
  // ---------------------------------------------------------------------------
  describe('Collaborative Focus Rooms & Shared Timer Synchronization', () => {
    it('computes accurate countdowns from authoritative timestamps across pause, resume, and late joins', () => {
      const startMs = 1_700_000_000_000;
      const { room, session } = communityRepository.createRoom('student_a', {
        name: 'Deep Work Pomodoro Room',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      });

      // Idle snapshot
      const idleSnap = computeSharedTimerSnapshot(session, startMs);
      expect(idleSnap.phase).toBe('idle');
      expect(idleSnap.formattedCountdown).toBe('25:00');

      // Start focus at startMs
      const runningSession = transitionSharedRoomSession({
        session,
        actorUserId: 'student_a',
        actorRole: 'host',
        action: 'start_focus',
        expectedVersion: session.version,
        nowMs: startMs,
      });
      expect(runningSession.phase).toBe('focus');
      expect(runningSession.version).toBe(2);

      // Late joiner arrives 5 minutes (300,000 ms) later -> sees exact 20:00 remaining
      const fiveMinLaterMs = startMs + 5 * 60 * 1000;
      const lateJoinerSnap = computeSharedTimerSnapshot(
        runningSession,
        fiveMinLaterMs,
      );
      expect(lateJoinerSnap.formattedCountdown).toBe('20:00');
      expect(lateJoinerSnap.progressPercent).toBe(20);

      // Host pauses at +5 minutes
      const pausedSession = transitionSharedRoomSession({
        session: runningSession,
        actorUserId: 'student_a',
        actorRole: 'host',
        action: 'pause',
        expectedVersion: runningSession.version,
        nowMs: fiveMinLaterMs,
      });
      expect(pausedSession.phase).toBe('paused');
      expect(pausedSession.remainingMsWhenPaused).toBe(20 * 60 * 1000);

      // Even 10 minutes later while paused, countdown remains frozen at 20:00
      const pausedSnap = computeSharedTimerSnapshot(
        pausedSession,
        fiveMinLaterMs + 10 * 60 * 1000,
      );
      expect(pausedSnap.formattedCountdown).toBe('20:00');

      // Resume at +15 minutes -> phaseEndsAt is now +35 minutes
      const resumeAtMs = fiveMinLaterMs + 10 * 60 * 1000;
      const resumedSession = transitionSharedRoomSession({
        session: pausedSession,
        actorUserId: 'student_a',
        actorRole: 'host',
        action: 'resume',
        expectedVersion: pausedSession.version,
        nowMs: resumeAtMs,
      });
      expect(resumedSession.phase).toBe('focus');
      const afterResumeSnap = computeSharedTimerSnapshot(
        resumedSession,
        resumeAtMs + 60 * 1000,
      );
      expect(afterResumeSnap.formattedCountdown).toBe('19:00');

      // Non-host participant cannot control the shared timer
      communityRepository.joinRoom({ userId: 'student_b', roomId: room.id });
      expect(() =>
        communityRepository.controlRoomTimer({
          actorUserId: 'student_b',
          roomId: room.id,
          action: 'pause',
        }),
      ).toThrow(/Permission denied/i);

      // Stale optimistic concurrency version is rejected
      expect(() =>
        transitionSharedRoomSession({
          session: resumedSession,
          actorUserId: 'student_a',
          actorRole: 'host',
          action: 'start_break',
          expectedVersion: 1, // stale version
        }),
      ).toThrow(/Concurrent timer modification detected/i);
    });

    it('never inflates personal Focus Timer sessions or personal study analytics when using shared Focus Rooms', () => {
      const personalSessionsBefore = useFocusStore.getState().sessions.length;

      const { room } = useCommunityStore.getState().createRoom({
        name: 'Shared UPSC Essay Room',
        focusDurationMinutes: 50,
        breakDurationMinutes: 10,
      });
      useCommunityStore.getState().joinRoom(room.id, 'Draft 2 essays');
      useCommunityStore.getState().controlRoomTimer(room.id, 'start_focus');
      useCommunityStore.getState().controlRoomTimer(room.id, 'end_session');

      const personalSessionsAfter = useFocusStore.getState().sessions.length;
      expect(personalSessionsAfter).toBe(personalSessionsBefore);
    });
  });

  // ---------------------------------------------------------------------------
  // 6. Safety Reporting, Moderation Queue & Realtime Presence Cleanup
  // ---------------------------------------------------------------------------
  describe('Safety Reporting, Moderation & Presence Hygiene', () => {
    it('allows users to submit reports while restricting moderation review to authorized moderators', () => {
      const report = communityRepository.submitReport('student_a', {
        targetType: 'message',
        targetId: 'msg_123',
        reason: 'spam',
        description: 'Posted external promotional link',
      });

      expect(communityRepository.listMyReports('student_a')).toHaveLength(1);

      expect(() =>
        communityRepository.listModerationQueue({
          actorUserId: 'student_b',
          isAdminOrModerator: false,
        }),
      ).toThrow(/Permission denied/i);

      expect(() =>
        communityRepository.reviewReport({
          actorUserId: 'student_b',
          isAdminOrModerator: false,
          reportId: report.id,
          status: 'action_taken',
        }),
      ).toThrow(/Permission denied/i);

      const reviewed = communityRepository.reviewReport({
        actorUserId: 'mod_1',
        isAdminOrModerator: true,
        reportId: report.id,
        status: 'action_taken',
        moderatorNotes: 'Message removed and user warned.',
      });
      expect(reviewed.status).toBe('action_taken');
    });

    it('filters stale presence entries past TTL and cleans up Realtime channels on unmount', () => {
      const now = 1_700_000_000_000;
      const freshPresence = buildSafePresencePayload({
        userId: 'student_a',
        displayName: 'Aarav',
        role: 'host',
        showOnlinePresence: true,
        nowMs: now - 10_000,
      });
      const stalePresence = buildSafePresencePayload({
        userId: 'student_b',
        displayName: 'Priya',
        role: 'participant',
        showOnlinePresence: true,
        nowMs: now - (PRESENCE_TTL_MS + 5_000),
      });
      const optedOutPresence = buildSafePresencePayload({
        userId: 'student_c',
        displayName: 'Hidden Student',
        role: 'participant',
        showOnlinePresence: false,
        nowMs: now,
      });

      expect(optedOutPresence).toBeNull();
      const active = filterActiveParticipantPresence(
        [freshPresence!, stalePresence!],
        now,
      );
      expect(active).toHaveLength(1);
      expect(active[0].userId).toBe('student_a');

      const unsub = subscribeToStudyRoomRealtime({
        roomId: 'room_test',
        currentUserPresence: freshPresence,
      });
      unsub();
      expect(getActiveRealtimeChannelCount()).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // 7. UI Route Rendering Verification
  // ---------------------------------------------------------------------------
  describe('Community UI Pages & Routes', () => {
    it('renders CommunityHubPage, StudyCirclesPage, StudyCircleDetailPage, StudyRoomsPage, and StudyRoomWorkspacePage cleanly', () => {
      const circle = useCommunityStore.getState().createCircle({
        name: 'GATE CS Algorithms Circle',
        description: 'Daily graph & dynamic programming practice',
        visibility: 'public',
        joinPolicy: 'open',
      });
      const { room } = useCommunityStore.getState().createRoom({
        name: 'Algorithms Pomodoro Sprint',
        circleId: circle.id,
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      });

      const { unmount: u1 } = render(
        <MemoryRouter initialEntries={['/app/community']}>
          <Routes>
            <Route path="/app/community" element={<CommunityHubPage />} />
          </Routes>
        </MemoryRouter>,
      );
      expect(
        screen.getByText(/Study Community/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Find your study squad/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Algorithms Pomodoro Sprint/i),
      ).toBeInTheDocument();
      u1();

      const { unmount: u2 } = render(
        <MemoryRouter initialEntries={['/app/community/circles']}>
          <Routes>
            <Route
              path="/app/community/circles"
              element={<StudyCirclesPage />}
            />
          </Routes>
        </MemoryRouter>,
      );
      expect(
        screen.getByText(/My Joined Study Circles/i),
      ).toBeInTheDocument();
      u2();

      const { unmount: u3 } = render(
        <MemoryRouter
          initialEntries={[`/app/community/circles/${circle.id}`]}
        >
          <Routes>
            <Route
              path="/app/community/circles/:circleId"
              element={<StudyCircleDetailPage />}
            />
          </Routes>
        </MemoryRouter>,
      );
      expect(
        screen.getByText(/Shared Accountability Goals/i),
      ).toBeInTheDocument();
      u3();

      const { unmount: u4 } = render(
        <MemoryRouter initialEntries={['/app/community/rooms']}>
          <Routes>
            <Route path="/app/community/rooms" element={<StudyRoomsPage />} />
          </Routes>
        </MemoryRouter>,
      );
      expect(
        screen.getByText(/Algorithms Pomodoro Sprint/i),
      ).toBeInTheDocument();
      u4();

      const { unmount: u5 } = render(
        <MemoryRouter initialEntries={[`/app/community/rooms/${room.id}`]}>
          <Routes>
            <Route
              path="/app/community/rooms/:roomId"
              element={<StudyRoomWorkspacePage />}
            />
          </Routes>
        </MemoryRouter>,
      );
      expect(screen.getByTestId('shared-room-countdown')).toHaveTextContent(
        '25:00',
      );
      const startBtn = screen.getByRole('button', {
        name: /Start Focus Interval/i,
      });
      fireEvent.click(startBtn);
      expect(
        screen.getByRole('button', { name: /Pause Timer/i }),
      ).toBeInTheDocument();
      u5();
    });
  });
});
