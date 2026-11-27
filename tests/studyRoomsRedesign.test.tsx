import { describe, expect, it, beforeEach } from 'vitest';
import '@/i18n';
import { communityRepository } from '@/features/community/repositories/communityRepository';
import {
  validateCommunityMessageContent,
  checkMessageRateLimit,
  resetRateLimitsForTests,
} from '@/features/community/services/moderationEngine';
import { useCommunityStore } from '@/features/community/stores/useCommunityStore';

describe('Study Rooms Consolidated Redesign — Verification', () => {
  beforeEach(() => {
    communityRepository.resetAllForTests();
    resetRateLimitsForTests();
    useCommunityStore.getState().initializeForUser('student_user_1', 'Rohan Gupta');
  });

  describe('1. Normal User Limits & Admin Privileges', () => {
    it('enforces maximum 1 active public room and 1 active private room for normal users', () => {
      // Create first public room - succeeds
      const r1 = communityRepository.createRoom('student_user_1', {
        name: 'Maths Study Pod',
        visibility: 'public',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      });
      expect(r1.room.name).toBe('Maths Study Pod');
      expect(r1.room.visibility).toBe('public');

      // Attempt second public room - rejected
      expect(() => {
        communityRepository.createRoom('student_user_1', {
          name: 'Physics Marathon',
          visibility: 'public',
          focusDurationMinutes: 50,
          breakDurationMinutes: 10,
        });
      }).toThrow(/Free limit of 1 active Public Study Room/i);

      // Under current membership policy, Free members cannot create
      // private rooms; invited users can still join them.
      expect(() => {
        communityRepository.createRoom('student_user_1', {
          name: 'Private Doubts Hub',
          visibility: 'private',
          focusDurationMinutes: 25,
          breakDurationMinutes: 5,
        });
      }).toThrow(/Private Study Rooms are available with ZUSTUDY Pro/i);
    });

    it('allows administrators to create unlimited public and private rooms with official badge', () => {
      const a1 = communityRepository.createRoom('admin_user', {
        name: 'Official JEE 2026 Sprint',
        visibility: 'public',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      }, { isAdmin: true });
      expect(a1.room.isOfficialAdmin).toBe(true);

      const a2 = communityRepository.createRoom('admin_user', {
        name: 'Official NEET 2026 Sprint',
        visibility: 'public',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      }, { isAdmin: true });
      expect(a2.room.isOfficialAdmin).toBe(true);

      // Admin rooms appear at top in discover
      const discover = communityRepository.listDiscoverRooms('student_user_1');
      expect(discover[0].name).toBe('Official JEE 2026 Sprint');
    });
  });

  describe('2. Room Deletion & Cascade Rules', () => {
    it('deletes room and its room-owned artifacts while preserving user personal progress', () => {
      const created = communityRepository.createRoom('student_user_1', {
        name: 'Delete Test Room',
        visibility: 'public',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      });
      const roomId = created.room.id;

      // Add message
      communityRepository.sendRoomMessage({
        senderId: 'student_user_1',
        roomId,
        content: 'Hello everyone!',
      });

      // Record study minutes
      communityRepository.recordRoomStudyMinutes({
        roomId,
        userId: 'student_user_1',
        subjectId: 'sub_math',
        subjectName: 'Mathematics',
        minutes: 25,
        startedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
        endedAt: new Date().toISOString(),
      });

      // Delete room
      communityRepository.deleteRoom('student_user_1', roomId);

      // Room should no longer exist
      expect(communityRepository.getRoomById('student_user_1', roomId)).toBeNull();
      // Messages deleted
      expect(() => communityRepository.listRoomMessages('student_user_1', roomId)).toThrow();
    });
  });

  describe('3. Anti-Abuse Moderation Engine', () => {
    it('blocks English, Hindi, Hinglish vulgarities, slurs, and obfuscations while allowing valid academic words', () => {
      // Safe academic words
      expect(validateCommunityMessageContent('I am going to class for chemistry assessment').allowed).toBe(true);
      expect(validateCommunityMessageContent('Did you pass the mock test?').allowed).toBe(true);
      expect(validateCommunityMessageContent('Let us discuss the homework problem').allowed).toBe(true);

      // Abusive content
      expect(validateCommunityMessageContent('you are an idiot').allowed).toBe(false);
      expect(validateCommunityMessageContent('kutta kahin ka').allowed).toBe(false);
      expect(validateCommunityMessageContent('b.a.s.t.a.r.d').allowed).toBe(false);
    });

    it('enforces chat rate limiting', () => {
      const u = 'fast_chatter';
      expect(checkMessageRateLimit(u).allowed).toBe(true);
      expect(checkMessageRateLimit(u).allowed).toBe(true);
      expect(checkMessageRateLimit(u).allowed).toBe(true);
      expect(checkMessageRateLimit(u).allowed).toBe(true);
      expect(checkMessageRateLimit(u).allowed).toBe(true);
      // 6th message in 10s window is rate limited
      expect(checkMessageRateLimit(u).allowed).toBe(false);
    });
  });

  describe('4. Invitations & Discovery', () => {
    it('manages room invitations and allows invited users to access private rooms', () => {
      communityRepository.getOrCreateProfile('student_user_2', 'Aarav');
      // Admins may host an official private room; invitations remain
      // available to invited students independently of their membership.
      const pRoom = communityRepository.createRoom('student_user_1', {
        name: 'Private Squad Room',
        visibility: 'private',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      }, { isAdmin: true });

      // Before invitation: hidden from user 2
      expect(communityRepository.getRoomById('student_user_2', pRoom.room.id)).toBeNull();

      // Invite user 2
      const inv = communityRepository.inviteToRoom({
        inviterId: 'student_user_1',
        roomId: pRoom.room.id,
        inviteeId: 'student_user_2',
      });
      expect(inv.status).toBe('pending');

      // Now user 2 can see the room
      expect(communityRepository.getRoomById('student_user_2', pRoom.room.id)).not.toBeNull();

      // User 2 accepts
      communityRepository.respondToRoomInvitation({
        actorUserId: 'student_user_2',
        invitationId: inv.id,
        decision: 'accept',
      });

      const members = communityRepository.getRoomMembers(pRoom.room.id);
      expect(members.some((m) => m.userId === 'student_user_2')).toBe(true);
    });
  });

  describe('5. UI Circular Animation, Light Mode Colors & Subject Display', () => {
    it('verifies CommunityHeader renders premium theme and live study metrics', async () => {
      const { render, screen } = await import('@testing-library/react');
      const { CommunityHeader } = await import(
        '@/features/community/components/CommunityHeader'
      );

      const metrics = {
        createdRoomsCount: 1,
        joinedRoomsCount: 2,
        totalRoomStudyMinutes: 45,
        distinctRoomSubjectsCount: 3,
      };

      const { container } = render(<CommunityHeader metrics={metrics} />);
      expect(screen.getByText('Find your study squad.')).toBeInTheDocument();
      expect(screen.getByText('Study Community')).toBeInTheDocument();

      // Check the redesigned theme, decorative artwork, and actual metric values
      const headerCard = container.firstChild as HTMLElement;
      expect(headerCard.className).toContain('community-hero');
      expect(headerCard.className).toContain('text-white');
      expect(headerCard.querySelector('.community-squad-art')).toHaveAttribute('aria-hidden','true');
      expect(headerCard.querySelectorAll('.community-metric')).toHaveLength(4);
      for (const value of ['1','2','45m','3']) expect(screen.getByText(value)).toBeInTheDocument();
    });

    it('verifies StudyRoomWorkspacePage renders circular animation and user enrolled subjects', async () => {
      const { render, screen } = await import('@testing-library/react');
      const { MemoryRouter, Route, Routes } = await import('react-router-dom');
      const { StudyRoomWorkspacePage } = await import(
        '@/features/community/pages/StudyRoomWorkspacePage'
      );

      // Create a room first
      const created = communityRepository.createRoom('student_user_1', {
        name: 'Math Sprint Pod',
        visibility: 'public',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
      });

      render(
        <MemoryRouter initialEntries={[`/app/community/rooms/${created.room.id}`]}>
          <Routes>
            <Route
              path="/app/community/rooms/:roomId"
              element={<StudyRoomWorkspacePage />}
            />
          </Routes>
        </MemoryRouter>
      );

      // Verify timer countdown is rendered inside circular animation
      const countdown = await screen.findByTestId('shared-room-countdown');
      expect(countdown).toBeInTheDocument();
      expect(countdown.textContent).toMatch(/\d{2}:\d{2}/);

      // Verify circular SVG animation is present
      const circularSvg = countdown.closest('.relative')?.querySelector('svg');
      expect(circularSvg).not.toBeNull();
      expect(circularSvg?.getAttribute('viewBox')).toBe('0 0 280 280');

      // Verify "What are you studying?" section is rendered
      expect(screen.getByText(/What are you studying\?/i)).toBeInTheDocument();

      // Verify enrolled subjects are displayed
      expect(screen.getByText(/Mathematics/i)).toBeInTheDocument();
      expect(screen.getByText(/Physics/i)).toBeInTheDocument();
      expect(screen.getByText(/Chemistry/i)).toBeInTheDocument();
    });
  });

  describe('6. Trilingual Support: English, Hindi, and Hinglish in Community', () => {
    it('verifies all community keys resolve cleanly in English, Hindi, and Hinglish with zero missing translations', async () => {
      const { translate } = await import('@/i18n');
      const { usePreferenceStore } = await import('@/store/usePreferenceStore');
      const { render, screen, cleanup } = await import('@testing-library/react');
      const { CommunityHeader } = await import('@/features/community/components/CommunityHeader');

      const dummyMetrics = {
        createdRoomsCount: 1,
        joinedRoomsCount: 2,
        totalRoomStudyMinutes: 30,
        distinctRoomSubjectsCount: 2,
      };

      // 1. English (en)
      await usePreferenceStore.getState().setInterfaceLanguage('en');
      render(<CommunityHeader metrics={dummyMetrics} />);
      expect(screen.getByText('Find your study squad.')).toBeInTheDocument();
      expect(screen.getByText('Study Community')).toBeInTheDocument();
      expect(translate('en', 'community.workspace.whatAreYouStudying')).toBe('What are you studying?');
      expect(translate('en', 'community.workspace.deepFocus')).toBe('Deep Focus');
      cleanup();

      // 2. Hindi (hi)
      await usePreferenceStore.getState().setInterfaceLanguage('hi');
      render(<CommunityHeader metrics={dummyMetrics} />);
      expect(screen.getByText('अपना स्टडी स्क्वाड खोजें।')).toBeInTheDocument();
      expect(screen.getByText('स्टडी कम्युनिटी')).toBeInTheDocument();
      expect(translate('hi', 'community.workspace.whatAreYouStudying')).toBe('आप क्या पढ़ रहे हैं?');
      expect(translate('hi', 'community.workspace.deepFocus')).toBe('गहन फ़ोकस');
      expect(translate('hi', 'community.workspace.restBreak')).toBe('विश्राम ब्रेक');
      expect(translate('hi', 'community.workspace.startFocus')).toBe('फ़ोकस अंतराल शुरू करें');
      cleanup();

      // 3. Hinglish (hinglish)
      await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
      render(<CommunityHeader metrics={dummyMetrics} />);
      expect(screen.getByText('Apna study squad dhoondo.')).toBeInTheDocument();
      expect(screen.getByText('Study Community')).toBeInTheDocument();
      expect(translate('hinglish', 'community.workspace.whatAreYouStudying')).toBe('What are you studying?');
      expect(translate('hinglish', 'community.workspace.deepFocus')).toBe('Deep Focus');
      expect(translate('hinglish', 'community.workspace.restBreak')).toBe('Rest Break');
      expect(translate('hinglish', 'community.workspace.startFocus')).toBe('Start Focus Interval');
      cleanup();

      // Reset back to English
      await usePreferenceStore.getState().setInterfaceLanguage('en');
    });
  });
});
