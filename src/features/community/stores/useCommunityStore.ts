import { create } from 'zustand';
import { getSupabaseClient } from '@/lib/supabase/client';
import { ROUTES } from '@/lib/constants/routes';
import { useNotificationStore } from '@/store/useNotificationStore';
import { communityRepository } from '../repositories/communityRepository';
import { subscribeToCommunitySocialRealtime } from '../services/roomPresenceService';
import type {
  CreateCircleGoalInput,
  CreateCommunityReportInput,
  CreateStudyCircleInput,
  CreateStudyRoomInput,
} from '../schemas/communitySchemas';
import type { SharedRoomHostAction } from '../services/sharedRoomTimerEngine';
import type {
  CommunityChatMessage,
  CommunityProfile,
  CommunityOverviewMetrics,
  CommunityReportRecord,
  FriendRequestRecord,
  FriendshipRecord,
  SharedRoomSessionRecord,
  StudyCircleGoalRecord,
  StudyCircleInvitationRecord,
  StudyCircleJoinRequestRecord,
  StudyCircleMemberRecord,
  StudyCircleRecord,
  StudyCircleRole,
  StudyRoomInvitationRecord,
  StudyRoomMemberRecord,
  StudyRoomRecord,
  UserBlockRecord,
} from '../types/community';
import type { UpdateStudyRoomInput } from '../schemas/communitySchemas';

interface CommunityState {
  currentUserId: string;
  myProfile: CommunityProfile | null;
  discoverableProfiles: CommunityProfile[];
  friends: FriendshipRecord[];
  incomingFriendRequests: FriendRequestRecord[];
  outgoingFriendRequests: FriendRequestRecord[];
  blockedUsers: UserBlockRecord[];
  myCircles: StudyCircleRecord[];
  discoverableCircles: StudyCircleRecord[];
  circleInvitations: StudyCircleInvitationRecord[];
  rooms: StudyRoomRecord[];
  discoverRooms: StudyRoomRecord[];
  myCreatedRooms: StudyRoomRecord[];
  myJoinedRooms: StudyRoomRecord[];
  publicCreatedCount: number;
  privateCreatedCount: number;
  roomInvitationsReceived: StudyRoomInvitationRecord[];
  roomInvitationsSent: StudyRoomInvitationRecord[];
  overviewMetrics: CommunityOverviewMetrics;
  myReports: CommunityReportRecord[];
  errorMessage: string | null;

  initializeForUser: (userId: string, displayName?: string) => void;
  syncCommunityFromSupabase: () => Promise<boolean>;
  syncRoomDetail: (roomId: string) => Promise<boolean>;
  refreshCommunityState: (filters?: {
    query?: string;
    exam?: string;
    subject?: string;
    language?: string;
  }) => void;
  updateMyProfile: (
    updates: Partial<
      Omit<CommunityProfile, 'userId' | 'createdAt' | 'updatedAt'>
    >,
  ) => CommunityProfile;
  sendFriendRequest: (
    recipientId: string,
    message?: string | null,
  ) => FriendRequestRecord;
  sendFriendRequestConfirmed: (
    recipientId: string,
    message?: string | null,
  ) => Promise<{ ok: boolean; record?: FriendRequestRecord; error?: string }>;
  sendFriendRequestByStudentId: (
    studentId: string,
    message?: string | null,
  ) => Promise<{ ok: boolean; record?: FriendRequestRecord; error?: string }>;
  respondToFriendRequest: (
    requestId: string,
    decision: 'accept' | 'decline',
  ) => FriendRequestRecord;
  respondToFriendRequestConfirmed: (
    requestId: string,
    decision: 'accept' | 'decline',
  ) => Promise<{ ok: boolean; record?: FriendRequestRecord; error?: string }>;
  cancelFriendRequest: (requestId: string) => FriendRequestRecord;
  removeFriend: (friendUserId: string) => void;
  blockUser: (blockedId: string, reason?: string | null) => UserBlockRecord;
  unblockUser: (blockedId: string) => void;

  createCircle: (input: CreateStudyCircleInput) => StudyCircleRecord;
  joinOpenCircle: (circleId: string) => StudyCircleMemberRecord;
  requestToJoinCircle: (
    circleId: string,
    note?: string | null,
  ) => StudyCircleJoinRequestRecord;
  respondToCircleJoinRequest: (
    requestId: string,
    decision: 'approve' | 'reject',
  ) => StudyCircleJoinRequestRecord;
  inviteToCircle: (
    circleId: string,
    inviteeId: string,
  ) => StudyCircleInvitationRecord;
  respondToCircleInvitation: (
    invitationId: string,
    decision: 'accept' | 'decline',
  ) => StudyCircleInvitationRecord;
  leaveCircle: (circleId: string) => void;
  transferCircleOwnership: (circleId: string, newOwnerUserId: string) => void;
  updateCircleMemberRole: (
    circleId: string,
    targetUserId: string,
    nextRole: StudyCircleRole,
  ) => StudyCircleMemberRecord;
  removeCircleMember: (
    circleId: string,
    targetUserId: string,
    reason?: string,
  ) => void;
  createCircleGoal: (
    circleId: string,
    input: CreateCircleGoalInput,
  ) => StudyCircleGoalRecord;
  contributeToCircleGoal: (
    goalId: string,
    amount: number,
  ) => StudyCircleGoalRecord;

  sendCircleMessage: (circleId: string, content: string) => CommunityChatMessage;
  editCircleMessage: (
    messageId: string,
    content: string,
  ) => CommunityChatMessage;
  deleteCircleMessage: (
    messageId: string,
    reason?: string,
  ) => CommunityChatMessage;

  createRoom: (
    input: CreateStudyRoomInput,
    options?: { isAdmin?: boolean },
  ) => {
    room: StudyRoomRecord;
    session: SharedRoomSessionRecord;
  };
  updateRoom: (
    roomId: string,
    input: UpdateStudyRoomInput,
    options?: { isAdmin?: boolean },
  ) => StudyRoomRecord;
  deleteRoom: (
    roomId: string,
    options?: { isAdmin?: boolean },
  ) => void;
  joinRoom: (
    roomId: string,
    personalStudyGoal?: string | null,
  ) => StudyRoomMemberRecord;
  leaveRoom: (roomId: string) => void;
  controlRoomTimer: (
    roomId: string,
    action: SharedRoomHostAction,
    expectedVersion?: number,
  ) => SharedRoomSessionRecord;
  setRoomLockState: (roomId: string, isLocked: boolean) => StudyRoomRecord;
  removeRoomParticipant: (
    roomId: string,
    targetUserId: string,
    reason?: string,
  ) => void;
  sendRoomMessage: (roomId: string, content: string) => CommunityChatMessage;
  sendRoomMessageConfirmed: (
    roomId: string,
    content: string,
  ) => Promise<{ ok: boolean; message?: CommunityChatMessage; error?: string }>;
  inviteToRoom: (
    roomId: string,
    inviteeId: string,
  ) => Promise<StudyRoomInvitationRecord>;
  respondToRoomInvitation: (
    invitationId: string,
    decision: 'accept' | 'decline',
  ) => Promise<StudyRoomInvitationRecord>;
  cancelRoomInvitation: (invitationId: string) => Promise<StudyRoomInvitationRecord>;
  setParticipantActiveSubject: (
    roomId: string,
    subjectId: string | null,
    subjectName: string | null,
  ) => void;
  recordRoomStudyMinutes: (params: {
    roomId: string;
    subjectId: string;
    subjectName: string;
    minutes: number;
    startedAt: string;
    endedAt: string;
  }) => void;

  submitReport: (input: CreateCommunityReportInput) => CommunityReportRecord;
  clearError: () => void;
}

function emitCommunityNotification(params: {
  title: string;
  message: string;
  actionUrl: string;
  actionLabel: string;
  dedupeKey: string;
}): void {
  try {
    const current = useNotificationStore.getState().notifications;
    if (current.some((n) => n.deduplicationKey === params.dedupeKey)) return;
    useNotificationStore.setState({
      notifications: [
        {
          id: params.dedupeKey,
          type: 'community_update',
          category: 'community',
          priority: 'normal',
          titleKey: params.title,
          descriptionKey: params.message,
          params: {},
          createdAt: new Date().toISOString(),
          readAt: null,
          isRead: false,
          actionUrl: params.actionUrl,
          actionLabelKey: params.actionLabel,
          deduplicationKey: params.dedupeKey,
        },
        ...current,
      ],
    });
  } catch {
    // non-blocking notification dispatch
  }
}

export const useCommunityStore = create<CommunityState>((set, get) => ({
  currentUserId: 'local_student',
  myProfile: null,
  discoverableProfiles: [],
  friends: [],
  incomingFriendRequests: [],
  outgoingFriendRequests: [],
  blockedUsers: [],
  myCircles: [],
  discoverableCircles: [],
  circleInvitations: [],
  rooms: [],
  discoverRooms: [],
  myCreatedRooms: [],
  myJoinedRooms: [],
  publicCreatedCount: 0,
  privateCreatedCount: 0,
  roomInvitationsReceived: [],
  roomInvitationsSent: [],
  overviewMetrics: {
    createdRoomsCount: 0,
    joinedRoomsCount: 0,
    totalRoomStudyMinutes: 0,
    distinctRoomSubjectsCount: 0,
  },
  myReports: [],
  errorMessage: null,

  initializeForUser: (userId: string, displayName: string = 'Student') => {
    communityRepository.reloadForActiveUser();
    const profile = communityRepository.getOrCreateProfile(userId, displayName);
    set({ currentUserId: userId, myProfile: profile });
    get().refreshCommunityState();
    void communityRepository
      .syncStudyRoomsFromSupabase(userId)
      .then((changed) => {
        if (changed && get().currentUserId === userId) {
          get().refreshCommunityState();
        }
      });
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      subscribeToCommunitySocialRealtime({
        userId,
        onSocialUpdated: () => {
          void get().syncCommunityFromSupabase();
        },
      });
    }
  },

  syncCommunityFromSupabase: async () => {
    const userId = get().currentUserId;
    const changed = await communityRepository.syncStudyRoomsFromSupabase(userId);
    if (changed && get().currentUserId === userId) {
      get().refreshCommunityState();
    }
    return changed;
  },

  syncRoomDetail: async (roomId: string) => {
    const userId = get().currentUserId;
    const changed = await communityRepository.syncRoomDetailFromSupabase(roomId);
    if (changed && get().currentUserId === userId) {
      get().refreshCommunityState();
    }
    return changed;
  },

  refreshCommunityState: (filters) => {
    const userId = get().currentUserId;
    const myProfile = communityRepository.getOrCreateProfile(userId);
    const discoverableProfiles = communityRepository.discoverProfiles(
      userId,
      filters,
    );
    const friends = communityRepository.listFriends(userId);
    const reqs = communityRepository.listFriendRequests(userId);
    const blockedUsers = communityRepository.listBlockedUsers(userId);
    const myCircles = communityRepository.listUserCircles(userId);
    const discoverableCircles = communityRepository.listDiscoverableCircles(
      userId,
      filters,
    );
    const circleInvitations =
      communityRepository.listUserCircleInvitations(userId);
    const rooms = communityRepository.listRooms(userId);
    const discoverRooms = communityRepository.listDiscoverRooms(userId, filters?.query ?? '');
    const myRoomsData = communityRepository.listMyRooms(userId);
    const roomInvs = communityRepository.listRoomInvitations(userId);
    const overviewMetrics = communityRepository.getCommunityOverviewMetrics(userId);
    const myReports = communityRepository.listMyReports(userId);

    set({
      myProfile,
      discoverableProfiles,
      friends,
      incomingFriendRequests: reqs.incoming,
      outgoingFriendRequests: reqs.outgoing,
      blockedUsers,
      myCircles,
      discoverableCircles,
      circleInvitations,
      rooms,
      discoverRooms,
      myCreatedRooms: myRoomsData.createdRooms,
      myJoinedRooms: myRoomsData.joinedRooms,
      publicCreatedCount: myRoomsData.publicCreatedCount,
      privateCreatedCount: myRoomsData.privateCreatedCount,
      roomInvitationsReceived: roomInvs.received,
      roomInvitationsSent: roomInvs.sent,
      overviewMetrics,
      myReports,
    });
  },

  updateMyProfile: (updates) => {
    const userId = get().currentUserId;
    const updated = communityRepository.updateProfile(userId, updates);
    get().refreshCommunityState();
    return updated;
  },

  sendFriendRequest: (recipientId, message) => {
    const senderId = get().currentUserId;
    const req = communityRepository.sendFriendRequest({
      senderId,
      recipientId,
      message,
    });
    emitCommunityNotification({
      title: 'Friend Request Sent',
      message: `Sent a study friend request to ${req.recipientDisplayName}.`,
      actionUrl: ROUTES.communityFriendsRequests,
      actionLabel: 'View Requests',
      dedupeKey: `community_freq_sent_${req.id}`,
    });
    get().refreshCommunityState();
    return req;
  },

  sendFriendRequestConfirmed: async (recipientId, message) => {
    const senderId = get().currentUserId;
    const result = await communityRepository.sendFriendRequestConfirmed({
      senderId,
      recipientId,
      message,
    });
    if (result.ok && result.record) {
      emitCommunityNotification({
        title: 'Friend Request Sent',
        message: `Sent a study friend request to ${result.record.recipientDisplayName}.`,
        actionUrl: ROUTES.communityFriendsRequests,
        actionLabel: 'View Requests',
        dedupeKey: `community_freq_sent_${result.record.id}`,
      });
      get().refreshCommunityState();
    } else if (result.error) {
      set({ errorMessage: result.error });
    }
    return result;
  },

  sendFriendRequestByStudentId: async (studentId, message) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { ok: false, error: 'Connect to ZUSTUDY to search for a Student ID.' };
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string, args: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string } | null }>;
    const { data: recipientId, error } = await rpc('resolve_student_id_for_friend_request', {
      p_student_id: studentId.trim(),
    });
    if (error) return { ok: false, error: error.message };
    if (!recipientId) return { ok: false, error: 'Student ID not found, or the student does not accept requests.' };
    return get().sendFriendRequestConfirmed(recipientId, message);
  },

  respondToFriendRequest: (requestId, decision) => {
    const actorUserId = get().currentUserId;
    const req = communityRepository.respondToFriendRequest({
      requestId,
      actorUserId,
      decision,
    });
    if (decision === 'accept') {
      emitCommunityNotification({
        title: 'New Study Friend Connected',
        message: `You and ${req.senderDisplayName} are now study friends.`,
        actionUrl: ROUTES.communityFriends,
        actionLabel: 'Open Friends',
        dedupeKey: `community_friend_accepted_${req.id}`,
      });
    }
    get().refreshCommunityState();
    return req;
  },

  respondToFriendRequestConfirmed: async (requestId, decision) => {
    const actorUserId = get().currentUserId;
    const result = await communityRepository.respondToFriendRequestConfirmed({
      requestId,
      actorUserId,
      decision,
    });
    if (result.ok && result.record) {
      if (decision === 'accept') {
        emitCommunityNotification({
          title: 'New Study Friend Connected',
          message: `You and ${result.record.senderDisplayName} are now study friends.`,
          actionUrl: ROUTES.communityFriends,
          actionLabel: 'Open Friends',
          dedupeKey: `community_friend_accepted_${result.record.id}`,
        });
      }
      get().refreshCommunityState();
    } else if (result.error) {
      set({ errorMessage: result.error });
    }
    return result;
  },

  cancelFriendRequest: (requestId) => {
    const actorUserId = get().currentUserId;
    const req = communityRepository.cancelFriendRequest({
      requestId,
      actorUserId,
    });
    get().refreshCommunityState();
    return req;
  },

  removeFriend: (friendUserId) => {
    const userId = get().currentUserId;
    communityRepository.removeFriend(userId, friendUserId);
    get().refreshCommunityState();
  },

  blockUser: (blockedId, reason) => {
    const blockerId = get().currentUserId;
    const rec = communityRepository.blockUser({ blockerId, blockedId, reason });
    get().refreshCommunityState();
    return rec;
  },

  unblockUser: (blockedId) => {
    const blockerId = get().currentUserId;
    communityRepository.unblockUser(blockerId, blockedId);
    get().refreshCommunityState();
  },

  createCircle: (input) => {
    const ownerId = get().currentUserId;
    const circle = communityRepository.createCircle(ownerId, input);
    get().refreshCommunityState();
    return circle;
  },

  joinOpenCircle: (circleId) => {
    const userId = get().currentUserId;
    const member = communityRepository.joinOpenCircle(userId, circleId);
    get().refreshCommunityState();
    return member;
  },

  requestToJoinCircle: (circleId, note) => {
    const userId = get().currentUserId;
    const req = communityRepository.requestToJoinCircle({
      userId,
      circleId,
      note,
    });
    get().refreshCommunityState();
    return req;
  },

  respondToCircleJoinRequest: (requestId, decision) => {
    const actorUserId = get().currentUserId;
    const req = communityRepository.respondToCircleJoinRequest({
      actorUserId,
      requestId,
      decision,
    });
    if (decision === 'approve') {
      emitCommunityNotification({
        title: 'Study Circle Member Approved',
        message: `${req.requesterDisplayName} joined the Study Circle.`,
        actionUrl: `/app/community/circles/${req.circleId}`,
        actionLabel: 'View Circle',
        dedupeKey: `community_cjoin_approved_${req.id}`,
      });
    }
    get().refreshCommunityState();
    return req;
  },

  inviteToCircle: (circleId, inviteeId) => {
    const inviterId = get().currentUserId;
    const inv = communityRepository.inviteToCircle({
      inviterId,
      circleId,
      inviteeId,
    });
    emitCommunityNotification({
      title: 'Study Circle Invitation Sent',
      message: `Invited student to ${inv.circleName}.`,
      actionUrl: ROUTES.communityInvitations,
      actionLabel: 'View Invitations',
      dedupeKey: `community_cinv_sent_${inv.id}`,
    });
    get().refreshCommunityState();
    return inv;
  },

  respondToCircleInvitation: (invitationId, decision) => {
    const actorUserId = get().currentUserId;
    const inv = communityRepository.respondToCircleInvitation({
      invitationId,
      actorUserId,
      decision,
    });
    if (decision === 'accept') {
      emitCommunityNotification({
        title: 'Joined Study Circle',
        message: `You joined ${inv.circleName}.`,
        actionUrl: `/app/community/circles/${inv.circleId}`,
        actionLabel: 'Open Circle',
        dedupeKey: `community_cinv_accepted_${inv.id}`,
      });
    }
    get().refreshCommunityState();
    return inv;
  },

  leaveCircle: (circleId) => {
    const userId = get().currentUserId;
    communityRepository.leaveCircle(userId, circleId);
    get().refreshCommunityState();
  },

  transferCircleOwnership: (circleId, newOwnerUserId) => {
    const ownerUserId = get().currentUserId;
    communityRepository.transferCircleOwnership({
      ownerUserId,
      circleId,
      newOwnerUserId,
    });
    get().refreshCommunityState();
  },

  updateCircleMemberRole: (circleId, targetUserId, nextRole) => {
    const actorUserId = get().currentUserId;
    const member = communityRepository.updateCircleMemberRole({
      actorUserId,
      circleId,
      targetUserId,
      nextRole,
    });
    get().refreshCommunityState();
    return member;
  },

  removeCircleMember: (circleId, targetUserId, reason) => {
    const actorUserId = get().currentUserId;
    communityRepository.removeCircleMember({
      actorUserId,
      circleId,
      targetUserId,
      reason,
    });
    get().refreshCommunityState();
  },

  createCircleGoal: (circleId, input) => {
    const actorUserId = get().currentUserId;
    const goal = communityRepository.createCircleGoal({
      actorUserId,
      circleId,
      input,
    });
    get().refreshCommunityState();
    return goal;
  },

  contributeToCircleGoal: (goalId, amount) => {
    const userId = get().currentUserId;
    const goal = communityRepository.contributeToCircleGoal({
      userId,
      goalId,
      amount,
    });
    if (goal.status === 'completed') {
      emitCommunityNotification({
        title: 'Study Circle Goal Completed!',
        message: `Group goal "${goal.title}" reached its target of ${goal.targetValue} ${goal.unit}.`,
        actionUrl: `/app/community/circles/${goal.circleId}`,
        actionLabel: 'View Goal',
        dedupeKey: `community_cgoal_done_${goal.id}`,
      });
    }
    get().refreshCommunityState();
    return goal;
  },

  sendCircleMessage: (circleId, content) => {
    const senderId = get().currentUserId;
    return communityRepository.sendCircleMessage({
      senderId,
      circleId,
      content,
    });
  },

  editCircleMessage: (messageId, content) => {
    const actorUserId = get().currentUserId;
    return communityRepository.editCircleMessage({
      actorUserId,
      messageId,
      content,
    });
  },

  deleteCircleMessage: (messageId, reason) => {
    const actorUserId = get().currentUserId;
    return communityRepository.deleteCircleMessage({
      actorUserId,
      messageId,
      reason,
    });
  },

  createRoom: (input, options) => {
    const hostId = get().currentUserId;
    const created = communityRepository.createRoom(hostId, input, options);
    emitCommunityNotification({
      title: 'Study Room Created',
      message: `"${created.room.name}" is ready for collaborative study.`,
      actionUrl: `/app/community/rooms/${created.room.id}`,
      actionLabel: 'Enter Room',
      dedupeKey: `community_room_created_${created.room.id}`,
    });
    get().refreshCommunityState();
    return created;
  },

  updateRoom: (roomId, input, options) => {
    const actorUserId = get().currentUserId;
    const updated = communityRepository.updateRoom(actorUserId, roomId, input, options);
    get().refreshCommunityState();
    return updated;
  },

  deleteRoom: (roomId, options) => {
    const actorUserId = get().currentUserId;
    communityRepository.deleteRoom(actorUserId, roomId, options);
    get().refreshCommunityState();
  },

  joinRoom: (roomId, personalStudyGoal) => {
    const userId = get().currentUserId;
    const member = communityRepository.joinRoom({
      userId,
      roomId,
      personalStudyGoal,
    });
    get().refreshCommunityState();
    return member;
  },

  leaveRoom: (roomId) => {
    const userId = get().currentUserId;
    communityRepository.leaveRoom(userId, roomId);
    get().refreshCommunityState();
  },

  controlRoomTimer: (roomId, action, expectedVersion) => {
    const actorUserId = get().currentUserId;
    const session = communityRepository.controlRoomTimer({
      actorUserId,
      roomId,
      action,
      expectedVersion,
    });
    get().refreshCommunityState();
    return session;
  },

  setRoomLockState: (roomId, isLocked) => {
    const actorUserId = get().currentUserId;
    const room = communityRepository.setRoomLockState({
      actorUserId,
      roomId,
      isLocked,
    });
    get().refreshCommunityState();
    return room;
  },

  removeRoomParticipant: (roomId, targetUserId, reason) => {
    const actorUserId = get().currentUserId;
    communityRepository.removeRoomParticipant({
      actorUserId,
      roomId,
      targetUserId,
      reason,
    });
    get().refreshCommunityState();
  },

  sendRoomMessage: (roomId, content) => {
    const senderId = get().currentUserId;
    return communityRepository.sendRoomMessage({
      senderId,
      roomId,
      content,
    });
  },

  sendRoomMessageConfirmed: async (roomId, content) => {
    const senderId = get().currentUserId;
    const result = await communityRepository.sendRoomMessageConfirmed({
      senderId,
      roomId,
      content,
    });
    if (!result.ok && result.error) {
      set({ errorMessage: result.error });
    }
    return result;
  },

  inviteToRoom: async (roomId, inviteeId) => {
    const inviterId = get().currentUserId;
    const inv = await communityRepository.inviteToRoomConfirmed({
      inviterId,
      roomId,
      inviteeId,
    });
    get().refreshCommunityState();
    return inv;
  },

  respondToRoomInvitation: async (invitationId, decision) => {
    const actorUserId = get().currentUserId;
    const inv = await communityRepository.respondToRoomInvitationConfirmed({
      actorUserId,
      invitationId,
      decision,
    });
    get().refreshCommunityState();
    return inv;
  },

  cancelRoomInvitation: async (invitationId) => {
    const actorUserId = get().currentUserId;
    const inv = await communityRepository.cancelRoomInvitationConfirmed({
      actorUserId,
      invitationId,
    });
    get().refreshCommunityState();
    return inv;
  },

  setParticipantActiveSubject: (roomId, subjectId, subjectName) => {
    const userId = get().currentUserId;
    communityRepository.setParticipantActiveSubject({
      roomId,
      userId,
      subjectId,
      subjectName,
    });
    get().refreshCommunityState();
  },

  recordRoomStudyMinutes: (params) => {
    const userId = get().currentUserId;
    communityRepository.recordRoomStudyMinutes({
      roomId: params.roomId,
      userId,
      subjectId: params.subjectId,
      subjectName: params.subjectName,
      minutes: params.minutes,
      startedAt: params.startedAt,
      endedAt: params.endedAt,
    });
    get().refreshCommunityState();
  },

  submitReport: (input) => {
    const reporterId = get().currentUserId;
    const report = communityRepository.submitReport(reporterId, input);
    get().refreshCommunityState();
    return report;
  },

  clearError: () => set({ errorMessage: null }),
}));
