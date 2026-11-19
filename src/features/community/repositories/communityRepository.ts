import {
  communityMessageSchema,
  communityProfileUpdateSchema,
  createCircleGoalSchema,
  createCommunityReportSchema,
  createStudyCircleSchema,
  createStudyRoomSchema,
  sanitizeCommunityText,
  updateStudyRoomSchema,
  type CreateCircleGoalInput,
  type CreateCommunityReportInput,
  type CreateStudyCircleInput,
  type CreateStudyRoomInput,
  type UpdateStudyRoomInput,
} from '../schemas/communitySchemas';
import {
  checkMessageRateLimit,
  validateCommunityMessageContent,
} from '../services/moderationEngine';
import {
  assertOwnerCanLeaveCircle,
  canActorAssignCircleRole,
  canActorManageTargetRole,
  getCirclePermissionsForRole,
} from '../services/circlePermissions';
import {
  transitionSharedRoomSession,
  type SharedRoomHostAction,
} from '../services/sharedRoomTimerEngine';
import { evaluateStudyRoomCreationAccess } from '@/services/membership/entitlementService';
import { useMembershipStore } from '@/store/useMembershipStore';
import type {
  CommunityChatMessage,
  CommunityModerationActionRecord,
  CommunityOverviewMetrics,
  CommunityProfile,
  CommunityReportRecord,
  FriendConnectionState,
  FriendRequestRecord,
  FriendshipRecord,
  RoomStudyRecord,
  SharedRoomSessionRecord,
  StudyCircleGoalRecord,
  StudyCircleInvitationRecord,
  StudyCircleJoinRequestRecord,
  StudyCircleMemberRecord,
  StudyCircleRecord,
  StudyCircleRole,
  StudyRoomInvitationRecord,
  StudyRoomMemberRecord,
  StudyRoomMemberRole,
  StudyRoomRecord,
  UserBlockRecord,
} from '../types/community';

const STORAGE_KEY = 'zustudy_community_state_v1';

interface PersistedCommunityDatabase {
  profiles: Record<string, CommunityProfile>;
  blocks: UserBlockRecord[];
  friendRequests: FriendRequestRecord[];
  friendships: FriendshipRecord[];
  circles: Record<string, StudyCircleRecord>;
  circleMembers: StudyCircleMemberRecord[];
  circleInvitations: StudyCircleInvitationRecord[];
  circleJoinRequests: StudyCircleJoinRequestRecord[];
  circleMessages: CommunityChatMessage[];
  circleGoals: StudyCircleGoalRecord[];
  rooms: Record<string, StudyRoomRecord>;
  roomMembers: StudyRoomMemberRecord[];
  roomSessions: Record<string, SharedRoomSessionRecord>;
  roomMessages: CommunityChatMessage[];
  roomInvitations: StudyRoomInvitationRecord[];
  roomStudyRecords: RoomStudyRecord[];
  reports: CommunityReportRecord[];
  moderationActions: CommunityModerationActionRecord[];
}

function createEmptyDb(): PersistedCommunityDatabase {
  return {
    profiles: {},
    blocks: [],
    friendRequests: [],
    friendships: [],
    circles: {},
    circleMembers: [],
    circleInvitations: [],
    circleJoinRequests: [],
    circleMessages: [],
    circleGoals: [],
    rooms: {},
    roomMembers: [],
    roomSessions: {},
    roomMessages: [],
    roomInvitations: [],
    roomStudyRecords: [],
    reports: [],
    moderationActions: [],
  };
}

let memoryDb: PersistedCommunityDatabase = loadDb();

function loadDb(): PersistedCommunityDatabase {
  try {
    if (typeof localStorage === 'undefined') return createEmptyDb();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyDb();
    const parsed = JSON.parse(raw) as Partial<PersistedCommunityDatabase>;
    return {
      ...createEmptyDb(),
      ...parsed,
    };
  } catch {
    return createEmptyDb();
  }
}

function saveDb(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryDb));
    }
  } catch {
    // ignore storage quota errors
  }
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function isBlockedBetween(userA: string, userB: string): boolean {
  return memoryDb.blocks.some(
    (b) =>
      (b.blockerId === userA && b.blockedId === userB) ||
      (b.blockerId === userB && b.blockedId === userA),
  );
}

function areUsersFriends(userA: string, userB: string): boolean {
  return memoryDb.friendships.some(
    (f) =>
      (f.userAId === userA && f.userBId === userB) ||
      (f.userAId === userB && f.userBId === userA),
  );
}

function doUsersShareActiveCircle(userA: string, userB: string): boolean {
  const userACircles = new Set(
    memoryDb.circleMembers
      .filter((m) => m.userId === userA && m.status === 'active')
      .map((m) => m.circleId),
  );
  return memoryDb.circleMembers.some(
    (m) =>
      m.userId === userB &&
      m.status === 'active' &&
      userACircles.has(m.circleId),
  );
}

function getActiveCircleMember(
  circleId: string,
  userId: string,
): StudyCircleMemberRecord | undefined {
  return memoryDb.circleMembers.find(
    (m) =>
      m.circleId === circleId && m.userId === userId && m.status === 'active',
  );
}

function recomputeCircleMemberCount(circleId: string): void {
  const circle = memoryDb.circles[circleId];
  if (!circle) return;
  const activeCount = memoryDb.circleMembers.filter(
    (m) => m.circleId === circleId && m.status === 'active',
  ).length;
  circle.memberCount = activeCount;
  circle.updatedAt = new Date().toISOString();
}

function recomputeRoomParticipantCount(roomId: string): void {
  const room = memoryDb.rooms[roomId];
  if (!room) return;
  const joinedCount = memoryDb.roomMembers.filter(
    (m) => m.roomId === roomId && m.status === 'joined',
  ).length;
  room.participantCount = joinedCount;
  room.updatedAt = new Date().toISOString();
}

export const communityRepository = {
  resetAllForTests(): void {
    memoryDb = createEmptyDb();
    saveDb();
  },

  // ---------------------------------------------------------------------------
  // 1. Community Profile & Privacy-Safe Discovery
  // ---------------------------------------------------------------------------
  getOrCreateProfile(
    userId: string,
    defaultDisplayName: string = 'Student',
  ): CommunityProfile {
    const existing = memoryDb.profiles[userId];
    if (existing) return { ...existing };

    const now = new Date().toISOString();
    const created: CommunityProfile = {
      userId,
      displayName: sanitizeCommunityText(defaultDisplayName) || 'Student',
      avatarId: 'avatar_cyan',
      bio: null,
      examInterests: [],
      subjectInterests: [],
      studyGoalsSummary: null,
      preferredLanguage: 'en',
      studyAvailability: null,
      visibility: 'members_only',
      isDiscoverable: false,
      allowFriendRequests: 'everyone',
      showOnlinePresence: true,
      createdAt: now,
      updatedAt: now,
    };

    memoryDb.profiles[userId] = created;
    saveDb();
    return { ...created };
  },

  updateProfile(
    userId: string,
    input: Partial<Omit<CommunityProfile, 'userId' | 'createdAt' | 'updatedAt'>>,
  ): CommunityProfile {
    const current = this.getOrCreateProfile(userId, input.displayName);
    const validated = communityProfileUpdateSchema.parse({
      displayName: input.displayName ?? current.displayName,
      bio: input.bio !== undefined ? input.bio : current.bio,
      examInterests: input.examInterests ?? current.examInterests,
      subjectInterests: input.subjectInterests ?? current.subjectInterests,
      studyGoalsSummary:
        input.studyGoalsSummary !== undefined
          ? input.studyGoalsSummary
          : current.studyGoalsSummary,
      preferredLanguage: input.preferredLanguage ?? current.preferredLanguage,
      studyAvailability:
        input.studyAvailability !== undefined
          ? input.studyAvailability
          : current.studyAvailability,
      visibility: input.visibility ?? current.visibility,
      isDiscoverable: input.isDiscoverable ?? current.isDiscoverable,
      allowFriendRequests:
        input.allowFriendRequests ?? current.allowFriendRequests,
      showOnlinePresence:
        input.showOnlinePresence ?? current.showOnlinePresence,
    });

    const updated: CommunityProfile = {
      ...current,
      ...validated,
      bio: validated.bio ?? null,
      studyGoalsSummary: validated.studyGoalsSummary ?? null,
      studyAvailability: validated.studyAvailability ?? null,
      updatedAt: new Date().toISOString(),
    };

    memoryDb.profiles[userId] = updated;
    saveDb();
    return { ...updated };
  },

  /**
   * Returns a privacy-safe CommunityProfile view for another student, or null if restricted.
   * Never exposes email, phone number, private timetable, or personal analytics.
   */
  getVisibleProfileForViewer(
    viewerId: string,
    targetUserId: string,
  ): CommunityProfile | null {
    if (viewerId === targetUserId) {
      return this.getOrCreateProfile(viewerId);
    }

    if (isBlockedBetween(viewerId, targetUserId)) {
      return null;
    }

    const profile = memoryDb.profiles[targetUserId];
    if (!profile) return null;

    if (profile.visibility === 'opt_out') {
      return null;
    }

    if (profile.visibility === 'friends_only') {
      if (!areUsersFriends(viewerId, targetUserId)) {
        return null;
      }
      return { ...profile };
    }

    // 'members_only': visible if discoverable, friends, or share an active circle
    if (
      profile.isDiscoverable ||
      areUsersFriends(viewerId, targetUserId) ||
      doUsersShareActiveCircle(viewerId, targetUserId)
    ) {
      return { ...profile };
    }

    return null;
  },

  discoverProfiles(
    viewerId: string,
    filters?: {
      query?: string;
      exam?: string;
      subject?: string;
      language?: string;
    },
  ): CommunityProfile[] {
    const q = filters?.query?.trim().toLowerCase() ?? '';
    const exam = filters?.exam?.trim().toLowerCase() ?? '';
    const subject = filters?.subject?.trim().toLowerCase() ?? '';
    const language = filters?.language?.trim().toLowerCase() ?? '';

    return Object.values(memoryDb.profiles)
      .filter((profile) => {
        if (profile.userId === viewerId) return false;
        if (!profile.isDiscoverable || profile.visibility === 'opt_out') {
          return false;
        }
        if (isBlockedBetween(viewerId, profile.userId)) {
          return false;
        }
        if (profile.visibility === 'friends_only') {
          if (!areUsersFriends(viewerId, profile.userId)) return false;
        }
        if (q) {
          const hay = [
            profile.displayName,
            profile.bio ?? '',
            profile.studyGoalsSummary ?? '',
            ...profile.examInterests,
            ...profile.subjectInterests,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (
          exam &&
          !profile.examInterests.some((e) => e.toLowerCase().includes(exam))
        ) {
          return false;
        }
        if (
          subject &&
          !profile.subjectInterests.some((s) =>
            s.toLowerCase().includes(subject),
          )
        ) {
          return false;
        }
        if (language && profile.preferredLanguage.toLowerCase() !== language) {
          return false;
        }
        return true;
      })
      .map((p) => ({ ...p }));
  },

  // ---------------------------------------------------------------------------
  // 2. Friend Requests, Friendships & User Blocks
  // ---------------------------------------------------------------------------
  getConnectionState(viewerId: string, targetUserId: string): FriendConnectionState {
    if (viewerId === targetUserId) return 'none';
    if (isBlockedBetween(viewerId, targetUserId)) return 'blocked';
    if (areUsersFriends(viewerId, targetUserId)) return 'accepted';

    const pendingOutgoing = memoryDb.friendRequests.find(
      (r) =>
        r.senderId === viewerId &&
        r.recipientId === targetUserId &&
        r.status === 'pending',
    );
    if (pendingOutgoing) return 'pending_outgoing';

    const pendingIncoming = memoryDb.friendRequests.find(
      (r) =>
        r.senderId === targetUserId &&
        r.recipientId === viewerId &&
        r.status === 'pending',
    );
    if (pendingIncoming) return 'pending_incoming';

    return 'none';
  },

  sendFriendRequest(params: {
    senderId: string;
    recipientId: string;
    message?: string | null;
  }): FriendRequestRecord {
    const { senderId, recipientId } = params;
    if (senderId === recipientId) {
      throw new Error('You cannot send a friend request to yourself.');
    }

    if (isBlockedBetween(senderId, recipientId)) {
      throw new Error('Cannot send a friend request to this user.');
    }

    if (areUsersFriends(senderId, recipientId)) {
      throw new Error('You are already study friends with this user.');
    }

    const recipientProfile = this.getOrCreateProfile(recipientId);
    if (recipientProfile.allowFriendRequests === 'nobody') {
      throw new Error('This student is not accepting friend requests.');
    }
    if (
      recipientProfile.allowFriendRequests === 'circle_members' &&
      !doUsersShareActiveCircle(senderId, recipientId)
    ) {
      throw new Error(
        'This student only accepts friend requests from fellow Study Circle members.',
      );
    }

    const existingPending = memoryDb.friendRequests.find(
      (r) =>
        r.status === 'pending' &&
        ((r.senderId === senderId && r.recipientId === recipientId) ||
          (r.senderId === recipientId && r.recipientId === senderId)),
    );
    if (existingPending) {
      throw new Error(
        'A pending friend request already exists between you and this student.',
      );
    }

    const senderProfile = this.getOrCreateProfile(senderId);
    const now = new Date().toISOString();
    const record: FriendRequestRecord = {
      id: makeId('freq'),
      senderId,
      senderDisplayName: senderProfile.displayName,
      recipientId,
      recipientDisplayName: recipientProfile.displayName,
      status: 'pending',
      message: params.message ? sanitizeCommunityText(params.message) : null,
      respondedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    memoryDb.friendRequests.unshift(record);
    saveDb();
    return { ...record };
  },

  respondToFriendRequest(params: {
    requestId: string;
    actorUserId: string;
    decision: 'accept' | 'decline';
  }): FriendRequestRecord {
    const req = memoryDb.friendRequests.find((r) => r.id === params.requestId);
    if (!req) {
      throw new Error('Friend request not found.');
    }
    if (req.recipientId !== params.actorUserId) {
      throw new Error('Only the recipient can respond to this friend request.');
    }
    if (req.status !== 'pending') {
      throw new Error(`Friend request is already ${req.status}.`);
    }
    if (isBlockedBetween(req.senderId, req.recipientId)) {
      throw new Error('Cannot accept a friend request while blocked.');
    }

    const now = new Date().toISOString();
    req.status = params.decision === 'accept' ? 'accepted' : 'declined';
    req.respondedAt = now;
    req.updatedAt = now;

    if (params.decision === 'accept' && !areUsersFriends(req.senderId, req.recipientId)) {
      const [userAId, userBId] =
        req.senderId < req.recipientId
          ? [req.senderId, req.recipientId]
          : [req.recipientId, req.senderId];

      const senderProfile = this.getOrCreateProfile(req.senderId, req.senderDisplayName);
      memoryDb.friendships.push({
        id: makeId('friend'),
        userAId,
        userBId,
        friendUserId: req.senderId,
        friendDisplayName: senderProfile.displayName,
        friendExamInterests: senderProfile.examInterests,
        friendSubjectInterests: senderProfile.subjectInterests,
        createdAt: now,
      });
    }

    saveDb();
    return { ...req };
  },

  cancelFriendRequest(params: {
    requestId: string;
    actorUserId: string;
  }): FriendRequestRecord {
    const req = memoryDb.friendRequests.find((r) => r.id === params.requestId);
    if (!req) {
      throw new Error('Friend request not found.');
    }
    if (req.senderId !== params.actorUserId) {
      throw new Error('Only the sender can cancel an outgoing friend request.');
    }
    if (req.status !== 'pending') {
      throw new Error('Only pending friend requests can be cancelled.');
    }

    const now = new Date().toISOString();
    req.status = 'cancelled';
    req.respondedAt = now;
    req.updatedAt = now;
    saveDb();
    return { ...req };
  },

  listFriendRequests(userId: string): {
    incoming: FriendRequestRecord[];
    outgoing: FriendRequestRecord[];
  } {
    const incoming = memoryDb.friendRequests
      .filter((r) => r.recipientId === userId && r.status === 'pending')
      .map((r) => ({ ...r }));
    const outgoing = memoryDb.friendRequests
      .filter((r) => r.senderId === userId && r.status === 'pending')
      .map((r) => ({ ...r }));
    return { incoming, outgoing };
  },

  listFriends(userId: string): FriendshipRecord[] {
    return memoryDb.friendships
      .filter((f) => f.userAId === userId || f.userBId === userId)
      .map((f) => {
        const friendUserId = f.userAId === userId ? f.userBId : f.userAId;
        const friendProfile = this.getOrCreateProfile(friendUserId);
        return {
          ...f,
          friendUserId,
          friendDisplayName: friendProfile.displayName,
          friendExamInterests: friendProfile.examInterests,
          friendSubjectInterests: friendProfile.subjectInterests,
        };
      });
  },

  removeFriend(userId: string, friendUserId: string): void {
    memoryDb.friendships = memoryDb.friendships.filter(
      (f) =>
        !(
          (f.userAId === userId && f.userBId === friendUserId) ||
          (f.userAId === friendUserId && f.userBId === userId)
        ),
    );
    saveDb();
  },

  blockUser(params: {
    blockerId: string;
    blockedId: string;
    reason?: string | null;
  }): UserBlockRecord {
    const { blockerId, blockedId } = params;
    if (blockerId === blockedId) {
      throw new Error('You cannot block yourself.');
    }

    // Remove any existing friendship
    this.removeFriend(blockerId, blockedId);

    // Cancel any pending friend requests in either direction
    const now = new Date().toISOString();
    for (const req of memoryDb.friendRequests) {
      if (
        req.status === 'pending' &&
        ((req.senderId === blockerId && req.recipientId === blockedId) ||
          (req.senderId === blockedId && req.recipientId === blockerId))
      ) {
        req.status = 'cancelled';
        req.respondedAt = now;
        req.updatedAt = now;
      }
    }

    // Cancel any pending circle invitations between the two users
    for (const inv of memoryDb.circleInvitations) {
      if (
        inv.status === 'pending' &&
        ((inv.inviterId === blockerId && inv.inviteeId === blockedId) ||
          (inv.inviterId === blockedId && inv.inviteeId === blockerId))
      ) {
        inv.status = 'cancelled';
        inv.respondedAt = now;
      }
    }

    const existing = memoryDb.blocks.find(
      (b) => b.blockerId === blockerId && b.blockedId === blockedId,
    );
    if (existing) return { ...existing };

    const blockedProfile = memoryDb.profiles[blockedId];
    const record: UserBlockRecord = {
      blockerId,
      blockedId,
      blockedDisplayName: blockedProfile?.displayName ?? 'Blocked User',
      reason: params.reason ? sanitizeCommunityText(params.reason) : null,
      createdAt: now,
    };

    memoryDb.blocks.push(record);
    saveDb();
    return { ...record };
  },

  unblockUser(blockerId: string, blockedId: string): void {
    memoryDb.blocks = memoryDb.blocks.filter(
      (b) => !(b.blockerId === blockerId && b.blockedId === blockedId),
    );
    saveDb();
  },

  listBlockedUsers(blockerId: string): UserBlockRecord[] {
    return memoryDb.blocks
      .filter((b) => b.blockerId === blockerId)
      .map((b) => ({ ...b }));
  },

  // ---------------------------------------------------------------------------
  // 3. Study Circles, Membership & Role Enforcement
  // ---------------------------------------------------------------------------
  createCircle(
    ownerId: string,
    input: CreateStudyCircleInput,
  ): StudyCircleRecord {
    const validated = createStudyCircleSchema.parse(input);
    const ownerProfile = this.getOrCreateProfile(ownerId);
    const now = new Date().toISOString();
    const circleId = makeId('circle');

    const circle: StudyCircleRecord = {
      id: circleId,
      ownerId,
      name: validated.name,
      description: validated.description,
      avatarKey: validated.avatarKey,
      targetExam: validated.targetExam ?? null,
      subjectTags: validated.subjectTags,
      preferredLanguage: validated.preferredLanguage,
      studyObjective: validated.studyObjective ?? null,
      visibility: validated.visibility,
      joinPolicy: validated.joinPolicy,
      maxMembers: validated.maxMembers,
      groupRules: validated.groupRules ?? null,
      weeklyStudyTargetMinutes: validated.weeklyStudyTargetMinutes ?? null,
      meetingSchedule: validated.meetingSchedule ?? null,
      allowMemberInvites: validated.allowMemberInvites,
      isArchived: false,
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    };

    memoryDb.circles[circleId] = circle;
    memoryDb.circleMembers.push({
      circleId,
      userId: ownerId,
      displayName: ownerProfile.displayName,
      role: 'owner',
      status: 'active',
      shareGoalContributions: true,
      joinedAt: now,
      updatedAt: now,
    });

    saveDb();
    return { ...circle };
  },

  updateCircle(
    actorUserId: string,
    circleId: string,
    updates: Partial<CreateStudyCircleInput>,
  ): StudyCircleRecord {
    const circle = memoryDb.circles[circleId];
    if (!circle) throw new Error('Study Circle not found.');

    const member = getActiveCircleMember(circleId, actorUserId);
    const perms = getCirclePermissionsForRole(member?.role ?? null);
    if (!perms.canEditCircleDetails) {
      throw new Error(
        'Permission denied: Only circle owners and admins can edit circle details.',
      );
    }

    const merged = createStudyCircleSchema.parse({
      name: updates.name ?? circle.name,
      description: updates.description ?? circle.description,
      avatarKey: updates.avatarKey ?? circle.avatarKey,
      targetExam:
        updates.targetExam !== undefined
          ? updates.targetExam
          : circle.targetExam,
      subjectTags: updates.subjectTags ?? circle.subjectTags,
      preferredLanguage: updates.preferredLanguage ?? circle.preferredLanguage,
      studyObjective:
        updates.studyObjective !== undefined
          ? updates.studyObjective
          : circle.studyObjective,
      visibility: updates.visibility ?? circle.visibility,
      joinPolicy: updates.joinPolicy ?? circle.joinPolicy,
      maxMembers: updates.maxMembers ?? circle.maxMembers,
      groupRules:
        updates.groupRules !== undefined
          ? updates.groupRules
          : circle.groupRules,
      weeklyStudyTargetMinutes:
        updates.weeklyStudyTargetMinutes !== undefined
          ? updates.weeklyStudyTargetMinutes
          : circle.weeklyStudyTargetMinutes,
      meetingSchedule:
        updates.meetingSchedule !== undefined
          ? updates.meetingSchedule
          : circle.meetingSchedule,
      allowMemberInvites:
        updates.allowMemberInvites ?? circle.allowMemberInvites,
    });

    const updated: StudyCircleRecord = {
      ...circle,
      ...merged,
      targetExam: merged.targetExam ?? null,
      studyObjective: merged.studyObjective ?? null,
      groupRules: merged.groupRules ?? null,
      weeklyStudyTargetMinutes: merged.weeklyStudyTargetMinutes ?? null,
      meetingSchedule: merged.meetingSchedule ?? null,
      updatedAt: new Date().toISOString(),
    };

    memoryDb.circles[circleId] = updated;
    saveDb();
    return { ...updated };
  },

  listUserCircles(userId: string): StudyCircleRecord[] {
    const circleIds = new Set(
      memoryDb.circleMembers
        .filter((m) => m.userId === userId && m.status === 'active')
        .map((m) => m.circleId),
    );
    return Object.values(memoryDb.circles)
      .filter((c) => circleIds.has(c.id) && !c.isArchived)
      .map((c) => ({ ...c }));
  },

  listDiscoverableCircles(
    viewerId: string,
    filters?: {
      query?: string;
      exam?: string;
      subject?: string;
      language?: string;
    },
  ): StudyCircleRecord[] {
    const q = filters?.query?.trim().toLowerCase() ?? '';
    const exam = filters?.exam?.trim().toLowerCase() ?? '';
    const subject = filters?.subject?.trim().toLowerCase() ?? '';
    const language = filters?.language?.trim().toLowerCase() ?? '';

    return Object.values(memoryDb.circles)
      .filter((c) => {
        if (c.isArchived) return false;
        const isMember = Boolean(getActiveCircleMember(c.id, viewerId));
        if (c.visibility !== 'public' && !isMember) return false;

        if (q) {
          const hay = [
            c.name,
            c.description,
            c.targetExam ?? '',
            c.studyObjective ?? '',
            ...c.subjectTags,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (exam && !(c.targetExam ?? '').toLowerCase().includes(exam)) {
          return false;
        }
        if (
          subject &&
          !c.subjectTags.some((t) => t.toLowerCase().includes(subject))
        ) {
          return false;
        }
        if (language && c.preferredLanguage.toLowerCase() !== language) {
          return false;
        }
        return true;
      })
      .map((c) => ({ ...c }));
  },

  getCircleById(viewerId: string, circleId: string): StudyCircleRecord | null {
    const circle = memoryDb.circles[circleId];
    if (!circle) return null;

    if (circle.visibility === 'private') {
      const isMember = Boolean(getActiveCircleMember(circleId, viewerId));
      const hasPendingInvite = memoryDb.circleInvitations.some(
        (i) =>
          i.circleId === circleId &&
          i.inviteeId === viewerId &&
          i.status === 'pending',
      );
      if (!isMember && !hasPendingInvite) {
        return null;
      }
    }

    return { ...circle };
  },

  getCircleMembers(
    viewerId: string,
    circleId: string,
  ): StudyCircleMemberRecord[] {
    const circle = this.getCircleById(viewerId, circleId);
    if (!circle) {
      throw new Error('Permission denied or Study Circle not found.');
    }
    const existingMember = memoryDb.circleMembers.find(
      (m) => m.circleId === circleId && m.userId === viewerId,
    );
    if (
      existingMember &&
      (existingMember.status === 'removed' ||
        existingMember.status === 'restricted')
    ) {
      throw new Error('Permission denied: Your membership in this Study Circle has been revoked.');
    }
    return memoryDb.circleMembers
      .filter((m) => m.circleId === circleId && m.status === 'active')
      .map((m) => ({ ...m }));
  },

  joinOpenCircle(userId: string, circleId: string): StudyCircleMemberRecord {
    const circle = memoryDb.circles[circleId];
    if (!circle || circle.isArchived) {
      throw new Error('Study Circle not found or archived.');
    }

    const existingAny = memoryDb.circleMembers.find(
      (m) => m.circleId === circleId && m.userId === userId,
    );
    if (
      existingAny &&
      (existingAny.status === 'removed' || existingAny.status === 'restricted')
    ) {
      throw new Error(
        'Permission denied: You were removed from this Study Circle and cannot rejoin without moderator approval.',
      );
    }

    const existing = getActiveCircleMember(circleId, userId);
    if (existing) return { ...existing };

    if (circle.visibility === 'private' || circle.joinPolicy !== 'open') {
      throw new Error(
        'This Study Circle requires an invitation or approval to join.',
      );
    }

    if (circle.memberCount >= circle.maxMembers) {
      throw new Error('This Study Circle has reached its maximum member limit.');
    }

    const profile = this.getOrCreateProfile(userId);
    const now = new Date().toISOString();
    const record: StudyCircleMemberRecord = {
      circleId,
      userId,
      displayName: profile.displayName,
      role: 'member',
      status: 'active',
      shareGoalContributions: true,
      joinedAt: now,
      updatedAt: now,
    };

    memoryDb.circleMembers = memoryDb.circleMembers.filter(
      (m) => !(m.circleId === circleId && m.userId === userId),
    );
    memoryDb.circleMembers.push(record);
    recomputeCircleMemberCount(circleId);
    saveDb();
    return { ...record };
  },

  requestToJoinCircle(params: {
    userId: string;
    circleId: string;
    note?: string | null;
  }): StudyCircleJoinRequestRecord {
    const circle = memoryDb.circles[params.circleId];
    if (!circle || circle.isArchived) {
      throw new Error('Study Circle not found.');
    }
    if (getActiveCircleMember(params.circleId, params.userId)) {
      throw new Error('You are already an active member of this Study Circle.');
    }
    if (circle.joinPolicy === 'invite_only') {
      throw new Error('This Study Circle is invite-only.');
    }

    const existingPending = memoryDb.circleJoinRequests.find(
      (r) =>
        r.circleId === params.circleId &&
        r.requesterId === params.userId &&
        r.status === 'pending',
    );
    if (existingPending) {
      throw new Error('You already have a pending join request for this circle.');
    }

    const profile = this.getOrCreateProfile(params.userId);
    const record: StudyCircleJoinRequestRecord = {
      id: makeId('cjoin'),
      circleId: params.circleId,
      requesterId: params.userId,
      requesterDisplayName: profile.displayName,
      note: params.note ? sanitizeCommunityText(params.note) : null,
      status: 'pending',
      reviewedBy: null,
      reviewedAt: null,
      createdAt: new Date().toISOString(),
    };

    memoryDb.circleJoinRequests.unshift(record);
    saveDb();
    return { ...record };
  },

  listCircleJoinRequests(
    actorUserId: string,
    circleId: string,
  ): StudyCircleJoinRequestRecord[] {
    const actor = getActiveCircleMember(circleId, actorUserId);
    const perms = getCirclePermissionsForRole(actor?.role ?? null);
    if (!perms.canApproveJoinRequests) {
      throw new Error(
        'Permission denied: Only circle owners, admins, and moderators can view join requests.',
      );
    }

    return memoryDb.circleJoinRequests
      .filter((r) => r.circleId === circleId && r.status === 'pending')
      .map((r) => ({ ...r }));
  },

  respondToCircleJoinRequest(params: {
    actorUserId: string;
    requestId: string;
    decision: 'approve' | 'reject';
  }): StudyCircleJoinRequestRecord {
    const req = memoryDb.circleJoinRequests.find(
      (r) => r.id === params.requestId,
    );
    if (!req) throw new Error('Join request not found.');
    if (req.status !== 'pending') {
      throw new Error(`Join request is already ${req.status}.`);
    }

    const actor = getActiveCircleMember(req.circleId, params.actorUserId);
    const perms = getCirclePermissionsForRole(actor?.role ?? null);
    if (!perms.canApproveJoinRequests) {
      throw new Error(
        'Permission denied: You do not have permission to review join requests.',
      );
    }

    const circle = memoryDb.circles[req.circleId];
    if (!circle) throw new Error('Study Circle not found.');

    const now = new Date().toISOString();
    req.status = params.decision === 'approve' ? 'approved' : 'rejected';
    req.reviewedBy = params.actorUserId;
    req.reviewedAt = now;

    if (params.decision === 'approve') {
      if (circle.memberCount >= circle.maxMembers) {
        throw new Error('Study Circle has reached its maximum member limit.');
      }
      const requesterProfile = this.getOrCreateProfile(
        req.requesterId,
        req.requesterDisplayName,
      );
      memoryDb.circleMembers = memoryDb.circleMembers.filter(
        (m) => !(m.circleId === req.circleId && m.userId === req.requesterId),
      );
      memoryDb.circleMembers.push({
        circleId: req.circleId,
        userId: req.requesterId,
        displayName: requesterProfile.displayName,
        role: 'member',
        status: 'active',
        shareGoalContributions: true,
        joinedAt: now,
        updatedAt: now,
      });
      recomputeCircleMemberCount(req.circleId);
    }

    saveDb();
    return { ...req };
  },

  inviteToCircle(params: {
    inviterId: string;
    circleId: string;
    inviteeId: string;
  }): StudyCircleInvitationRecord {
    const circle = memoryDb.circles[params.circleId];
    if (!circle || circle.isArchived) {
      throw new Error('Study Circle not found.');
    }

    if (isBlockedBetween(params.inviterId, params.inviteeId)) {
      throw new Error('Cannot invite this student.');
    }

    const inviterMember = getActiveCircleMember(
      params.circleId,
      params.inviterId,
    );
    if (!inviterMember) {
      throw new Error('Only active circle members can send invitations.');
    }

    const perms = getCirclePermissionsForRole(inviterMember.role);
    if (!perms.canInviteMembers && !circle.allowMemberInvites) {
      throw new Error(
        'Permission denied: Only circle owners and admins can invite new members to this circle.',
      );
    }

    if (getActiveCircleMember(params.circleId, params.inviteeId)) {
      throw new Error('This student is already an active member of the circle.');
    }

    const existingInvite = memoryDb.circleInvitations.find(
      (i) =>
        i.circleId === params.circleId &&
        i.inviteeId === params.inviteeId &&
        i.status === 'pending',
    );
    if (existingInvite) {
      throw new Error('A pending invitation already exists for this student.');
    }

    const inviterProfile = this.getOrCreateProfile(params.inviterId);
    const record: StudyCircleInvitationRecord = {
      id: makeId('cinv'),
      circleId: params.circleId,
      circleName: circle.name,
      inviterId: params.inviterId,
      inviterDisplayName: inviterProfile.displayName,
      inviteeId: params.inviteeId,
      status: 'pending',
      createdAt: new Date().toISOString(),
      respondedAt: null,
    };

    memoryDb.circleInvitations.unshift(record);
    saveDb();
    return { ...record };
  },

  listUserCircleInvitations(userId: string): StudyCircleInvitationRecord[] {
    return memoryDb.circleInvitations
      .filter((i) => i.inviteeId === userId && i.status === 'pending')
      .map((i) => ({ ...i }));
  },

  respondToCircleInvitation(params: {
    invitationId: string;
    actorUserId: string;
    decision: 'accept' | 'decline';
  }): StudyCircleInvitationRecord {
    const inv = memoryDb.circleInvitations.find(
      (i) => i.id === params.invitationId,
    );
    if (!inv) throw new Error('Circle invitation not found.');
    if (inv.inviteeId !== params.actorUserId) {
      throw new Error('Only the invited student can respond to this invitation.');
    }
    if (inv.status !== 'pending') {
      throw new Error(`Invitation is already ${inv.status}.`);
    }

    const circle = memoryDb.circles[inv.circleId];
    if (!circle || circle.isArchived) {
      throw new Error('Study Circle is no longer active.');
    }

    const now = new Date().toISOString();
    inv.status = params.decision === 'accept' ? 'accepted' : 'declined';
    inv.respondedAt = now;

    if (params.decision === 'accept') {
      if (circle.memberCount >= circle.maxMembers) {
        throw new Error('Study Circle has reached its maximum member limit.');
      }
      const profile = this.getOrCreateProfile(params.actorUserId);
      memoryDb.circleMembers = memoryDb.circleMembers.filter(
        (m) =>
          !(m.circleId === inv.circleId && m.userId === params.actorUserId),
      );
      memoryDb.circleMembers.push({
        circleId: inv.circleId,
        userId: params.actorUserId,
        displayName: profile.displayName,
        role: 'member',
        status: 'active',
        shareGoalContributions: true,
        joinedAt: now,
        updatedAt: now,
      });
      recomputeCircleMemberCount(inv.circleId);
    }

    saveDb();
    return { ...inv };
  },

  leaveCircle(userId: string, circleId: string): void {
    const member = getActiveCircleMember(circleId, userId);
    if (!member) {
      throw new Error('You are not an active member of this Study Circle.');
    }

    const activeMembers = memoryDb.circleMembers.filter(
      (m) => m.circleId === circleId && m.status === 'active',
    );
    assertOwnerCanLeaveCircle({
      actorRole: member.role,
      activeMemberCount: activeMembers.length,
    });

    member.status = 'removed';
    member.updatedAt = new Date().toISOString();
    recomputeCircleMemberCount(circleId);

    if (activeMembers.length === 1 && memoryDb.circles[circleId]) {
      memoryDb.circles[circleId].isArchived = true;
    }
    saveDb();
  },

  transferCircleOwnership(params: {
    ownerUserId: string;
    circleId: string;
    newOwnerUserId: string;
  }): void {
    const circle = memoryDb.circles[params.circleId];
    if (!circle) throw new Error('Study Circle not found.');

    const currentOwner = getActiveCircleMember(
      params.circleId,
      params.ownerUserId,
    );
    if (!currentOwner || currentOwner.role !== 'owner') {
      throw new Error('Only the current circle owner can transfer ownership.');
    }

    const targetMember = getActiveCircleMember(
      params.circleId,
      params.newOwnerUserId,
    );
    if (!targetMember) {
      throw new Error('New owner must be an active member of the Study Circle.');
    }

    const now = new Date().toISOString();
    currentOwner.role = 'admin';
    currentOwner.updatedAt = now;
    targetMember.role = 'owner';
    targetMember.updatedAt = now;
    circle.ownerId = params.newOwnerUserId;
    circle.updatedAt = now;
    saveDb();
  },

  updateCircleMemberRole(params: {
    actorUserId: string;
    circleId: string;
    targetUserId: string;
    nextRole: StudyCircleRole;
  }): StudyCircleMemberRecord {
    const actor = getActiveCircleMember(params.circleId, params.actorUserId);
    const target = getActiveCircleMember(params.circleId, params.targetUserId);
    if (!actor || !target) {
      throw new Error('Member record not found.');
    }

    if (
      !canActorManageTargetRole(actor.role, target.role) ||
      !canActorAssignCircleRole(actor.role, params.nextRole)
    ) {
      throw new Error(
        'Permission denied: Insufficient privileges to assign this circle role.',
      );
    }

    target.role = params.nextRole;
    target.updatedAt = new Date().toISOString();
    saveDb();
    return { ...target };
  },

  removeCircleMember(params: {
    actorUserId: string;
    circleId: string;
    targetUserId: string;
    reason?: string;
  }): void {
    const actor = getActiveCircleMember(params.circleId, params.actorUserId);
    const target = getActiveCircleMember(params.circleId, params.targetUserId);
    if (!actor || !target) {
      throw new Error('Member record not found.');
    }

    if (!canActorManageTargetRole(actor.role, target.role)) {
      throw new Error(
        'Permission denied: You cannot remove a member with equal or higher role.',
      );
    }

    const now = new Date().toISOString();
    target.status = 'removed';
    target.updatedAt = now;
    recomputeCircleMemberCount(params.circleId);

    // Immediately revoke active participation in any circle-linked Study Rooms
    for (const rm of memoryDb.roomMembers) {
      const room = memoryDb.rooms[rm.roomId];
      if (
        room &&
        room.circleId === params.circleId &&
        rm.userId === params.targetUserId &&
        rm.status === 'joined'
      ) {
        rm.status = 'removed';
        rm.leftAt = now;
        rm.updatedAt = now;
      }
    }

    memoryDb.moderationActions.unshift({
      id: makeId('mod'),
      actorId: params.actorUserId,
      targetType: 'participant',
      targetId: `${params.circleId}:${params.targetUserId}`,
      actionType: 'remove_member',
      reason: params.reason ? sanitizeCommunityText(params.reason) : null,
      createdAt: now,
    });
    saveDb();
  },

  // ---------------------------------------------------------------------------
  // 4. Study Circle Accountability Goals (Aggregate Progress)
  // ---------------------------------------------------------------------------
  createCircleGoal(params: {
    actorUserId: string;
    circleId: string;
    input: CreateCircleGoalInput;
  }): StudyCircleGoalRecord {
    const member = getActiveCircleMember(params.circleId, params.actorUserId);
    const perms = getCirclePermissionsForRole(member?.role ?? null);
    if (!perms.canManageGroupGoals) {
      throw new Error(
        'Permission denied: Only circle owners and admins can create group goals.',
      );
    }

    const validated = createCircleGoalSchema.parse(params.input);
    const now = new Date().toISOString();
    const goal: StudyCircleGoalRecord = {
      id: makeId('cgoal'),
      circleId: params.circleId,
      createdBy: params.actorUserId,
      title: validated.title,
      description: validated.description ?? null,
      unit: validated.unit,
      targetValue: validated.targetValue,
      currentValue: 0,
      deadlineDate: validated.deadlineDate ?? null,
      status: 'active',
      memberContributions: {},
      createdAt: now,
      updatedAt: now,
    };

    memoryDb.circleGoals.unshift(goal);
    saveDb();
    return { ...goal };
  },

  contributeToCircleGoal(params: {
    userId: string;
    goalId: string;
    amount: number;
  }): StudyCircleGoalRecord {
    if (params.amount <= 0) {
      throw new Error('Contribution amount must be positive.');
    }
    const goal = memoryDb.circleGoals.find((g) => g.id === params.goalId);
    if (!goal) throw new Error('Circle goal not found.');

    const member = getActiveCircleMember(goal.circleId, params.userId);
    if (!member) {
      throw new Error('Only active circle members can contribute to circle goals.');
    }

    goal.currentValue += params.amount;
    if (member.shareGoalContributions) {
      goal.memberContributions[params.userId] =
        (goal.memberContributions[params.userId] ?? 0) + params.amount;
    }
    if (goal.currentValue >= goal.targetValue) {
      goal.status = 'completed';
    }
    goal.updatedAt = new Date().toISOString();
    saveDb();
    return { ...goal, memberContributions: { ...goal.memberContributions } };
  },

  listCircleGoals(viewerId: string, circleId: string): StudyCircleGoalRecord[] {
    const circle = this.getCircleById(viewerId, circleId);
    if (!circle) {
      throw new Error('Permission denied or Study Circle not found.');
    }
    const existingMember = memoryDb.circleMembers.find(
      (m) => m.circleId === circleId && m.userId === viewerId,
    );
    if (
      existingMember &&
      (existingMember.status === 'removed' ||
        existingMember.status === 'restricted')
    ) {
      throw new Error('Permission denied: Your membership in this Study Circle has been revoked.');
    }
    return memoryDb.circleGoals
      .filter((g) => g.circleId === circleId)
      .map((g) => ({
        ...g,
        memberContributions: { ...g.memberContributions },
      }));
  },

  // ---------------------------------------------------------------------------
  // 5. Study Circle & Room Discussion Messages (Moderated & Sanitized)
  // ---------------------------------------------------------------------------
  sendCircleMessage(params: {
    senderId: string;
    circleId: string;
    content: string;
  }): CommunityChatMessage {
    const member = getActiveCircleMember(params.circleId, params.senderId);
    if (!member) {
      throw new Error(
        'Permission denied: Only active Study Circle members can post messages.',
      );
    }

    const validated = communityMessageSchema.parse({ content: params.content });
    const now = new Date().toISOString();
    const msg: CommunityChatMessage = {
      id: makeId('cmsg'),
      containerId: params.circleId,
      containerType: 'circle',
      senderId: params.senderId,
      senderDisplayName: member.displayName,
      content: validated.content,
      isEdited: false,
      editedAt: null,
      isDeleted: false,
      deletedBy: null,
      deletionReason: null,
      createdAt: now,
    };

    memoryDb.circleMessages.push(msg);
    saveDb();
    return { ...msg };
  },

  listCircleMessages(
    viewerId: string,
    circleId: string,
  ): CommunityChatMessage[] {
    const member = getActiveCircleMember(circleId, viewerId);
    if (!member) {
      throw new Error(
        'Permission denied: Only active Study Circle members can read circle messages.',
      );
    }

    return memoryDb.circleMessages
      .filter(
        (m) =>
          m.containerId === circleId &&
          !isBlockedBetween(viewerId, m.senderId),
      )
      .map((m) => ({ ...m }));
  },

  editCircleMessage(params: {
    actorUserId: string;
    messageId: string;
    content: string;
  }): CommunityChatMessage {
    const msg = memoryDb.circleMessages.find((m) => m.id === params.messageId);
    if (!msg) throw new Error('Message not found.');
    if (msg.senderId !== params.actorUserId) {
      throw new Error('Only the message author can edit their own message.');
    }
    if (msg.isDeleted) {
      throw new Error('Cannot edit a deleted message.');
    }

    const validated = communityMessageSchema.parse({ content: params.content });
    msg.content = validated.content;
    msg.isEdited = true;
    msg.editedAt = new Date().toISOString();
    saveDb();
    return { ...msg };
  },

  deleteCircleMessage(params: {
    actorUserId: string;
    messageId: string;
    reason?: string;
  }): CommunityChatMessage {
    const msg = memoryDb.circleMessages.find((m) => m.id === params.messageId);
    if (!msg) throw new Error('Message not found.');

    const member = getActiveCircleMember(msg.containerId, params.actorUserId);
    const perms = getCirclePermissionsForRole(member?.role ?? null);
    const isAuthor = msg.senderId === params.actorUserId;
    const isModeratorOrHigher =
      member?.role === 'owner' ||
      member?.role === 'admin' ||
      member?.role === 'moderator' ||
      perms.canRemoveMembers;

    if (!isAuthor && !isModeratorOrHigher) {
      throw new Error(
        'Permission denied: Only the message author or a circle moderator can delete this message.',
      );
    }

    const now = new Date().toISOString();
    msg.isDeleted = true;
    msg.content = '[Message removed]';
    msg.deletedBy = params.actorUserId;
    msg.deletionReason = params.reason
      ? sanitizeCommunityText(params.reason)
      : null;

    if (!isAuthor) {
      memoryDb.moderationActions.unshift({
        id: makeId('mod'),
        actorId: params.actorUserId,
        targetType: 'message',
        targetId: msg.id,
        actionType: 'hide_message',
        reason: msg.deletionReason,
        createdAt: now,
      });
    }

    saveDb();
    return { ...msg };
  },

  // ---------------------------------------------------------------------------
  // 6. Collaborative Focus Rooms & Authoritative Shared Timer
  //    (Strictly separated from personal Focus Timer & Dashboard analytics)
  // ---------------------------------------------------------------------------
  createRoom(
    hostId: string,
    input: CreateStudyRoomInput,
    options?: { isAdmin?: boolean },
  ): {
    room: StudyRoomRecord;
    session: SharedRoomSessionRecord;
  } {
    const validated = createStudyRoomSchema.parse(input);
    const isAdmin = Boolean(options?.isAdmin);
    const now = new Date().toISOString();

    const activeRooms = Object.values(memoryDb.rooms).filter(
      (r) => r.hostId === hostId && r.status !== 'ended' && r.status !== 'archived',
    );

    // Limit & privacy enforcement via Free vs Pro membership policy
    if (!isAdmin) {
      const reqVisibility =
        validated.visibility ??
        (validated.roomType === 'private' ? 'private' : 'public');
      const effectiveTier = useMembershipStore.getState().getEffectiveTier();
      const gate = evaluateStudyRoomCreationAccess({
        existingOwnedRooms: activeRooms,
        requestedPrivacy: reqVisibility,
        tier: effectiveTier,
      });

      if (!gate.allowed) {
        useMembershipStore.getState().openProFeatureDialog(gate.featureKey);
        throw new Error(
          gate.message ??
            'Study room creation limit reached for your current membership tier.',
        );
      }
    }

    if (validated.circleId) {
      const circleMember = getActiveCircleMember(validated.circleId, hostId);
      if (!circleMember) {
        throw new Error(
          'Only active Study Circle members can create a circle-linked Focus Room.',
        );
      }
    }

    const hostProfile = this.getOrCreateProfile(hostId);
    // Generate unique, unpredictable Room ID (e.g. room_7k9x2m4p)
    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const roomId = `room_${randomSuffix}`;

    const finalVisibility =
      validated.visibility ??
      (validated.roomType === 'private' ? 'private' : 'public');

    const room: StudyRoomRecord = {
      id: roomId,
      hostId,
      hostDisplayName: hostProfile.displayName,
      hostLevel: 5,
      circleId: validated.circleId ?? null,
      name: validated.name,
      description: validated.description,
      subjectOrExam: validated.subjectOrExam ?? null,
      roomType: finalVisibility === 'private' ? 'private' : 'public',
      visibility: finalVisibility,
      accessPolicy: validated.accessPolicy,
      maxParticipants: validated.maxParticipants,
      sessionDurationMinutes: validated.sessionDurationMinutes,
      focusDurationMinutes: validated.focusDurationMinutes,
      breakDurationMinutes: validated.breakDurationMinutes,
      scheduledStartAt: validated.scheduledStartAt ?? null,
      roomRules: validated.roomRules ?? null,
      isLocked: false,
      isOfficialAdmin: isAdmin,
      chatEnabled: validated.chatEnabled,
      status: validated.scheduledStartAt ? 'scheduled' : 'active',
      participantCount: 1,
      popularityScore: isAdmin ? 9999 : 10,
      createdAt: now,
      updatedAt: now,
    };

    const session: SharedRoomSessionRecord = {
      id: makeId('rsess'),
      roomId,
      hostId,
      phase: 'idle',
      previousActivePhase: null,
      cycleNumber: 1,
      phaseStartedAt: null,
      phaseEndsAt: null,
      remainingMsWhenPaused: null,
      focusDurationMinutes: validated.focusDurationMinutes,
      breakDurationMinutes: validated.breakDurationMinutes,
      status: 'idle',
      version: 1,
      updatedAt: now,
    };

    memoryDb.rooms[roomId] = room;
    memoryDb.roomSessions[roomId] = session;
    memoryDb.roomMembers.push({
      roomId,
      userId: hostId,
      displayName: hostProfile.displayName,
      role: 'host',
      status: 'joined',
      personalStudyGoal: null,
      activeSubjectId: null,
      activeSubjectName: null,
      todayStudyMinutes: 0,
      userLevel: 5,
      userTotalXp: 450,
      joinedAt: now,
      leftAt: null,
      updatedAt: now,
    });

    saveDb();
    return { room: { ...room }, session: { ...session } };
  },

  updateRoom(
    actorUserId: string,
    roomId: string,
    input: UpdateStudyRoomInput,
    options?: { isAdmin?: boolean },
  ): StudyRoomRecord {
    const room = memoryDb.rooms[roomId];
    if (!room) throw new Error('Study Room not found.');

    const isHost = room.hostId === actorUserId;
    const isAdmin = Boolean(options?.isAdmin);
    if (!isHost && !isAdmin) {
      throw new Error('Permission denied: Only the room host or an administrator can edit room settings.');
    }

    const validated = updateStudyRoomSchema.parse(input);
    const now = new Date().toISOString();

    if (validated.name !== undefined) room.name = validated.name;
    if (validated.description !== undefined) room.description = validated.description;
    if (validated.visibility !== undefined) {
      // Converting a public room to private requires Pro entitlement (grandfathered private rooms can stay private)
      if (
        !isAdmin &&
        validated.visibility === 'private' &&
        room.visibility !== 'private' &&
        !useMembershipStore.getState().getPolicy().canCreatePrivateStudyRooms
      ) {
        useMembershipStore
          .getState()
          .openProFeatureDialog('private_study_rooms');
        throw new Error(
          'Private Study Rooms are available with ZUSTUDY Pro.',
        );
      }
      room.visibility = validated.visibility;
      room.roomType = validated.visibility === 'private' ? 'private' : 'public';
    }
    if (validated.focusDurationMinutes !== undefined) {
      room.focusDurationMinutes = validated.focusDurationMinutes;
      const sess = memoryDb.roomSessions[roomId];
      if (sess && sess.phase === 'idle') {
        sess.focusDurationMinutes = validated.focusDurationMinutes;
      }
    }
    if (validated.breakDurationMinutes !== undefined) {
      room.breakDurationMinutes = validated.breakDurationMinutes;
      const sess = memoryDb.roomSessions[roomId];
      if (sess && sess.phase === 'idle') {
        sess.breakDurationMinutes = validated.breakDurationMinutes;
      }
    }
    if (validated.chatEnabled !== undefined) {
      room.chatEnabled = validated.chatEnabled;
    }

    room.updatedAt = now;
    saveDb();
    return { ...room };
  },

  deleteRoom(
    actorUserId: string,
    roomId: string,
    options?: { isAdmin?: boolean },
  ): void {
    const room = memoryDb.rooms[roomId];
    if (!room) throw new Error('Study Room not found.');

    const isHost = room.hostId === actorUserId;
    const isAdmin = Boolean(options?.isAdmin);
    if (!isHost && !isAdmin) {
      throw new Error(
        'Permission denied: Only the room host or an administrator can delete this Study Room.',
      );
    }

    // Cascade delete all room-owned records
    delete memoryDb.rooms[roomId];
    delete memoryDb.roomSessions[roomId];
    memoryDb.roomMembers = memoryDb.roomMembers.filter((m) => m.roomId !== roomId);
    memoryDb.roomMessages = memoryDb.roomMessages.filter(
      (m) => m.containerId !== roomId || m.containerType !== 'room',
    );
    memoryDb.roomInvitations = memoryDb.roomInvitations.filter(
      (inv) => inv.roomId !== roomId,
    );
    // Note: personal study session records in focusSessionRepository are strictly preserved.
    // roomStudyRecords are room-specific history and can be cleaned up
    memoryDb.roomStudyRecords = memoryDb.roomStudyRecords.filter(
      (r) => r.roomId !== roomId,
    );

    saveDb();
  },

  listDiscoverRooms(
    viewerId: string,
    searchQuery: string = '',
  ): StudyRoomRecord[] {
    const trimmed = searchQuery.trim().toLowerCase();
    const allRooms = Object.values(memoryDb.rooms).filter(
      (r) => r.status !== 'ended' && r.status !== 'archived',
    );

    // Exact ID match or partial name match
    const filtered = allRooms.filter((room) => {
      const isHost = room.hostId === viewerId;
      const isParticipant = memoryDb.roomMembers.some(
        (m) => m.roomId === room.id && m.userId === viewerId && m.status === 'joined',
      );
      const isInvited = memoryDb.roomInvitations.some(
        (inv) =>
          inv.roomId === room.id &&
          inv.inviteeId === viewerId &&
          inv.status === 'pending',
      );

      // Visibility filter: public rooms are visible to all; private rooms visible ONLY if host, participant, or invited
      if (room.visibility === 'private' && !isHost && !isParticipant && !isInvited) {
        // If user searched exact room ID, allow discovering the private room to join
        if (trimmed && room.id.toLowerCase() === trimmed) {
          return true;
        }
        return false;
      }

      if (!trimmed) return true;
      return (
        room.id.toLowerCase() === trimmed ||
        room.name.toLowerCase().includes(trimmed) ||
        room.description.toLowerCase().includes(trimmed) ||
        room.hostDisplayName.toLowerCase().includes(trimmed) ||
        (room.subjectOrExam?.toLowerCase().includes(trimmed) ?? false)
      );
    });

    // Sorting:
    // 1) Administrator-created public rooms at top (popularity, then oldest)
    // 2) Normal public rooms (popularity, then oldest)
    return filtered.sort((a, b) => {
      const aAdmin = Boolean(a.isOfficialAdmin);
      const bAdmin = Boolean(b.isOfficialAdmin);
      if (aAdmin && !bAdmin) return -1;
      if (!aAdmin && bAdmin) return 1;

      // Both admin or both normal -> sort by popularity descending
      const aPop = a.participantCount * 10 + (a.popularityScore ?? 0);
      const bPop = b.participantCount * 10 + (b.popularityScore ?? 0);
      if (bPop !== aPop) return bPop - aPop;

      // Oldest creation date first
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }).map((r) => ({ ...r }));
  },

  listMyRooms(userId: string): {
    createdRooms: StudyRoomRecord[];
    joinedRooms: StudyRoomRecord[];
    publicCreatedCount: number;
    privateCreatedCount: number;
  } {
    const allRooms = Object.values(memoryDb.rooms).filter(
      (r) => r.status !== 'ended' && r.status !== 'archived',
    );

    const createdRooms = allRooms
      .filter((r) => r.hostId === userId)
      .map((r) => ({ ...r }));

    const joinedRooms = allRooms
      .filter(
        (r) =>
          r.hostId !== userId &&
          memoryDb.roomMembers.some(
            (m) => m.roomId === r.id && m.userId === userId && m.status === 'joined',
          ),
      )
      .map((r) => ({ ...r }));

    const publicCreatedCount = createdRooms.filter(
      (r) => r.visibility === 'public',
    ).length;
    const privateCreatedCount = createdRooms.filter(
      (r) => r.visibility === 'private',
    ).length;

    return {
      createdRooms,
      joinedRooms,
      publicCreatedCount,
      privateCreatedCount,
    };
  },

  listRooms(viewerId: string, filters?: { circleId?: string }): StudyRoomRecord[] {
    return Object.values(memoryDb.rooms)
      .filter((room) => {
        if (room.status === 'archived' || room.status === 'ended') return false;
        if (filters?.circleId && room.circleId !== filters.circleId) {
          return false;
        }

        const isParticipant = memoryDb.roomMembers.some(
          (m) =>
            m.roomId === room.id &&
            m.userId === viewerId &&
            m.status === 'joined',
        );
        if (isParticipant || room.hostId === viewerId) return true;

        if (room.visibility === 'public' || room.roomType === 'public') return true;
        if (
          room.roomType === 'circle' &&
          room.circleId &&
          getActiveCircleMember(room.circleId, viewerId)
        ) {
          return true;
        }
        if (room.roomType === 'scheduled' && room.accessPolicy === 'open') {
          return true;
        }
        return false;
      })
      .map((r) => ({ ...r }));
  },

  getRoomById(viewerId: string, roomId: string): StudyRoomRecord | null {
    const room = memoryDb.rooms[roomId];
    if (!room) return null;

    const isParticipant = memoryDb.roomMembers.some(
      (m) => m.roomId === roomId && m.userId === viewerId && m.status === 'joined',
    );
    if (isParticipant || room.hostId === viewerId) return { ...room };

    if (room.visibility === 'public' || room.roomType === 'public') return { ...room };
    if (
      room.roomType === 'circle' &&
      room.circleId &&
      getActiveCircleMember(room.circleId, viewerId)
    ) {
      return { ...room };
    }
    if (room.roomType === 'scheduled' && room.accessPolicy === 'open') {
      return { ...room };
    }

    // Check if user has an active invitation to this private room
    const hasInvitation = memoryDb.roomInvitations.some(
      (inv) => inv.roomId === roomId && inv.inviteeId === viewerId && inv.status === 'pending',
    );
    if (hasInvitation) return { ...room };

    return null;
  },

  getRoomSession(roomId: string): SharedRoomSessionRecord | null {
    const session = memoryDb.roomSessions[roomId];
    return session ? { ...session } : null;
  },

  inviteToRoom(params: {
    inviterId: string;
    roomId: string;
    inviteeId: string;
  }): StudyRoomInvitationRecord {
    const room = memoryDb.rooms[params.roomId];
    if (!room) throw new Error('Study Room not found.');

    const inviterProfile = this.getOrCreateProfile(params.inviterId);
    const inviteeProfile = this.getOrCreateProfile(params.inviteeId);

    const isMember = memoryDb.roomMembers.some(
      (m) => m.roomId === params.roomId && m.userId === params.inviterId && m.status === 'joined',
    );
    if (!isMember && room.hostId !== params.inviterId) {
      throw new Error('Only joined room members can invite friends to this room.');
    }

    const existingPending = memoryDb.roomInvitations.find(
      (inv) =>
        inv.roomId === params.roomId &&
        inv.inviteeId === params.inviteeId &&
        inv.status === 'pending',
    );
    if (existingPending) {
      return { ...existingPending };
    }

    const now = new Date().toISOString();
    const inv: StudyRoomInvitationRecord = {
      id: makeId('rinv'),
      roomId: params.roomId,
      roomName: room.name,
      inviterId: params.inviterId,
      inviterDisplayName: inviterProfile.displayName,
      inviteeId: params.inviteeId,
      inviteeDisplayName: inviteeProfile.displayName,
      status: 'pending',
      createdAt: now,
      respondedAt: null,
    };

    memoryDb.roomInvitations.unshift(inv);
    saveDb();
    return { ...inv };
  },

  listRoomInvitations(userId: string): {
    received: StudyRoomInvitationRecord[];
    sent: StudyRoomInvitationRecord[];
  } {
    const received = memoryDb.roomInvitations
      .filter((inv) => inv.inviteeId === userId)
      .map((inv) => ({ ...inv }));
    const sent = memoryDb.roomInvitations
      .filter((inv) => inv.inviterId === userId)
      .map((inv) => ({ ...inv }));
    return { received, sent };
  },

  respondToRoomInvitation(params: {
    actorUserId: string;
    invitationId: string;
    decision: 'accept' | 'decline';
  }): StudyRoomInvitationRecord {
    const inv = memoryDb.roomInvitations.find((i) => i.id === params.invitationId);
    if (!inv) throw new Error('Invitation not found.');
    if (inv.inviteeId !== params.actorUserId) {
      throw new Error('Permission denied: You can only respond to invitations sent to you.');
    }
    if (inv.status !== 'pending') {
      throw new Error('This invitation has already been resolved.');
    }

    const now = new Date().toISOString();
    inv.status = params.decision === 'accept' ? 'accepted' : 'declined';
    inv.respondedAt = now;

    if (params.decision === 'accept') {
      this.joinRoom({
        userId: params.actorUserId,
        roomId: inv.roomId,
      });
    }

    saveDb();
    return { ...inv };
  },

  cancelRoomInvitation(params: {
    actorUserId: string;
    invitationId: string;
  }): StudyRoomInvitationRecord {
    const inv = memoryDb.roomInvitations.find((i) => i.id === params.invitationId);
    if (!inv) throw new Error('Invitation not found.');
    if (inv.inviterId !== params.actorUserId) {
      throw new Error('Permission denied: Only the inviter can cancel this invitation.');
    }
    if (inv.status !== 'pending') {
      throw new Error('Cannot cancel an invitation that has already been resolved.');
    }

    inv.status = 'cancelled';
    inv.respondedAt = new Date().toISOString();
    saveDb();
    return { ...inv };
  },

  setParticipantActiveSubject(params: {
    roomId: string;
    userId: string;
    subjectId: string | null;
    subjectName: string | null;
  }): StudyRoomMemberRecord {
    const member = memoryDb.roomMembers.find(
      (m) => m.roomId === params.roomId && m.userId === params.userId && m.status === 'joined',
    );
    if (!member) throw new Error('Participant not in room.');

    member.activeSubjectId = params.subjectId;
    member.activeSubjectName = params.subjectName;
    member.updatedAt = new Date().toISOString();
    saveDb();
    return { ...member };
  },

  recordRoomStudyMinutes(params: {
    roomId: string;
    userId: string;
    subjectId: string;
    subjectName: string;
    minutes: number;
    startedAt: string;
    endedAt: string;
  }): void {
    if (params.minutes <= 0) return;
    const room = memoryDb.rooms[params.roomId];
    const roomName = room?.name ?? 'Study Room';
    const localDate = new Date().toISOString().slice(0, 10);

    // Update participant member todayStudyMinutes
    const member = memoryDb.roomMembers.find(
      (m) => m.roomId === params.roomId && m.userId === params.userId,
    );
    if (member) {
      member.todayStudyMinutes = (member.todayStudyMinutes ?? 0) + params.minutes;
      member.updatedAt = new Date().toISOString();
    }

    // Record study log
    memoryDb.roomStudyRecords.push({
      id: makeId('rstud'),
      roomId: params.roomId,
      roomName,
      userId: params.userId,
      subjectId: params.subjectId,
      subjectName: params.subjectName,
      startedAt: params.startedAt,
      endedAt: params.endedAt,
      durationMinutes: params.minutes,
      localDate,
    });

    saveDb();
  },

  getCommunityOverviewMetrics(userId: string): CommunityOverviewMetrics {
    const allRooms = Object.values(memoryDb.rooms).filter(
      (r) => r.status !== 'ended' && r.status !== 'archived',
    );

    const createdRoomsCount = allRooms.filter((r) => r.hostId === userId).length;
    const joinedRoomsCount = allRooms.filter(
      (r) =>
        r.hostId !== userId &&
        memoryDb.roomMembers.some(
          (m) => m.roomId === r.id && m.userId === userId && m.status === 'joined',
        ),
    ).length;

    const myLogs = memoryDb.roomStudyRecords.filter((r) => r.userId === userId);
    const totalRoomStudyMinutes = myLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
    const distinctRoomSubjectsCount = new Set(myLogs.map((l) => l.subjectId)).size;

    return {
      createdRoomsCount,
      joinedRoomsCount,
      totalRoomStudyMinutes,
      distinctRoomSubjectsCount,
    };
  },

  getRoomMembers(roomId: string): StudyRoomMemberRecord[] {
    return memoryDb.roomMembers
      .filter((m) => m.roomId === roomId && m.status === 'joined')
      .map((m) => ({ ...m }));
  },

  joinRoom(params: {
    userId: string;
    roomId: string;
    personalStudyGoal?: string | null;
  }): StudyRoomMemberRecord {
    const room = memoryDb.rooms[params.roomId];
    if (!room || room.status === 'ended' || room.status === 'archived') {
      throw new Error('This Study Room is no longer active.');
    }

    const existing = memoryDb.roomMembers.find(
      (m) => m.roomId === params.roomId && m.userId === params.userId,
    );
    if (existing?.status === 'removed') {
      throw new Error('You have been removed from this Study Room by a moderator.');
    }

    if (room.isLocked && existing?.status !== 'joined' && room.hostId !== params.userId) {
      throw new Error('This Study Room is currently locked by the host.');
    }

    if (
      (room.roomType === 'circle' || room.accessPolicy === 'circle_members') &&
      room.circleId &&
      !getActiveCircleMember(room.circleId, params.userId)
    ) {
      throw new Error(
        'Only active members of this Study Circle can join this Focus Room.',
      );
    }

    if (existing?.status === 'joined') {
      if (params.personalStudyGoal !== undefined) {
        existing.personalStudyGoal = params.personalStudyGoal
          ? sanitizeCommunityText(params.personalStudyGoal)
          : null;
        existing.updatedAt = new Date().toISOString();
        saveDb();
      }
      return { ...existing };
    }

    if (room.participantCount >= room.maxParticipants) {
      throw new Error('This Study Room has reached its maximum participant capacity.');
    }

    const profile = this.getOrCreateProfile(params.userId);
    const now = new Date().toISOString();
    const role: StudyRoomMemberRole =
      room.hostId === params.userId ? 'host' : 'participant';

    const record: StudyRoomMemberRecord = {
      roomId: params.roomId,
      userId: params.userId,
      displayName: profile.displayName,
      role,
      status: 'joined',
      personalStudyGoal: params.personalStudyGoal
        ? sanitizeCommunityText(params.personalStudyGoal)
        : null,
      joinedAt: now,
      leftAt: null,
      updatedAt: now,
    };

    memoryDb.roomMembers = memoryDb.roomMembers.filter(
      (m) => !(m.roomId === params.roomId && m.userId === params.userId),
    );
    memoryDb.roomMembers.push(record);
    recomputeRoomParticipantCount(params.roomId);
    saveDb();
    return { ...record };
  },

  leaveRoom(userId: string, roomId: string): void {
    const member = memoryDb.roomMembers.find(
      (m) => m.roomId === roomId && m.userId === userId && m.status === 'joined',
    );
    if (!member) return;

    const now = new Date().toISOString();
    member.status = 'left';
    member.leftAt = now;
    member.updatedAt = now;
    recomputeRoomParticipantCount(roomId);
    saveDb();
  },

  controlRoomTimer(params: {
    actorUserId: string;
    roomId: string;
    action: SharedRoomHostAction;
    expectedVersion?: number;
    nowMs?: number;
  }): SharedRoomSessionRecord {
    const room = memoryDb.rooms[params.roomId];
    const session = memoryDb.roomSessions[params.roomId];
    if (!room || !session) {
      throw new Error('Study Room session not found.');
    }

    const member = memoryDb.roomMembers.find(
      (m) =>
        m.roomId === params.roomId &&
        m.userId === params.actorUserId &&
        m.status === 'joined',
    );

    const actorRole: StudyRoomMemberRole =
      room.hostId === params.actorUserId
        ? 'host'
        : (member?.role ?? 'participant');

    const updatedSession = transitionSharedRoomSession({
      session,
      actorUserId: params.actorUserId,
      actorRole,
      action: params.action,
      expectedVersion: params.expectedVersion,
      nowMs: params.nowMs,
    });

    memoryDb.roomSessions[params.roomId] = updatedSession;
    if (params.action === 'end_session') {
      room.status = 'ended';
      room.updatedAt = updatedSession.updatedAt;
    } else if (room.status === 'scheduled') {
      room.status = 'active';
      room.updatedAt = updatedSession.updatedAt;
    }

    saveDb();
    return { ...updatedSession };
  },

  setRoomLockState(params: {
    actorUserId: string;
    roomId: string;
    isLocked: boolean;
  }): StudyRoomRecord {
    const room = memoryDb.rooms[params.roomId];
    if (!room) throw new Error('Study Room not found.');

    const member = memoryDb.roomMembers.find(
      (m) =>
        m.roomId === params.roomId &&
        m.userId === params.actorUserId &&
        m.status === 'joined',
    );
    const isAuthorized =
      room.hostId === params.actorUserId ||
      member?.role === 'host' ||
      member?.role === 'moderator';

    if (!isAuthorized) {
      throw new Error(
        'Permission denied: Only the room host or a moderator can lock or unlock the room.',
      );
    }

    const now = new Date().toISOString();
    room.isLocked = params.isLocked;
    room.updatedAt = now;

    memoryDb.moderationActions.unshift({
      id: makeId('mod'),
      actorId: params.actorUserId,
      targetType: 'room',
      targetId: room.id,
      actionType: 'lock_room',
      reason: params.isLocked ? 'Room locked by host' : 'Room unlocked by host',
      createdAt: now,
    });

    saveDb();
    return { ...room };
  },

  removeRoomParticipant(params: {
    actorUserId: string;
    roomId: string;
    targetUserId: string;
    reason?: string;
  }): void {
    const room = memoryDb.rooms[params.roomId];
    if (!room) throw new Error('Study Room not found.');
    if (params.targetUserId === room.hostId) {
      throw new Error('Cannot remove the room host.');
    }

    const actorMember = memoryDb.roomMembers.find(
      (m) =>
        m.roomId === params.roomId &&
        m.userId === params.actorUserId &&
        m.status === 'joined',
    );
    const isAuthorized =
      room.hostId === params.actorUserId ||
      actorMember?.role === 'host' ||
      actorMember?.role === 'moderator';

    if (!isAuthorized) {
      throw new Error(
        'Permission denied: Only the room host or a moderator can remove participants.',
      );
    }

    const target = memoryDb.roomMembers.find(
      (m) =>
        m.roomId === params.roomId &&
        m.userId === params.targetUserId &&
        m.status === 'joined',
    );
    if (!target) {
      throw new Error('Participant not found in room.');
    }

    const now = new Date().toISOString();
    target.status = 'removed';
    target.leftAt = now;
    target.updatedAt = now;
    recomputeRoomParticipantCount(params.roomId);

    memoryDb.moderationActions.unshift({
      id: makeId('mod'),
      actorId: params.actorUserId,
      targetType: 'participant',
      targetId: `${params.roomId}:${params.targetUserId}`,
      actionType: 'remove_member',
      reason: params.reason ? sanitizeCommunityText(params.reason) : null,
      createdAt: now,
    });
    saveDb();
  },

  sendRoomMessage(params: {
    senderId: string;
    roomId: string;
    content: string;
  }): CommunityChatMessage {
    const room = memoryDb.rooms[params.roomId];
    if (!room) throw new Error('Study Room not found.');
    if (!room.chatEnabled) {
      throw new Error('Chat is disabled for this quiet Focus Room.');
    }

    const member = memoryDb.roomMembers.find(
      (m) =>
        m.roomId === params.roomId &&
        m.userId === params.senderId &&
        m.status === 'joined',
    );
    if (!member) {
      throw new Error('Only joined room participants can send room messages.');
    }

    // Rate limiting (max 5 messages per 10s)
    const rateCheck = checkMessageRateLimit(params.senderId);
    if (!rateCheck.allowed) {
      throw new Error(rateCheck.error ?? 'Please wait a few seconds before sending another message.');
    }

    const validated = communityMessageSchema.parse({ content: params.content });

    // Anti-abuse moderation check (English, Hindi, Hinglish, leetspeak, obf)
    const modResult = validateCommunityMessageContent(validated.content);
    if (!modResult.allowed) {
      throw new Error(
        modResult.reason ??
          'Your message could not be sent because it violates community safety guidelines.',
      );
    }

    const now = new Date().toISOString();
    const msg: CommunityChatMessage = {
      id: makeId('rmsg'),
      containerId: params.roomId,
      containerType: 'room',
      senderId: params.senderId,
      senderDisplayName: member.displayName,
      content: modResult.sanitized,
      isEdited: false,
      editedAt: null,
      isDeleted: false,
      deletedBy: null,
      deletionReason: null,
      createdAt: now,
    };

    memoryDb.roomMessages.push(msg);
    saveDb();
    return { ...msg };
  },

  listRoomMessages(viewerId: string, roomId: string): CommunityChatMessage[] {
    const member = memoryDb.roomMembers.find(
      (m) => m.roomId === roomId && m.userId === viewerId && m.status === 'joined',
    );
    const room = memoryDb.rooms[roomId];
    if (!member && room?.hostId !== viewerId) {
      throw new Error('Only active room participants can view room messages.');
    }

    return memoryDb.roomMessages
      .filter(
        (m) =>
          m.containerId === roomId && !isBlockedBetween(viewerId, m.senderId),
      )
      .map((m) => ({ ...m }));
  },

  // ---------------------------------------------------------------------------
  // 7. Safety Reports & Moderation Audit Trail
  // ---------------------------------------------------------------------------
  submitReport(
    reporterId: string,
    input: CreateCommunityReportInput,
  ): CommunityReportRecord {
    const validated = createCommunityReportSchema.parse(input);
    const now = new Date().toISOString();
    const report: CommunityReportRecord = {
      id: makeId('rep'),
      reporterId,
      targetType: validated.targetType,
      targetId: validated.targetId,
      reason: validated.reason,
      description: validated.description ?? null,
      status: 'pending',
      reviewedBy: null,
      moderatorNotes: null,
      reviewedAt: null,
      createdAt: now,
    };

    memoryDb.reports.unshift(report);
    saveDb();
    return { ...report };
  },

  listMyReports(reporterId: string): CommunityReportRecord[] {
    return memoryDb.reports
      .filter((r) => r.reporterId === reporterId)
      .map((r) => ({ ...r }));
  },

  listModerationQueue(params: {
    actorUserId: string;
    isAdminOrModerator: boolean;
  }): CommunityReportRecord[] {
    if (!params.isAdminOrModerator) {
      throw new Error(
        'Permission denied: Only trusted moderators and administrators can access the moderation queue.',
      );
    }
    return memoryDb.reports.map((r) => ({ ...r }));
  },

  reviewReport(params: {
    actorUserId: string;
    isAdminOrModerator: boolean;
    reportId: string;
    status: 'reviewed' | 'dismissed' | 'action_taken';
    moderatorNotes?: string | null;
  }): CommunityReportRecord {
    if (!params.isAdminOrModerator) {
      throw new Error(
        'Permission denied: Regular users cannot review or resolve abuse reports.',
      );
    }

    const report = memoryDb.reports.find((r) => r.id === params.reportId);
    if (!report) throw new Error('Report not found.');

    const now = new Date().toISOString();
    report.status = params.status;
    report.reviewedBy = params.actorUserId;
    report.moderatorNotes = params.moderatorNotes
      ? sanitizeCommunityText(params.moderatorNotes)
      : null;
    report.reviewedAt = now;

    memoryDb.moderationActions.unshift({
      id: makeId('mod'),
      actorId: params.actorUserId,
      targetType: 'report',
      targetId: report.id,
      actionType:
        params.status === 'dismissed' ? 'dismiss_report' : 'resolve_report',
      reason: report.moderatorNotes,
      createdAt: now,
    });

    saveDb();
    return { ...report };
  },

  listModerationActions(): CommunityModerationActionRecord[] {
    return memoryDb.moderationActions.map((a) => ({ ...a }));
  },
};
