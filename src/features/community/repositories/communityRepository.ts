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

import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { getActiveStorageUserNamespace } from '@/services/storage/versionedStore';
import { registerUserSessionResetHandler } from '@/services/storage/userSessionReset';

const BASE_STORAGE_KEY = 'zustudy_community_state_v1';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isCommunityUuid(value: string | null | undefined): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function generateCommunityUuid(): string {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getScopedCommunityStorageKey(): string {
  const ns = getActiveStorageUserNamespace();
  return ns ? `${BASE_STORAGE_KEY}.u.${ns}` : BASE_STORAGE_KEY;
}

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

let activeStorageKeySnapshot = getScopedCommunityStorageKey();
let memoryDb: PersistedCommunityDatabase = loadDb();

function loadDb(): PersistedCommunityDatabase {
  try {
    activeStorageKeySnapshot = getScopedCommunityStorageKey();
    if (typeof localStorage === 'undefined') return createEmptyDb();
    const raw = localStorage.getItem(activeStorageKeySnapshot);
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

function ensureDbMatchesActiveNamespace(): void {
  const currentKey = getScopedCommunityStorageKey();
  if (currentKey !== activeStorageKeySnapshot) {
    memoryDb = loadDb();
  }
}

function saveDb(): void {
  try {
    activeStorageKeySnapshot = getScopedCommunityStorageKey();
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(activeStorageKeySnapshot, JSON.stringify(memoryDb));
    }
  } catch {
    // ignore storage quota errors
  }
}

registerUserSessionResetHandler('communityRepository', () => {
  memoryDb = loadDb();
});

function syncCommunityProfileToSupabase(profile: CommunityProfile): void {
  if (!isSupabaseConfigured() || !isCommunityUuid(profile.userId)) return;
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('community_profiles') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        user_id: profile.userId,
        display_name: profile.displayName.slice(0, 80),
        avatar_id: profile.avatarId ?? null,
        bio: profile.bio ?? null,
        exam_interests: profile.examInterests ?? [],
        subject_interests: profile.subjectInterests ?? [],
        study_goals_summary: profile.studyGoalsSummary ?? null,
        preferred_language: profile.preferredLanguage || 'en',
        study_availability: profile.studyAvailability ?? null,
        visibility: profile.visibility || 'members_only',
        is_discoverable: Boolean(profile.isDiscoverable),
        allow_friend_requests: profile.allowFriendRequests || 'everyone',
        show_online_presence: Boolean(profile.showOnlinePresence),
        updated_at: profile.updatedAt,
      },
      { onConflict: 'user_id' },
    ),
  ).catch(() => undefined);
}

function syncRoomCreateToSupabase(
  room: StudyRoomRecord,
  session: SharedRoomSessionRecord,
): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(room.id) ||
    !isCommunityUuid(room.hostId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;

  const fromAny = supabase.from.bind(supabase) as unknown as (table: string) => {
    upsert: (
      row: Record<string, unknown>,
      opts?: { onConflict?: string },
    ) => Promise<unknown>;
  };

  void (async () => {
    try {
      await fromAny('study_rooms').upsert(
        {
          id: room.id,
          host_id: room.hostId,
          circle_id: isCommunityUuid(room.circleId) ? room.circleId : null,
          name: room.name,
          description: room.description ?? '',
          subject_or_exam: room.subjectOrExam ?? null,
          room_type: room.roomType,
          access_policy: room.accessPolicy,
          max_participants: room.maxParticipants,
          session_duration_minutes: room.sessionDurationMinutes,
          focus_duration_minutes: room.focusDurationMinutes,
          break_duration_minutes: room.breakDurationMinutes,
          scheduled_start_at: room.scheduledStartAt ?? null,
          room_rules: room.roomRules ?? null,
          is_locked: Boolean(room.isLocked),
          chat_enabled: Boolean(room.chatEnabled),
          status: room.status,
          created_at: room.createdAt,
          updated_at: room.updatedAt,
        },
        { onConflict: 'id' },
      );

      await Promise.all([
        fromAny('study_room_members').upsert(
          {
            room_id: room.id,
            user_id: room.hostId,
            role: 'host',
            status: 'joined',
            joined_at: room.createdAt,
            updated_at: room.updatedAt,
          },
          { onConflict: 'room_id,user_id' },
        ),
        fromAny('study_room_sessions').upsert(
          {
            id: isCommunityUuid(session.id) ? session.id : generateCommunityUuid(),
            room_id: room.id,
            host_id: room.hostId,
            phase: session.phase,
            previous_active_phase: session.previousActivePhase ?? null,
            cycle_number: session.cycleNumber,
            phase_started_at: session.phaseStartedAt ?? null,
            phase_ends_at: session.phaseEndsAt ?? null,
            remaining_ms_when_paused: session.remainingMsWhenPaused ?? null,
            focus_duration_minutes: session.focusDurationMinutes,
            break_duration_minutes: session.breakDurationMinutes,
            status: session.status,
            version: session.version,
            updated_at: session.updatedAt,
          },
          { onConflict: 'room_id' },
        ),
      ]);
    } catch {
      // Non-blocking remote room persistence
    }
  })();
}

function syncRoomUpdateToSupabase(room: StudyRoomRecord): void {
  if (!isSupabaseConfigured() || !isCommunityUuid(room.id)) return;
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_rooms') as unknown as {
        update: (row: Record<string, unknown>) => {
          eq: (col: string, val: string) => Promise<unknown>;
        };
      }
    )
      .update({
        name: room.name,
        description: room.description ?? '',
        room_type: room.roomType,
        focus_duration_minutes: room.focusDurationMinutes,
        break_duration_minutes: room.breakDurationMinutes,
        chat_enabled: Boolean(room.chatEnabled),
        is_locked: Boolean(room.isLocked),
        status: room.status,
        updated_at: room.updatedAt,
      })
      .eq('id', room.id),
  ).catch(() => undefined);
}

function syncRoomDeleteToSupabase(roomId: string): void {
  if (!isSupabaseConfigured() || !isCommunityUuid(roomId)) return;
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_rooms') as unknown as {
        delete: () => { eq: (col: string, val: string) => Promise<unknown> };
      }
    )
      .delete()
      .eq('id', roomId),
  ).catch(() => undefined);
}

function syncRoomMembershipToSupabase(member: StudyRoomMemberRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(member.roomId) ||
    !isCommunityUuid(member.userId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_room_members') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        room_id: member.roomId,
        user_id: member.userId,
        role: member.role,
        status: member.status,
        personal_study_goal: member.personalStudyGoal ?? null,
        joined_at: member.joinedAt,
        left_at: member.leftAt ?? null,
        updated_at: member.updatedAt,
      },
      { onConflict: 'room_id,user_id' },
    ),
  ).catch(() => undefined);
}

async function persistRoomSessionToSupabase(
  session: SharedRoomSessionRecord,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured() || !isCommunityUuid(session.roomId)) {
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return { ok: true };
  try {
    const { error } = await (
      supabase.from('study_room_sessions') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<{ error: { message?: string } | null }>;
      }
    ).upsert(
      {
        id: isCommunityUuid(session.id) ? session.id : generateCommunityUuid(),
        room_id: session.roomId,
        host_id: session.hostId,
        phase: session.phase,
        previous_active_phase: session.previousActivePhase ?? null,
        cycle_number: session.cycleNumber,
        phase_started_at: session.phaseStartedAt ?? null,
        phase_ends_at: session.phaseEndsAt ?? null,
        remaining_ms_when_paused: session.remainingMsWhenPaused ?? null,
        focus_duration_minutes: session.focusDurationMinutes,
        break_duration_minutes: session.breakDurationMinutes,
        status: session.status,
        version: session.version,
        updated_at: session.updatedAt,
      },
      { onConflict: 'room_id' },
    );
    if (error) return { ok: false, error: error.message || 'Failed syncing room timer.' };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

async function persistRoomMessageToSupabase(
  msg: CommunityChatMessage,
): Promise<{ ok: boolean; error?: string }> {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(msg.containerId) ||
    !isCommunityUuid(msg.senderId)
  ) {
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return { ok: true };
  try {
    const { error } = await (
      supabase.from('study_room_messages') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<{ error: { message?: string } | null }>;
      }
    ).upsert(
      {
        id: isCommunityUuid(msg.id) ? msg.id : generateCommunityUuid(),
        room_id: msg.containerId,
        sender_id: msg.senderId,
        content: msg.content,
        is_deleted: Boolean(msg.isDeleted),
        deleted_by: isCommunityUuid(msg.deletedBy) ? msg.deletedBy : null,
        created_at: msg.createdAt,
      },
      { onConflict: 'id' },
    );
    if (error) return { ok: false, error: error.message || 'Failed saving room message.' };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

async function persistFriendRequestToSupabase(
  req: FriendRequestRecord,
): Promise<{ ok: boolean; error?: string }> {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(req.senderId) ||
    !isCommunityUuid(req.recipientId)
  ) {
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return { ok: true };
  try {
    const { error } = await (
      supabase.from('friend_requests') as unknown as {
        insert: (
          row: Record<string, unknown>,
        ) => Promise<{ error: { message?: string; code?: string } | null }>;
      }
    ).insert(
      {
        id: isCommunityUuid(req.id) ? req.id : generateCommunityUuid(),
        sender_id: req.senderId,
        recipient_id: req.recipientId,
        status: req.status,
        message: req.message ?? null,
        responded_at: req.respondedAt ?? null,
        created_at: req.createdAt,
        updated_at: req.updatedAt,
      },
    );
    if (error) return { ok: false, error: error.message || 'Failed saving friend request.' };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

async function persistFriendRequestResponseToSupabase(
  req: FriendRequestRecord,
  decision: 'accept' | 'decline',
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured() || !isCommunityUuid(req.id)) {
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: true };
  try {
    if (decision === 'accept' && typeof supabase.rpc === 'function') {
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<{
            data: { ok?: boolean; error?: string } | null;
            error: { code?: string; message?: string } | null;
          }>;
        }
      ).rpc('accept_friend_request_atomic', { p_request_id: req.id });
      if (!error && data) {
        if (data.ok === false) {
          return { ok: false, error: data.error || 'Could not accept friend request.' };
        }
        return { ok: true };
      }
      // Fallback if atomic RPC is not yet available: updating friend_requests.status = 'accepted'
      // triggers trg_friend_requests_create_friendship (SECURITY DEFINER) to create canonical
      // public.friendships(user_a_id, user_b_id) without violating friendships INSERT RLS.
    }

    const { error: reqErr } = await (
      supabase.from('friend_requests') as unknown as {
        update: (row: Record<string, unknown>) => {
          eq: (col: string, val: string) => Promise<{ error: { message?: string } | null }>;
        };
      }
    )
      .update({
        status: req.status,
        responded_at: req.respondedAt ?? new Date().toISOString(),
        updated_at: req.updatedAt,
      })
      .eq('id', req.id);
    if (reqErr) {
      return { ok: false, error: reqErr.message || 'Failed updating friend request.' };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

function syncFriendshipDeleteToSupabase(userA: string, userB: string): void {
  if (!isSupabaseConfigured() || !isCommunityUuid(userA) || !isCommunityUuid(userB)) return;
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  const [userAId, userBId] = userA < userB ? [userA, userB] : [userB, userA];
  void Promise.resolve(
    (
      supabase.from('friendships') as unknown as {
        delete: () => {
          eq: (c1: string, v1: string) => {
            eq: (c2: string, v2: string) => Promise<unknown>;
          };
        };
      }
    )
      .delete()
      .eq('user_a_id', userAId)
      .eq('user_b_id', userBId),
  ).catch(() => undefined);
}

function syncBlockToSupabase(block: UserBlockRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(block.blockerId) ||
    !isCommunityUuid(block.blockedId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('user_blocks') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        blocker_id: block.blockerId,
        blocked_id: block.blockedId,
        reason: block.reason ?? null,
        created_at: block.createdAt,
      },
      { onConflict: 'blocker_id,blocked_id' },
    ),
  ).catch(() => undefined);
}

function syncUnblockToSupabase(blockerId: string, blockedId: string): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(blockerId) ||
    !isCommunityUuid(blockedId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('user_blocks') as unknown as {
        delete: () => {
          eq: (c1: string, v1: string) => {
            eq: (c2: string, v2: string) => Promise<unknown>;
          };
        };
      }
    )
      .delete()
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId),
  ).catch(() => undefined);
}

function syncCircleToSupabase(
  circle: StudyCircleRecord,
  ownerMember?: StudyCircleMemberRecord,
): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(circle.id) ||
    !isCommunityUuid(circle.ownerId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  const fromAny = supabase.from.bind(supabase) as unknown as (table: string) => {
    upsert: (
      row: Record<string, unknown>,
      opts?: { onConflict?: string },
    ) => Promise<unknown>;
  };
  void (async () => {
    try {
      await fromAny('study_circles').upsert(
        {
          id: circle.id,
          owner_id: circle.ownerId,
          name: circle.name,
          description: circle.description ?? '',
          avatar_key: circle.avatarKey || 'circle_orbit',
          target_exam: circle.targetExam ?? null,
          subject_tags: circle.subjectTags ?? [],
          preferred_language: circle.preferredLanguage || 'en',
          study_objective: circle.studyObjective ?? null,
          visibility: circle.visibility,
          join_policy: circle.joinPolicy,
          max_members: circle.maxMembers,
          group_rules: circle.groupRules ?? null,
          weekly_study_target_minutes: circle.weeklyStudyTargetMinutes ?? null,
          meeting_schedule: circle.meetingSchedule ?? null,
          allow_member_invites: Boolean(circle.allowMemberInvites),
          is_archived: Boolean(circle.isArchived),
          created_at: circle.createdAt,
          updated_at: circle.updatedAt,
        },
        { onConflict: 'id' },
      );
      if (ownerMember) {
        await fromAny('study_circle_members').upsert(
          {
            circle_id: ownerMember.circleId,
            user_id: ownerMember.userId,
            role: ownerMember.role,
            status: ownerMember.status,
            share_goal_contributions: Boolean(ownerMember.shareGoalContributions),
            joined_at: ownerMember.joinedAt,
            updated_at: ownerMember.updatedAt,
          },
          { onConflict: 'circle_id,user_id' },
        );
      }
    } catch {
      // Non-blocking remote circle persistence
    }
  })();
}

function syncCircleMemberToSupabase(member: StudyCircleMemberRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(member.circleId) ||
    !isCommunityUuid(member.userId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_circle_members') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        circle_id: member.circleId,
        user_id: member.userId,
        role: member.role,
        status: member.status,
        share_goal_contributions: Boolean(member.shareGoalContributions),
        joined_at: member.joinedAt,
        updated_at: member.updatedAt,
      },
      { onConflict: 'circle_id,user_id' },
    ),
  ).catch(() => undefined);
}

function syncCircleJoinRequestToSupabase(req: StudyCircleJoinRequestRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(req.id) ||
    !isCommunityUuid(req.circleId) ||
    !isCommunityUuid(req.requesterId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_circle_join_requests') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        id: req.id,
        circle_id: req.circleId,
        requester_id: req.requesterId,
        note: req.note ?? null,
        status: req.status,
        reviewed_by: isCommunityUuid(req.reviewedBy) ? req.reviewedBy : null,
        reviewed_at: req.reviewedAt ?? null,
        created_at: req.createdAt,
      },
      { onConflict: 'id' },
    ),
  ).catch(() => undefined);
}

function syncCircleInvitationToSupabase(inv: StudyCircleInvitationRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(inv.id) ||
    !isCommunityUuid(inv.circleId) ||
    !isCommunityUuid(inv.inviterId) ||
    !isCommunityUuid(inv.inviteeId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_circle_invitations') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        id: inv.id,
        circle_id: inv.circleId,
        inviter_id: inv.inviterId,
        invitee_id: inv.inviteeId,
        status: inv.status,
        created_at: inv.createdAt,
        responded_at: inv.respondedAt ?? null,
      },
      { onConflict: 'id' },
    ),
  ).catch(() => undefined);
}

function syncCircleGoalToSupabase(goal: StudyCircleGoalRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(goal.id) ||
    !isCommunityUuid(goal.circleId) ||
    !isCommunityUuid(goal.createdBy)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_circle_goals') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        id: goal.id,
        circle_id: goal.circleId,
        created_by: goal.createdBy,
        title: goal.title,
        description: goal.description ?? null,
        unit: goal.unit,
        target_value: goal.targetValue,
        current_value: goal.currentValue,
        deadline_date: goal.deadlineDate ?? null,
        status: goal.status,
        member_contributions: goal.memberContributions ?? {},
        created_at: goal.createdAt,
        updated_at: goal.updatedAt,
      },
      { onConflict: 'id' },
    ),
  ).catch(() => undefined);
}

function syncCircleMessageToSupabase(msg: CommunityChatMessage): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(msg.id) ||
    !isCommunityUuid(msg.containerId) ||
    !isCommunityUuid(msg.senderId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('study_circle_messages') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        id: msg.id,
        circle_id: msg.containerId,
        sender_id: msg.senderId,
        content: msg.content,
        is_edited: Boolean(msg.isEdited),
        edited_at: msg.editedAt ?? null,
        is_deleted: Boolean(msg.isDeleted),
        deleted_by: isCommunityUuid(msg.deletedBy) ? msg.deletedBy : null,
        deletion_reason: msg.deletionReason ?? null,
        created_at: msg.createdAt,
      },
      { onConflict: 'id' },
    ),
  ).catch(() => undefined);
}

function syncReportToSupabase(report: CommunityReportRecord): void {
  if (
    !isSupabaseConfigured() ||
    !isCommunityUuid(report.id) ||
    !isCommunityUuid(report.reporterId)
  ) {
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.from !== 'function') return;
  void Promise.resolve(
    (
      supabase.from('community_reports') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<unknown>;
      }
    ).upsert(
      {
        id: report.id,
        reporter_id: report.reporterId,
        target_type: report.targetType,
        target_id: report.targetId,
        reason: report.reason,
        description: report.description ?? null,
        status: report.status,
        created_at: report.createdAt,
      },
      { onConflict: 'id' },
    ),
  ).catch(() => undefined);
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

  reloadForActiveUser(): void {
    memoryDb = loadDb();
  },

  /**
   * Pulls ALL community data (profiles + real avatars/XP/levels, friends, friend requests,
   * blocks, study rooms, room members, room sessions, room messages, study circles,
   * circle members/invitations/join requests/goals/messages, and reports) from Supabase
   * into the active user's isolated community store.
   */
  async syncStudyRoomsFromSupabase(userId: string): Promise<boolean> {
    ensureDbMatchesActiveNamespace();
    if (!isSupabaseConfigured() || !isCommunityUuid(userId)) return false;
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.from !== 'function') return false;

    try {
      const [
        profileRes,
        discoverProfilesRes,
        roomsRes,
        membersRes,
        sessionsRes,
        roomMessagesRes,
        friendReqsRes,
        friendshipsRes,
        blocksRes,
        circlesRes,
        circleMembersRes,
        circleInvsRes,
        circleGoalsRes,
        circleMsgsRes,
      ] = await Promise.all([
        Promise.resolve(
          supabase
            .from('community_profiles')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle(),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('community_profiles')
            .select('*')
            .eq('is_discoverable', true)
            .limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_rooms')
            .select('*')
            .neq('status', 'archived')
            .order('created_at', { ascending: false })
            .limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_room_members')
            .select('*')
            .eq('status', 'joined')
            .limit(250),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase.from('study_room_sessions').select('*').limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_room_messages')
            .select('*')
            .order('created_at', { ascending: true })
            .limit(300),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('friend_requests')
            .select('*')
            .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
            .order('created_at', { ascending: false })
            .limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('friendships')
            .select('*')
            .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
            .limit(200),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('user_blocks')
            .select('*')
            .eq('blocker_id', userId)
            .limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_circles')
            .select('*')
            .eq('is_archived', false)
            .order('created_at', { ascending: false })
            .limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_circle_members')
            .select('*')
            .eq('status', 'active')
            .limit(250),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_circle_invitations')
            .select('*')
            .or(`inviter_id.eq.${userId},invitee_id.eq.${userId}`)
            .limit(100),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase.from('study_circle_goals').select('*').limit(150),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_circle_messages')
            .select('*')
            .order('created_at', { ascending: true })
            .limit(250),
        ).catch(() => ({ data: null, error: null })),
      ]);

      let changed = false;

      type RemoteProfileRow = {
        user_id: string;
        display_name: string;
        avatar_id?: string | null;
        bio?: string | null;
        exam_interests?: string[];
        subject_interests?: string[];
        study_goals_summary?: string | null;
        preferred_language?: CommunityProfile['preferredLanguage'];
        study_availability?: string | null;
        visibility?: CommunityProfile['visibility'];
        is_discoverable?: boolean;
        allow_friend_requests?: CommunityProfile['allowFriendRequests'];
        show_online_presence?: boolean;
        created_at: string;
        updated_at: string;
      };

      const mergeRemoteCommunityProfile = (row: RemoteProfileRow) => {
        const prev = memoryDb.profiles[row.user_id];
        memoryDb.profiles[row.user_id] = {
          userId: row.user_id,
          displayName: row.display_name?.trim() || prev?.displayName || 'Student',
          avatarId: row.avatar_id ?? prev?.avatarId ?? 'avatar_cyan',
          avatarConfig: prev?.avatarConfig ?? null,
          level: prev?.level,
          totalXp: prev?.totalXp,
          todayStudyMinutes: prev?.todayStudyMinutes,
          bio: row.bio ?? null,
          examInterests: Array.isArray(row.exam_interests)
            ? row.exam_interests
            : [],
          subjectInterests: Array.isArray(row.subject_interests)
            ? row.subject_interests
            : [],
          studyGoalsSummary: row.study_goals_summary ?? null,
          preferredLanguage: row.preferred_language ?? 'en',
          studyAvailability: row.study_availability ?? null,
          visibility: row.visibility ?? 'members_only',
          isDiscoverable: Boolean(row.is_discoverable),
          allowFriendRequests: row.allow_friend_requests ?? 'everyone',
          showOnlinePresence: row.show_online_presence ?? true,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      };

      const remoteProf = profileRes.data as RemoteProfileRow | null;
      if (remoteProf) {
        mergeRemoteCommunityProfile(remoteProf);
        changed = true;
      }
      for (const row of (discoverProfilesRes.data ?? []) as RemoteProfileRow[]) {
        if (row?.user_id) {
          mergeRemoteCommunityProfile(row);
          changed = true;
        }
      }

      const remoteRooms = (roomsRes.data ?? []) as Array<{
        id: string;
        host_id: string;
        circle_id?: string | null;
        name: string;
        description?: string;
        subject_or_exam?: string | null;
        room_type: StudyRoomRecord['roomType'];
        access_policy: StudyRoomRecord['accessPolicy'];
        max_participants: number;
        session_duration_minutes: number;
        focus_duration_minutes: number;
        break_duration_minutes: number;
        scheduled_start_at?: string | null;
        room_rules?: string | null;
        is_locked?: boolean;
        chat_enabled?: boolean;
        status: StudyRoomRecord['status'];
        created_at: string;
        updated_at: string;
      }>;

      const remoteMembers = (membersRes.data ?? []) as Array<{
        room_id: string;
        user_id: string;
        role: StudyRoomMemberRole;
        status: StudyRoomMemberRecord['status'];
        personal_study_goal?: string | null;
        joined_at: string;
        left_at?: string | null;
        updated_at: string;
      }>;

      const remoteRoomMsgs = (roomMessagesRes.data ?? []) as Array<{
        id: string;
        room_id: string;
        sender_id: string;
        content: string;
        is_edited?: boolean;
        edited_at?: string | null;
        is_deleted?: boolean;
        deleted_by?: string | null;
        deletion_reason?: string | null;
        created_at: string;
      }>;

      const remoteFriendReqs = (friendReqsRes.data ?? []) as Array<{
        id: string;
        sender_id: string;
        recipient_id: string;
        status: FriendRequestRecord['status'];
        message?: string | null;
        responded_at?: string | null;
        created_at: string;
        updated_at: string;
      }>;

      const remoteFriendships = (friendshipsRes.data ?? []) as Array<{
        id?: string;
        user_a_id: string;
        user_b_id: string;
        created_at: string;
      }>;

      const remoteCircleMembers = (circleMembersRes.data ?? []) as Array<{
        circle_id: string;
        user_id: string;
        role: StudyCircleRole;
        status: StudyCircleMemberRecord['status'];
        share_goal_contributions?: boolean;
        joined_at: string;
        updated_at: string;
      }>;

      // Batch-hydrate REAL public profiles (display_name, avatar_config, level, total_xp, today_study_minutes)
      // for all referenced user IDs via privacy-safe SECURITY DEFINER RPC so we NEVER display "StudentHost" / 0 XP!
      const referencedUserIds = new Set<string>([userId]);
      for (const r of remoteRooms) if (isCommunityUuid(r.host_id)) referencedUserIds.add(r.host_id);
      for (const m of remoteMembers) if (isCommunityUuid(m.user_id)) referencedUserIds.add(m.user_id);
      for (const msg of remoteRoomMsgs) if (isCommunityUuid(msg.sender_id)) referencedUserIds.add(msg.sender_id);
      for (const fq of remoteFriendReqs) {
        if (isCommunityUuid(fq.sender_id)) referencedUserIds.add(fq.sender_id);
        if (isCommunityUuid(fq.recipient_id)) referencedUserIds.add(fq.recipient_id);
      }
      for (const fr of remoteFriendships) {
        if (isCommunityUuid(fr.user_a_id)) referencedUserIds.add(fr.user_a_id);
        if (isCommunityUuid(fr.user_b_id)) referencedUserIds.add(fr.user_b_id);
      }
      for (const cm of remoteCircleMembers) {
        if (isCommunityUuid(cm.user_id)) referencedUserIds.add(cm.user_id);
      }

      type PublicProfileRpcRow = {
        user_id: string;
        display_name?: string | null;
        avatar_id?: string | null;
        avatar_config?: CommunityProfile['avatarConfig'];
        level?: number | null;
        total_xp?: number | null;
        today_study_minutes?: number | null;
        bio?: string | null;
      };

      const publicStatsByUser = new Map<string, PublicProfileRpcRow>();
      if (referencedUserIds.size > 0 && typeof supabase.rpc === 'function') {
        try {
          const { data: pubRows } = await (
            supabase as unknown as {
              rpc: (
                fn: string,
                args: Record<string, unknown>,
              ) => Promise<{ data: PublicProfileRpcRow[] | null; error: unknown }>;
            }
          ).rpc('get_community_public_profiles', {
            p_user_ids: Array.from(referencedUserIds),
          });
          if (Array.isArray(pubRows)) {
            const nowIso = new Date().toISOString();
            for (const row of pubRows) {
              if (!row?.user_id) continue;
              publicStatsByUser.set(row.user_id, row);
              const prev = memoryDb.profiles[row.user_id];
              const resolvedName =
                row.display_name?.trim() || prev?.displayName || 'Learner';
              memoryDb.profiles[row.user_id] = {
                userId: row.user_id,
                displayName: resolvedName,
                avatarId: row.avatar_id ?? prev?.avatarId ?? 'avatar_cyan',
                avatarConfig: row.avatar_config ?? prev?.avatarConfig ?? null,
                level: Number(row.level ?? prev?.level ?? 1),
                totalXp: Number(row.total_xp ?? prev?.totalXp ?? 0),
                todayStudyMinutes: Number(
                  row.today_study_minutes ?? prev?.todayStudyMinutes ?? 0,
                ),
                bio: row.bio ?? prev?.bio ?? null,
                examInterests: prev?.examInterests ?? [],
                subjectInterests: prev?.subjectInterests ?? [],
                studyGoalsSummary: prev?.studyGoalsSummary ?? null,
                preferredLanguage: prev?.preferredLanguage ?? 'en',
                studyAvailability: prev?.studyAvailability ?? null,
                visibility: prev?.visibility ?? 'members_only',
                isDiscoverable: prev?.isDiscoverable ?? false,
                allowFriendRequests: prev?.allowFriendRequests ?? 'everyone',
                showOnlinePresence: prev?.showOnlinePresence ?? true,
                createdAt: prev?.createdAt ?? nowIso,
                updatedAt: prev?.updatedAt ?? nowIso,
              };
            }
            changed = true;
          }
        } catch {
          // Graceful fallback if migration not yet applied
        }
      }

      // Merge room members with real profile names, avatars, levels, XP & study minutes
      const joinedCountByRoom = new Map<string, number>();
      if (remoteMembers.length > 0) {
        const existingByKey = new Map<string, StudyRoomMemberRecord>(
          memoryDb.roomMembers.map((m) => [`${m.roomId}::${m.userId}`, m]),
        );
        for (const row of remoteMembers) {
          if (row.status === 'joined') {
            joinedCountByRoom.set(
              row.room_id,
              (joinedCountByRoom.get(row.room_id) ?? 0) + 1,
            );
          }
          const key = `${row.room_id}::${row.user_id}`;
          const prev = existingByKey.get(key);
          const pub = publicStatsByUser.get(row.user_id);
          const prof = memoryDb.profiles[row.user_id];
          const knownName =
            pub?.display_name?.trim() ||
            prof?.displayName ||
            (prev?.displayName && prev.displayName !== 'Student' ? prev.displayName : null) ||
            'Learner';
          existingByKey.set(key, {
            roomId: row.room_id,
            userId: row.user_id,
            displayName: knownName,
            avatarId: pub?.avatar_id ?? prof?.avatarId ?? prev?.avatarId ?? null,
            avatarConfig: pub?.avatar_config ?? prof?.avatarConfig ?? prev?.avatarConfig ?? null,
            role: row.role,
            status: row.status,
            personalStudyGoal: row.personal_study_goal ?? null,
            activeSubjectId: prev?.activeSubjectId ?? null,
            activeSubjectName: prev?.activeSubjectName ?? null,
            todayStudyMinutes:
              pub?.today_study_minutes ?? prof?.todayStudyMinutes ?? prev?.todayStudyMinutes ?? 0,
            userLevel: pub?.level ?? prof?.level ?? prev?.userLevel ?? 1,
            userTotalXp: pub?.total_xp ?? prof?.totalXp ?? prev?.userTotalXp ?? 0,
            joinedAt: row.joined_at,
            leftAt: row.left_at ?? null,
            updatedAt: row.updated_at,
          });
        }
        memoryDb.roomMembers = Array.from(existingByKey.values());
        changed = true;
      }

      if (remoteRooms.length > 0) {
        for (const row of remoteRooms) {
          const prev = memoryDb.rooms[row.id];
          const hostPub = publicStatsByUser.get(row.host_id);
          const hostProf = memoryDb.profiles[row.host_id];
          const hostName =
            hostPub?.display_name?.trim() ||
            hostProf?.displayName ||
            (prev?.hostDisplayName && prev.hostDisplayName !== 'Student'
              ? prev.hostDisplayName
              : null) ||
            'Learner';
          const visibility: StudyRoomRecord['visibility'] =
            row.room_type === 'private' ? 'private' : 'public';
          memoryDb.rooms[row.id] = {
            id: row.id,
            hostId: row.host_id,
            hostDisplayName: hostName,
            hostAvatarId: hostPub?.avatar_id ?? hostProf?.avatarId ?? prev?.hostAvatarId ?? null,
            hostAvatarConfig:
              hostPub?.avatar_config ?? hostProf?.avatarConfig ?? prev?.hostAvatarConfig ?? null,
            hostLevel: hostPub?.level ?? hostProf?.level ?? prev?.hostLevel ?? 1,
            hostTotalXp: hostPub?.total_xp ?? hostProf?.totalXp ?? prev?.hostTotalXp ?? 0,
            circleId: row.circle_id ?? null,
            name: row.name,
            description: row.description ?? '',
            subjectOrExam: row.subject_or_exam ?? null,
            roomType: row.room_type,
            visibility,
            accessPolicy: row.access_policy,
            maxParticipants: row.max_participants,
            sessionDurationMinutes: row.session_duration_minutes,
            focusDurationMinutes: row.focus_duration_minutes,
            breakDurationMinutes: row.break_duration_minutes,
            scheduledStartAt: row.scheduled_start_at ?? null,
            roomRules: row.room_rules ?? null,
            isLocked: Boolean(row.is_locked),
            isOfficialAdmin: prev?.isOfficialAdmin ?? false,
            chatEnabled: row.chat_enabled ?? true,
            status: row.status,
            participantCount:
              joinedCountByRoom.get(row.id) ?? prev?.participantCount ?? 1,
            popularityScore: prev?.popularityScore ?? 10,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
          if (!memoryDb.roomSessions[row.id]) {
            memoryDb.roomSessions[row.id] = {
              id: generateCommunityUuid(),
              roomId: row.id,
              hostId: row.host_id,
              phase: 'idle',
              previousActivePhase: null,
              cycleNumber: 1,
              phaseStartedAt: null,
              phaseEndsAt: null,
              remainingMsWhenPaused: null,
              focusDurationMinutes: row.focus_duration_minutes,
              breakDurationMinutes: row.break_duration_minutes,
              status: 'idle',
              version: 1,
              updatedAt: row.updated_at,
            };
          }
        }
        changed = true;
      }

      const remoteSessions = (sessionsRes.data ?? []) as Array<{
        id: string;
        room_id: string;
        host_id: string;
        phase: SharedRoomSessionRecord['phase'];
        previous_active_phase?: SharedRoomSessionRecord['previousActivePhase'];
        cycle_number: number;
        phase_started_at?: string | null;
        phase_ends_at?: string | null;
        remaining_ms_when_paused?: number | null;
        focus_duration_minutes: number;
        break_duration_minutes: number;
        status: SharedRoomSessionRecord['status'];
        version: number;
        updated_at: string;
      }>;

      if (remoteSessions.length > 0) {
        for (const row of remoteSessions) {
          memoryDb.roomSessions[row.room_id] = {
            id: row.id,
            roomId: row.room_id,
            hostId: row.host_id,
            phase: row.phase,
            previousActivePhase: row.previous_active_phase ?? null,
            cycleNumber: row.cycle_number,
            phaseStartedAt: row.phase_started_at ?? null,
            phaseEndsAt: row.phase_ends_at ?? null,
            remainingMsWhenPaused: row.remaining_ms_when_paused ?? null,
            focusDurationMinutes: row.focus_duration_minutes,
            breakDurationMinutes: row.break_duration_minutes,
            status: row.status,
            version: row.version,
            updatedAt: row.updated_at,
          };
        }
        changed = true;
      }

      // Merge study_room_messages
      if (remoteRoomMsgs.length > 0) {
        const msgById = new Map<string, CommunityChatMessage>(
          memoryDb.roomMessages.map((m) => [m.id, m]),
        );
        for (const row of remoteRoomMsgs) {
          const senderPub = publicStatsByUser.get(row.sender_id);
          const senderProf = memoryDb.profiles[row.sender_id];
          msgById.set(row.id, {
            id: row.id,
            containerId: row.room_id,
            containerType: 'room',
            senderId: row.sender_id,
            senderDisplayName:
              senderPub?.display_name?.trim() || senderProf?.displayName || 'Learner',
            senderAvatarId: senderPub?.avatar_id ?? senderProf?.avatarId ?? null,
            senderAvatarConfig:
              senderPub?.avatar_config ?? senderProf?.avatarConfig ?? null,
            content: row.content,
            isEdited: Boolean(row.is_edited),
            editedAt: row.edited_at ?? null,
            isDeleted: Boolean(row.is_deleted),
            deletedBy: row.deleted_by ?? null,
            deletionReason: row.deletion_reason ?? null,
            createdAt: row.created_at,
          });
        }
        memoryDb.roomMessages = Array.from(msgById.values()).sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt),
        );
        changed = true;
      }

      // Merge friend_requests
      if (!friendReqsRes.error && Array.isArray(friendReqsRes.data)) {
        const reqById = new Map<string, FriendRequestRecord>(
          memoryDb.friendRequests.map((r) => [r.id, r]),
        );
        for (const row of remoteFriendReqs) {
          const senderProf = memoryDb.profiles[row.sender_id];
          const recipientProf = memoryDb.profiles[row.recipient_id];
          reqById.set(row.id, {
            id: row.id,
            senderId: row.sender_id,
            senderDisplayName:
              publicStatsByUser.get(row.sender_id)?.display_name?.trim() ||
              senderProf?.displayName ||
              'Learner',
            recipientId: row.recipient_id,
            recipientDisplayName:
              publicStatsByUser.get(row.recipient_id)?.display_name?.trim() ||
              recipientProf?.displayName ||
              'Learner',
            status: row.status,
            message: row.message ?? null,
            respondedAt: row.responded_at ?? null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          });
        }
        memoryDb.friendRequests = Array.from(reqById.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        );
        changed = true;
      }

      // Merge friendships
      if (!friendshipsRes.error && Array.isArray(friendshipsRes.data)) {
        const frByPair = new Map<string, FriendshipRecord>();
        for (const f of memoryDb.friendships) {
          const key = f.userAId < f.userBId ? `${f.userAId}::${f.userBId}` : `${f.userBId}::${f.userAId}`;
          frByPair.set(key, f);
        }
        for (const row of remoteFriendships) {
          const [low, high] =
            row.user_a_id < row.user_b_id
              ? [row.user_a_id, row.user_b_id]
              : [row.user_b_id, row.user_a_id];
          const otherId = low === userId ? high : low;
          const otherProf = memoryDb.profiles[otherId];
          const otherName =
            publicStatsByUser.get(otherId)?.display_name?.trim() ||
            otherProf?.displayName ||
            'Learner';
          frByPair.set(`${low}::${high}`, {
            id: row.id ?? `friend_${low}_${high}`,
            userAId: low,
            userBId: high,
            friendUserId: otherId,
            friendDisplayName: otherName,
            friendExamInterests: otherProf?.examInterests ?? [],
            friendSubjectInterests: otherProf?.subjectInterests ?? [],
            createdAt: row.created_at,
          });
        }
        memoryDb.friendships = Array.from(frByPair.values());
        changed = true;
      }

      // Accepted friends receive a permanent Student ID and an official name
      // without disclosing arbitrary users' auth UUIDs or private profiles.
      try {
        const cardsRes = await supabase.rpc('get_my_friend_identity_cards');
        const friendCards = (cardsRes.data ?? []) as unknown as Array<{
          user_id: string;
          display_name: string;
          student_id: string;
          is_online?: boolean;
        }>;
        if (!cardsRes.error && Array.isArray(friendCards)) {
          const cards = new Map(friendCards.map((card) => [card.user_id, card] as const));
          memoryDb.friendships = memoryDb.friendships.map((friend) => {
            const otherId = friend.userAId === userId ? friend.userBId : friend.userAId;
            const card = cards.get(otherId);
            if (!card) return friend;
            const officialName = card.display_name?.trim() || friend.friendDisplayName || 'Learner';
            return {
              ...friend,
              friendDisplayName: officialName,
              friendStudentId: card.student_id,
              friendIsOnline: Boolean(card.is_online),
              userADisplayName: friend.userAId === otherId ? officialName : friend.userADisplayName,
              userBDisplayName: friend.userBId === otherId ? officialName : friend.userBDisplayName,
            };
          });
          changed = true;
        }
      } catch (err) {
        console.warn('[community] Unable to load accepted friends Student IDs:', err);
      }

      // Merge user_blocks
      const remoteBlocks = (blocksRes.data ?? []) as Array<{
        blocker_id: string;
        blocked_id: string;
        reason?: string | null;
        created_at: string;
      }>;
      if (remoteBlocks.length > 0) {
        const blockByPair = new Map<string, UserBlockRecord>(
          memoryDb.blocks.map((b) => [`${b.blockerId}::${b.blockedId}`, b]),
        );
        for (const row of remoteBlocks) {
          blockByPair.set(`${row.blocker_id}::${row.blocked_id}`, {
            blockerId: row.blocker_id,
            blockedId: row.blocked_id,
            blockedDisplayName:
              memoryDb.profiles[row.blocked_id]?.displayName ?? 'Blocked User',
            reason: row.reason ?? null,
            createdAt: row.created_at,
          });
        }
        memoryDb.blocks = Array.from(blockByPair.values());
        changed = true;
      }

      // Merge study_circles & members
      const circleMemberCounts = new Map<string, number>();
      if (remoteCircleMembers.length > 0) {
        const cmByKey = new Map<string, StudyCircleMemberRecord>(
          memoryDb.circleMembers.map((m) => [`${m.circleId}::${m.userId}`, m]),
        );
        for (const row of remoteCircleMembers) {
          if (row.status === 'active') {
            circleMemberCounts.set(
              row.circle_id,
              (circleMemberCounts.get(row.circle_id) ?? 0) + 1,
            );
          }
          const prof = memoryDb.profiles[row.user_id];
          cmByKey.set(`${row.circle_id}::${row.user_id}`, {
            circleId: row.circle_id,
            userId: row.user_id,
            displayName:
              publicStatsByUser.get(row.user_id)?.display_name?.trim() ||
              prof?.displayName ||
              'Learner',
            role: row.role,
            status: row.status,
            shareGoalContributions: row.share_goal_contributions ?? true,
            joinedAt: row.joined_at,
            updatedAt: row.updated_at,
          });
        }
        memoryDb.circleMembers = Array.from(cmByKey.values());
        changed = true;
      }

      const remoteCircles = (circlesRes.data ?? []) as Array<{
        id: string;
        owner_id: string;
        name: string;
        description?: string;
        avatar_key?: string;
        target_exam?: string | null;
        subject_tags?: string[];
        preferred_language?: StudyCircleRecord['preferredLanguage'];
        study_objective?: string | null;
        visibility: StudyCircleRecord['visibility'];
        join_policy: StudyCircleRecord['joinPolicy'];
        max_members: number;
        group_rules?: string | null;
        weekly_study_target_minutes?: number | null;
        meeting_schedule?: string | null;
        allow_member_invites?: boolean;
        is_archived?: boolean;
        created_at: string;
        updated_at: string;
      }>;
      if (remoteCircles.length > 0) {
        for (const row of remoteCircles) {
          memoryDb.circles[row.id] = {
            id: row.id,
            ownerId: row.owner_id,
            name: row.name,
            description: row.description ?? '',
            avatarKey: row.avatar_key ?? 'circle_orbit',
            targetExam: row.target_exam ?? null,
            subjectTags: Array.isArray(row.subject_tags) ? row.subject_tags : [],
            preferredLanguage: row.preferred_language ?? 'en',
            studyObjective: row.study_objective ?? null,
            visibility: row.visibility,
            joinPolicy: row.join_policy,
            maxMembers: row.max_members,
            groupRules: row.group_rules ?? null,
            weeklyStudyTargetMinutes: row.weekly_study_target_minutes ?? null,
            meetingSchedule: row.meeting_schedule ?? null,
            allowMemberInvites: row.allow_member_invites ?? true,
            isArchived: Boolean(row.is_archived),
            memberCount: circleMemberCounts.get(row.id) ?? 1,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
        }
        changed = true;
      }

      const remoteCircleInvs = (circleInvsRes.data ?? []) as Array<{
        id: string;
        circle_id: string;
        inviter_id: string;
        invitee_id: string;
        status: StudyCircleInvitationRecord['status'];
        created_at: string;
        responded_at?: string | null;
      }>;
      if (remoteCircleInvs.length > 0) {
        const invById = new Map<string, StudyCircleInvitationRecord>(
          memoryDb.circleInvitations.map((i) => [i.id, i]),
        );
        for (const row of remoteCircleInvs) {
          invById.set(row.id, {
            id: row.id,
            circleId: row.circle_id,
            circleName: memoryDb.circles[row.circle_id]?.name ?? 'Study Circle',
            inviterId: row.inviter_id,
            inviterDisplayName:
              memoryDb.profiles[row.inviter_id]?.displayName ?? 'Learner',
            inviteeId: row.invitee_id,
            status: row.status,
            createdAt: row.created_at,
            respondedAt: row.responded_at ?? null,
          });
        }
        memoryDb.circleInvitations = Array.from(invById.values());
        changed = true;
      }

      const remoteCircleGoals = (circleGoalsRes.data ?? []) as Array<{
        id: string;
        circle_id: string;
        created_by: string;
        title: string;
        description?: string | null;
        unit: StudyCircleGoalRecord['unit'];
        target_value: number;
        current_value: number;
        deadline_date?: string | null;
        status: StudyCircleGoalRecord['status'];
        member_contributions?: Record<string, number>;
        created_at: string;
        updated_at: string;
      }>;
      if (remoteCircleGoals.length > 0) {
        const goalById = new Map<string, StudyCircleGoalRecord>(
          memoryDb.circleGoals.map((g) => [g.id, g]),
        );
        for (const row of remoteCircleGoals) {
          goalById.set(row.id, {
            id: row.id,
            circleId: row.circle_id,
            createdBy: row.created_by,
            title: row.title,
            description: row.description ?? null,
            unit: row.unit,
            targetValue: Number(row.target_value ?? 0),
            currentValue: Number(row.current_value ?? 0),
            deadlineDate: row.deadline_date ?? null,
            status: row.status,
            memberContributions: row.member_contributions ?? {},
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          });
        }
        memoryDb.circleGoals = Array.from(goalById.values());
        changed = true;
      }

      const remoteCircleMsgs = (circleMsgsRes.data ?? []) as Array<{
        id: string;
        circle_id: string;
        sender_id: string;
        content: string;
        is_edited?: boolean;
        edited_at?: string | null;
        is_deleted?: boolean;
        deleted_by?: string | null;
        deletion_reason?: string | null;
        created_at: string;
      }>;
      if (remoteCircleMsgs.length > 0) {
        const cmById = new Map<string, CommunityChatMessage>(
          memoryDb.circleMessages.map((m) => [m.id, m]),
        );
        for (const row of remoteCircleMsgs) {
          cmById.set(row.id, {
            id: row.id,
            containerId: row.circle_id,
            containerType: 'circle',
            senderId: row.sender_id,
            senderDisplayName:
              memoryDb.profiles[row.sender_id]?.displayName ?? 'Learner',
            content: row.content,
            isEdited: Boolean(row.is_edited),
            editedAt: row.edited_at ?? null,
            isDeleted: Boolean(row.is_deleted),
            deletedBy: row.deleted_by ?? null,
            deletionReason: row.deletion_reason ?? null,
            createdAt: row.created_at,
          });
        }
        memoryDb.circleMessages = Array.from(cmById.values()).sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt),
        );
        changed = true;
      }

      // Cross-device room invitations, visible only to the sender and recipient.
      try {
        const invitationRes = await supabase.from('study_room_invitations')
          .select('*')
          .or('inviter_id.eq.' + userId + ',invitee_id.eq.' + userId)
          .order('created_at', { ascending: false })
          .limit(100);
        const remoteInvitations = (invitationRes.data ?? []) as unknown as Array<{
          id: string; room_id: string; room_name: string;
          inviter_id: string; inviter_display_name: string;
          invitee_id: string; invitee_display_name: string;
          status: string; created_at: string; responded_at: string | null;
        }>;
        if (!invitationRes.error && Array.isArray(remoteInvitations)) {
          const byId = new Map<string, StudyRoomInvitationRecord>();
          for (const local of memoryDb.roomInvitations) {
            if (!isCommunityUuid(local.id)) byId.set(local.id, local);
          }
          for (const row of remoteInvitations) {
            byId.set(row.id, {
              id: row.id, roomId: row.room_id, roomName: row.room_name,
              inviterId: row.inviter_id, inviterDisplayName: row.inviter_display_name,
              inviteeId: row.invitee_id, inviteeDisplayName: row.invitee_display_name,
              status: row.status as StudyRoomInvitationRecord['status'],
              createdAt: row.created_at, respondedAt: row.responded_at ?? null,
            });
          }
          memoryDb.roomInvitations = Array.from(byId.values());
          changed = true;
        }
      } catch (err) {
        console.warn('[community] Unable to refresh room invitations:', err);
      }

      if (changed) {
        saveDb();
      }
      return changed;
    } catch {
      return false;
    }
  },

  /**
   * Targeted live room sync: fetches real participant profiles (name, avatar, XP, level, today minutes)
   * via `get_study_room_participants_public`, plus latest room session & room discussion messages.
   */
  async syncRoomDetailFromSupabase(roomId: string): Promise<boolean> {
    ensureDbMatchesActiveNamespace();
    if (!isSupabaseConfigured() || !isCommunityUuid(roomId)) return false;
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.from !== 'function') return false;

    try {
      const [participantsRpcRes, sessionRes, messagesRes] = await Promise.all([
        typeof supabase.rpc === 'function'
          ? Promise.resolve(
              (
                supabase as unknown as {
                  rpc: (
                    fn: string,
                    args: Record<string, unknown>,
                  ) => Promise<{
                    data: Array<{
                      room_id: string;
                      user_id: string;
                      display_name?: string | null;
                      avatar_id?: string | null;
                      avatar_config?: CommunityProfile['avatarConfig'];
                      level?: number | null;
                      total_xp?: number | null;
                      today_study_minutes?: number | null;
                      role: StudyRoomMemberRole;
                      status: StudyRoomMemberRecord['status'];
                      personal_study_goal?: string | null;
                      joined_at: string;
                      last_active_at?: string;
                    }> | null;
                    error: unknown;
                  }>;
                }
              ).rpc('get_study_room_participants_public', { p_room_id: roomId }),
            ).catch(() => ({ data: null, error: null }))
          : Promise.resolve({ data: null, error: null }),
        Promise.resolve(
          supabase
            .from('study_room_sessions')
            .select('*')
            .eq('room_id', roomId)
            .maybeSingle(),
        ).catch(() => ({ data: null, error: null })),
        Promise.resolve(
          supabase
            .from('study_room_messages')
            .select('*')
            .eq('room_id', roomId)
            .order('created_at', { ascending: true })
            .limit(200),
        ).catch(() => ({ data: null, error: null })),
      ]);

      let changed = false;

      if (Array.isArray(participantsRpcRes.data) && participantsRpcRes.data.length > 0) {
        const otherRoomMembers = memoryDb.roomMembers.filter(
          (m) => m.roomId !== roomId,
        );
        const prevMap = new Map(
          memoryDb.roomMembers
            .filter((m) => m.roomId === roomId)
            .map((m) => [m.userId, m]),
        );

        const freshMembers: StudyRoomMemberRecord[] = participantsRpcRes.data.map(
          (row) => {
            const prev = prevMap.get(row.user_id);
            const resolvedName =
              row.display_name?.trim() ||
              memoryDb.profiles[row.user_id]?.displayName ||
              'Learner';
            // Keep profile cache synchronized with real stats
            const existingProf = memoryDb.profiles[row.user_id];
            memoryDb.profiles[row.user_id] = {
              userId: row.user_id,
              displayName: resolvedName,
              avatarId: row.avatar_id ?? existingProf?.avatarId ?? 'avatar_cyan',
              avatarConfig: row.avatar_config ?? existingProf?.avatarConfig ?? null,
              level: Number(row.level ?? 1),
              totalXp: Number(row.total_xp ?? 0),
              todayStudyMinutes: Number(row.today_study_minutes ?? 0),
              bio: existingProf?.bio ?? null,
              examInterests: existingProf?.examInterests ?? [],
              subjectInterests: existingProf?.subjectInterests ?? [],
              studyGoalsSummary: existingProf?.studyGoalsSummary ?? null,
              preferredLanguage: existingProf?.preferredLanguage ?? 'en',
              studyAvailability: existingProf?.studyAvailability ?? null,
              visibility: existingProf?.visibility ?? 'members_only',
              isDiscoverable: existingProf?.isDiscoverable ?? false,
              allowFriendRequests: existingProf?.allowFriendRequests ?? 'everyone',
              showOnlinePresence: existingProf?.showOnlinePresence ?? true,
              createdAt: existingProf?.createdAt ?? row.joined_at,
              updatedAt: row.last_active_at ?? row.joined_at,
            };

            if (row.role === 'host' && memoryDb.rooms[roomId]) {
              memoryDb.rooms[roomId].hostDisplayName = resolvedName;
              memoryDb.rooms[roomId].hostAvatarId =
                row.avatar_id ?? memoryDb.rooms[roomId].hostAvatarId ?? null;
              memoryDb.rooms[roomId].hostAvatarConfig =
                row.avatar_config ?? memoryDb.rooms[roomId].hostAvatarConfig ?? null;
              memoryDb.rooms[roomId].hostLevel = Number(row.level ?? 1);
              memoryDb.rooms[roomId].hostTotalXp = Number(row.total_xp ?? 0);
            }

            return {
              roomId: row.room_id,
              userId: row.user_id,
              displayName: resolvedName,
              avatarId: row.avatar_id ?? prev?.avatarId ?? null,
              avatarConfig: row.avatar_config ?? prev?.avatarConfig ?? null,
              role: row.role,
              status: row.status,
              personalStudyGoal: row.personal_study_goal ?? null,
              activeSubjectId: prev?.activeSubjectId ?? null,
              activeSubjectName: prev?.activeSubjectName ?? null,
              todayStudyMinutes: Number(
                row.today_study_minutes ?? prev?.todayStudyMinutes ?? 0,
              ),
              userLevel: Number(row.level ?? prev?.userLevel ?? 1),
              userTotalXp: Number(row.total_xp ?? prev?.userTotalXp ?? 0),
              joinedAt: row.joined_at,
              leftAt: null,
              updatedAt: row.last_active_at ?? row.joined_at,
            };
          },
        );

        memoryDb.roomMembers = [...otherRoomMembers, ...freshMembers];
        if (memoryDb.rooms[roomId]) {
          memoryDb.rooms[roomId].participantCount = freshMembers.filter(
            (m) => m.status === 'joined',
          ).length;
        }
        changed = true;
      }

      if (sessionRes.data) {
        const sRow = sessionRes.data as {
          id: string;
          room_id: string;
          host_id: string;
          phase: SharedRoomSessionRecord['phase'];
          previous_active_phase?: SharedRoomSessionRecord['previousActivePhase'];
          cycle_number: number;
          phase_started_at?: string | null;
          phase_ends_at?: string | null;
          remaining_ms_when_paused?: number | null;
          focus_duration_minutes: number;
          break_duration_minutes: number;
          status: SharedRoomSessionRecord['status'];
          version: number;
          updated_at: string;
        };
        memoryDb.roomSessions[roomId] = {
          id: sRow.id,
          roomId: sRow.room_id,
          hostId: sRow.host_id,
          phase: sRow.phase,
          previousActivePhase: sRow.previous_active_phase ?? null,
          cycleNumber: sRow.cycle_number,
          phaseStartedAt: sRow.phase_started_at ?? null,
          phaseEndsAt: sRow.phase_ends_at ?? null,
          remainingMsWhenPaused: sRow.remaining_ms_when_paused ?? null,
          focusDurationMinutes: sRow.focus_duration_minutes,
          breakDurationMinutes: sRow.break_duration_minutes,
          status: sRow.status,
          version: sRow.version,
          updatedAt: sRow.updated_at,
        };
        changed = true;
      }

      const msgs = (messagesRes.data ?? []) as Array<{
        id: string;
        room_id: string;
        sender_id: string;
        content: string;
        is_edited?: boolean;
        edited_at?: string | null;
        is_deleted?: boolean;
        deleted_by?: string | null;
        deletion_reason?: string | null;
        created_at: string;
      }>;
      if (!messagesRes.error && Array.isArray(messagesRes.data)) {
        const otherMsgs = memoryDb.roomMessages.filter(
          (m) => m.containerId !== roomId || m.containerType !== 'room',
        );
        const mappedMsgs: CommunityChatMessage[] = msgs.map((row) => {
          const prof = memoryDb.profiles[row.sender_id];
          const member = memoryDb.roomMembers.find(
            (m) => m.roomId === roomId && m.userId === row.sender_id,
          );
          return {
            id: row.id,
            containerId: row.room_id,
            containerType: 'room',
            senderId: row.sender_id,
            senderDisplayName:
              member?.displayName || prof?.displayName || 'Learner',
            senderAvatarId: member?.avatarId ?? prof?.avatarId ?? null,
            senderAvatarConfig: member?.avatarConfig ?? prof?.avatarConfig ?? null,
            content: row.content,
            isEdited: Boolean(row.is_edited),
            editedAt: row.edited_at ?? null,
            isDeleted: Boolean(row.is_deleted),
            deletedBy: row.deleted_by ?? null,
            deletionReason: row.deletion_reason ?? null,
            createdAt: row.created_at,
          };
        });
        memoryDb.roomMessages = [...otherMsgs, ...mappedMsgs];
        changed = true;
      }

      if (changed) {
        saveDb();
      }
      return changed;
    } catch {
      return false;
    }
  },

  // ---------------------------------------------------------------------------
  // 1. Community Profile & Privacy-Safe Discovery
  // ---------------------------------------------------------------------------
  getOrCreateProfile(
    userId: string,
    defaultDisplayName: string = 'Student',
  ): CommunityProfile {
    ensureDbMatchesActiveNamespace();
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
    syncCommunityProfileToSupabase(created);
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
    syncCommunityProfileToSupabase(updated);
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
      id: isCommunityUuid(senderId) ? generateCommunityUuid() : makeId('freq'),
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
    // Local-only helper: confirmed send performs exactly one awaited server write.
    // Sending here as well caused duplicate upserts and a subsequent RLS denial.
    return { ...record };
  },

  async sendFriendRequestConfirmed(params: {
    senderId: string;
    recipientId: string;
    message?: string | null;
  }): Promise<{ ok: boolean; record?: FriendRequestRecord; error?: string }> {
    try {
      const record = this.sendFriendRequest(params);
      const remote = await persistFriendRequestToSupabase(record);
      if (!remote.ok) {
        // Roll back local optimistic entry so UI never claims success when server rejected
        memoryDb.friendRequests = memoryDb.friendRequests.filter((r) => r.id !== record.id);
        saveDb();
        return { ok: false, error: remote.error ?? 'Failed to send friend request.' };
      }
      return { ok: true, record };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to send friend request.',
      };
    }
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
    void persistFriendRequestResponseToSupabase(req, params.decision);
    return { ...req };
  },

  async respondToFriendRequestConfirmed(params: {
    requestId: string;
    actorUserId: string;
    decision: 'accept' | 'decline';
  }): Promise<{ ok: boolean; record?: FriendRequestRecord; error?: string }> {
    try {
      const record = this.respondToFriendRequest(params);
      const remote = await persistFriendRequestResponseToSupabase(record, params.decision);
      if (!remote.ok) {
        return { ok: false, error: remote.error ?? 'Failed to update friend request.' };
      }
      return { ok: true, record };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to respond to friend request.',
      };
    }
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
    void persistFriendRequestToSupabase(req);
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
          friendDisplayName:
            friendProfile.displayName && !['student', 'learner'].includes(friendProfile.displayName.trim().toLowerCase())
              ? friendProfile.displayName
              : f.friendDisplayName || 'Learner',
          friendStudentId: f.friendStudentId,
          friendIsOnline: f.friendIsOnline,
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
    syncFriendshipDeleteToSupabase(userId, friendUserId);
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
        void persistFriendRequestToSupabase(req);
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
        syncCircleInvitationToSupabase(inv);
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
    syncBlockToSupabase(record);
    return { ...record };
  },

  unblockUser(blockerId: string, blockedId: string): void {
    memoryDb.blocks = memoryDb.blocks.filter(
      (b) => !(b.blockerId === blockerId && b.blockedId === blockedId),
    );
    saveDb();
    syncUnblockToSupabase(blockerId, blockedId);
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
    const circleId = isCommunityUuid(ownerId)
      ? generateCommunityUuid()
      : makeId('circle');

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

    const ownerMember: StudyCircleMemberRecord = {
      circleId,
      userId: ownerId,
      displayName: ownerProfile.displayName,
      role: 'owner',
      status: 'active',
      shareGoalContributions: true,
      joinedAt: now,
      updatedAt: now,
    };

    memoryDb.circles[circleId] = circle;
    memoryDb.circleMembers.push(ownerMember);

    saveDb();
    syncCircleToSupabase(circle, ownerMember);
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
    syncCircleMemberToSupabase(record);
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
      id: isCommunityUuid(params.userId) ? generateCommunityUuid() : makeId('cjoin'),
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
    syncCircleJoinRequestToSupabase(record);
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
      const approvedMember: StudyCircleMemberRecord = {
        circleId: req.circleId,
        userId: req.requesterId,
        displayName: requesterProfile.displayName,
        role: 'member',
        status: 'active',
        shareGoalContributions: true,
        joinedAt: now,
        updatedAt: now,
      };
      memoryDb.circleMembers.push(approvedMember);
      recomputeCircleMemberCount(req.circleId);
      syncCircleMemberToSupabase(approvedMember);
    }

    saveDb();
    syncCircleJoinRequestToSupabase(req);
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
      id: isCommunityUuid(params.inviterId) ? generateCommunityUuid() : makeId('cinv'),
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
    syncCircleInvitationToSupabase(record);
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
      const acceptedMember: StudyCircleMemberRecord = {
        circleId: inv.circleId,
        userId: params.actorUserId,
        displayName: profile.displayName,
        role: 'member',
        status: 'active',
        shareGoalContributions: true,
        joinedAt: now,
        updatedAt: now,
      };
      memoryDb.circleMembers.push(acceptedMember);
      recomputeCircleMemberCount(inv.circleId);
      syncCircleMemberToSupabase(acceptedMember);
    }
    syncCircleInvitationToSupabase(inv);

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
      id: isCommunityUuid(params.actorUserId) ? generateCommunityUuid() : makeId('cgoal'),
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
    syncCircleGoalToSupabase(goal);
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
    syncCircleGoalToSupabase(goal);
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
      id: isCommunityUuid(params.senderId) ? generateCommunityUuid() : makeId('cmsg'),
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
    syncCircleMessageToSupabase(msg);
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
    // Use RFC-4122 UUID for authenticated Supabase users so study_rooms.id (UUID) accepts it
    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const roomId = isCommunityUuid(hostId)
      ? generateCommunityUuid()
      : `room_${randomSuffix}`;

    const finalVisibility =
      validated.visibility ??
      (validated.roomType === 'private' ? 'private' : 'public');

    const hostLevel = hostProfile.level ?? 1;
    const hostTotalXp = hostProfile.totalXp ?? 0;
    const hostTodayMinutes = hostProfile.todayStudyMinutes ?? 0;

    const room: StudyRoomRecord = {
      id: roomId,
      hostId,
      hostDisplayName: hostProfile.displayName,
      hostAvatarId: hostProfile.avatarId ?? null,
      hostAvatarConfig: hostProfile.avatarConfig ?? null,
      hostLevel,
      hostTotalXp,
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
      id: isCommunityUuid(hostId) ? generateCommunityUuid() : makeId('rsess'),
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
      avatarId: hostProfile.avatarId ?? null,
      avatarConfig: hostProfile.avatarConfig ?? null,
      role: 'host',
      status: 'joined',
      personalStudyGoal: null,
      activeSubjectId: null,
      activeSubjectName: null,
      todayStudyMinutes: hostTodayMinutes,
      userLevel: hostLevel,
      userTotalXp: hostTotalXp,
      joinedAt: now,
      leftAt: null,
      updatedAt: now,
    });

    saveDb();
    syncRoomCreateToSupabase(room, session);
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
    syncRoomUpdateToSupabase(room);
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
    syncRoomDeleteToSupabase(roomId);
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

  async inviteToRoomConfirmed(params: {
    inviterId: string;
    roomId: string;
    inviteeId: string;
  }): Promise<StudyRoomInvitationRecord> {
    const supabase = getSupabaseClient();
    if (!supabase || !isCommunityUuid(params.inviterId) ||
        !isCommunityUuid(params.roomId) || !isCommunityUuid(params.inviteeId)) {
      return this.inviteToRoom(params);
    }
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data, error } = await rpc('send_study_room_invitation', {
      p_room_id: params.roomId,
      p_invitee_id: params.inviteeId,
    });
    if (error) throw new Error(error.message || 'Could not deliver room invitation');
    const row = data as Record<string, unknown> | null;
    if (!row?.id) throw new Error('Room invitation was not confirmed by the server');
    const inv: StudyRoomInvitationRecord = {
      id: String(row.id),
      roomId: String(row.room_id),
      roomName: String(row.room_name ?? 'Study Room'),
      inviterId: String(row.inviter_id),
      inviterDisplayName: String(row.inviter_display_name ?? 'Learner'),
      inviteeId: String(row.invitee_id),
      inviteeDisplayName: String(row.invitee_display_name ?? 'Learner'),
      status: 'pending',
      createdAt: String(row.created_at),
      respondedAt: null,
    };
    memoryDb.roomInvitations = memoryDb.roomInvitations.filter(
      (item) => !(item.roomId === inv.roomId && item.inviteeId === inv.inviteeId && item.status === 'pending'),
    );
    memoryDb.roomInvitations.unshift(inv);
    saveDb();
    return inv;
  },

  async respondToRoomInvitationConfirmed(params: {
    actorUserId: string;
    invitationId: string;
    decision: 'accept' | 'decline';
  }): Promise<StudyRoomInvitationRecord> {
    const supabase = getSupabaseClient();
    if (!supabase || !isCommunityUuid(params.actorUserId) ||
        !isCommunityUuid(params.invitationId)) {
      return this.respondToRoomInvitation(params);
    }
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data, error } = await rpc('respond_study_room_invitation', {
      p_invitation_id: params.invitationId,
      p_decision: params.decision,
    });
    if (error) throw new Error(error.message || 'Could not respond to room invitation');
    const row = data as Record<string, unknown> | null;
    if (!row?.id) throw new Error('Room invitation response was not confirmed');
    const inv: StudyRoomInvitationRecord = {
      id: String(row.id), roomId: String(row.room_id),
      roomName: String(row.room_name ?? 'Study Room'),
      inviterId: String(row.inviter_id),
      inviterDisplayName: String(row.inviter_display_name ?? 'Learner'),
      inviteeId: String(row.invitee_id),
      inviteeDisplayName: String(row.invitee_display_name ?? 'Learner'),
      status: params.decision === 'accept' ? 'accepted' : 'declined',
      createdAt: String(row.created_at), respondedAt: String(row.responded_at ?? new Date().toISOString()),
    };
    memoryDb.roomInvitations = memoryDb.roomInvitations.filter((item) => item.id !== inv.id);
    memoryDb.roomInvitations.unshift(inv);
    saveDb();
    if (params.decision === 'accept') {
      await this.syncStudyRoomsFromSupabase(params.actorUserId);
      this.joinRoom({ userId: params.actorUserId, roomId: inv.roomId });
    }
    return inv;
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

  async cancelRoomInvitationConfirmed(params: {
    actorUserId: string;
    invitationId: string;
  }): Promise<StudyRoomInvitationRecord> {
    const supabase = getSupabaseClient();
    if (!supabase || !isCommunityUuid(params.actorUserId) ||
        !isCommunityUuid(params.invitationId)) {
      return this.cancelRoomInvitation(params);
    }
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string, args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data, error } = await rpc('cancel_study_room_invitation', {
      p_invitation_id: params.invitationId,
    });
    if (error) throw new Error(error.message || 'Could not cancel Study Room invitation');
    const row = data as Record<string, unknown> | null;
    if (!row?.id) throw new Error('Invitation cancellation was not confirmed');
    const inv: StudyRoomInvitationRecord = {
      id: String(row.id), roomId: String(row.room_id),
      roomName: String(row.room_name ?? 'Study Room'),
      inviterId: String(row.inviter_id),
      inviterDisplayName: String(row.inviter_display_name ?? 'Learner'),
      inviteeId: String(row.invitee_id),
      inviteeDisplayName: String(row.invitee_display_name ?? 'Learner'),
      status: 'cancelled', createdAt: String(row.created_at),
      respondedAt: String(row.responded_at ?? new Date().toISOString()),
    };
    memoryDb.roomInvitations = memoryDb.roomInvitations.filter((item) => item.id !== inv.id);
    memoryDb.roomInvitations.unshift(inv);
    saveDb();
    return inv;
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
      avatarId: profile.avatarId ?? null,
      avatarConfig: profile.avatarConfig ?? null,
      role,
      status: 'joined',
      personalStudyGoal: params.personalStudyGoal
        ? sanitizeCommunityText(params.personalStudyGoal)
        : null,
      todayStudyMinutes: profile.todayStudyMinutes ?? 0,
      userLevel: profile.level ?? 1,
      userTotalXp: profile.totalXp ?? 0,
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
    // Use atomic server capacity RPC when available; only fall back to direct upsert
    // if the RPC is not yet deployed (42883 / PGRST202). Never bypass server capacity/lock rejections.
    if (
      isSupabaseConfigured() &&
      isCommunityUuid(params.roomId) &&
      isCommunityUuid(params.userId)
    ) {
      const supabase = getSupabaseClient();
      if (supabase && typeof supabase.rpc === 'function') {
        void Promise.resolve(
          (
            supabase as unknown as {
              rpc: (
                fn: string,
                args: Record<string, unknown>,
              ) => Promise<{
                data?: { ok?: boolean; error?: string } | null;
                error: { code?: string; message?: string } | null;
              }>;
            }
          ).rpc('join_study_room_atomic', {
            p_room_id: params.roomId,
            p_personal_study_goal: record.personalStudyGoal,
          }),
        )
          .then(({ data, error }) => {
            if (error) {
              const code = String(error.code ?? '');
              const msg = String(error.message ?? '').toLowerCase();
              const isMissingRpc =
                code === '42883' ||
                code === 'PGRST202' ||
                msg.includes('could not find the function') ||
                msg.includes('does not exist');
              if (isMissingRpc) {
                syncRoomMembershipToSupabase(record);
              } else {
                console.warn('[communityRepository] join_study_room_atomic failed:', error);
              }
              return;
            }
            if (data && data.ok === false) {
              console.warn(
                '[communityRepository] join_study_room_atomic rejected:',
                data.error ?? 'Unknown rejection',
              );
              memoryDb.roomMembers = memoryDb.roomMembers.filter(
                (m) => !(m.roomId === params.roomId && m.userId === params.userId),
              );
              recomputeRoomParticipantCount(params.roomId);
              saveDb();
            }
          })
          .catch((err) => {
            console.warn('[communityRepository] join_study_room_atomic network error:', err);
          });
      } else {
        syncRoomMembershipToSupabase(record);
      }
    }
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
    syncRoomMembershipToSupabase(member);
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
      syncRoomUpdateToSupabase(room);
    } else if (room.status === 'scheduled') {
      room.status = 'active';
      room.updatedAt = updatedSession.updatedAt;
      syncRoomUpdateToSupabase(room);
    }

    saveDb();
    void persistRoomSessionToSupabase(updatedSession);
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
    const senderProf = memoryDb.profiles[params.senderId];
    const msg: CommunityChatMessage = {
      id: isCommunityUuid(params.senderId) ? generateCommunityUuid() : makeId('rmsg'),
      containerId: params.roomId,
      containerType: 'room',
      senderId: params.senderId,
      senderDisplayName: member.displayName,
      senderAvatarId: member.avatarId ?? senderProf?.avatarId ?? null,
      senderAvatarConfig: member.avatarConfig ?? senderProf?.avatarConfig ?? null,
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
    void persistRoomMessageToSupabase(msg);
    return { ...msg };
  },

  async sendRoomMessageConfirmed(params: {
    senderId: string;
    roomId: string;
    content: string;
  }): Promise<{ ok: boolean; message?: CommunityChatMessage; error?: string }> {
    try {
      const message = this.sendRoomMessage(params);
      const remote = await persistRoomMessageToSupabase(message);
      if (!remote.ok) {
        memoryDb.roomMessages = memoryDb.roomMessages.filter((m) => m.id !== message.id);
        saveDb();
        return { ok: false, error: remote.error ?? 'Failed to deliver room message.' };
      }
      return { ok: true, message };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to send message.',
      };
    }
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
      id: isCommunityUuid(reporterId) ? generateCommunityUuid() : makeId('rep'),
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
    syncReportToSupabase(report);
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
