import type { StudentAvatarConfig } from '@/types/domain';

export type CommunityVisibility = 'opt_out' | 'friends_only' | 'members_only';

export type FriendRequestPermission = 'everyone' | 'circle_members' | 'nobody';

export interface CommunityProfile {
  userId: string;
  displayName: string;
  avatarId: string | null;
  avatarConfig?: StudentAvatarConfig | null;
  level?: number;
  totalXp?: number;
  todayStudyMinutes?: number;
  bio: string | null;
  examInterests: string[];
  subjectInterests: string[];
  studyGoalsSummary: string | null;
  preferredLanguage: 'en' | 'hi' | 'hinglish';
  studyAvailability: string | null;
  visibility: CommunityVisibility;
  isDiscoverable: boolean;
  allowFriendRequests: FriendRequestPermission;
  showOnlinePresence: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FriendConnectionState =
  | 'none'
  | 'pending_outgoing'
  | 'pending_incoming'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'blocked';

export interface FriendRequestRecord {
  id: string;
  senderId: string;
  senderDisplayName: string;
  recipientId: string;
  recipientDisplayName: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  message: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FriendshipRecord {
  id: string;
  userAId: string;
  userBId: string;
  userADisplayName?: string;
  userBDisplayName?: string;
  friendUserId: string;
  friendDisplayName: string;
  friendStudentId?: string;
  friendIsOnline?: boolean;
  friendExamInterests: string[];
  friendSubjectInterests: string[];
  createdAt: string;
}

export interface UserBlockRecord {
  blockerId: string;
  blockedId: string;
  blockedDisplayName?: string;
  reason: string | null;
  createdAt: string;
}

export type StudyCircleVisibility = 'public' | 'private' | 'unlisted';

export type StudyCircleJoinPolicy = 'open' | 'approval_required' | 'invite_only';

export type StudyCircleRole = 'owner' | 'admin' | 'moderator' | 'member';

export interface StudyCirclePermissions {
  canEditCircleDetails: boolean;
  canInviteMembers: boolean;
  canApproveJoinRequests: boolean;
  canRemoveMembers: boolean;
  canManageModerators: boolean;
  canDeleteCircle: boolean;
  canSendMessages: boolean;
  canManageGroupGoals: boolean;
}

export interface StudyCircleRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  avatarKey: string;
  targetExam: string | null;
  subjectTags: string[];
  preferredLanguage: 'en' | 'hi' | 'hinglish';
  studyObjective: string | null;
  visibility: StudyCircleVisibility;
  joinPolicy: StudyCircleJoinPolicy;
  maxMembers: number;
  groupRules: string | null;
  weeklyStudyTargetMinutes: number | null;
  meetingSchedule: string | null;
  allowMemberInvites: boolean;
  isArchived: boolean;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudyCircleMemberRecord {
  circleId: string;
  userId: string;
  displayName: string;
  role: StudyCircleRole;
  status: 'active' | 'restricted' | 'removed';
  shareGoalContributions: boolean;
  joinedAt: string;
  updatedAt: string;
}

export interface StudyCircleInvitationRecord {
  id: string;
  circleId: string;
  circleName: string;
  inviterId: string;
  inviterDisplayName: string;
  inviteeId: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
  createdAt: string;
  respondedAt: string | null;
}

export interface StudyCircleJoinRequestRecord {
  id: string;
  circleId: string;
  requesterId: string;
  requesterDisplayName: string;
  note: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface CommunityChatMessage {
  id: string;
  containerId: string; // circleId or roomId
  containerType: 'circle' | 'room';
  senderId: string;
  senderDisplayName: string;
  senderAvatarId?: string | null;
  senderAvatarConfig?: StudentAvatarConfig | null;
  content: string;
  isEdited: boolean;
  editedAt: string | null;
  isDeleted: boolean;
  deletedBy: string | null;
  deletionReason: string | null;
  createdAt: string;
}

export interface StudyCircleGoalRecord {
  id: string;
  circleId: string;
  createdBy: string;
  title: string;
  description: string | null;
  unit: 'sessions' | 'minutes' | 'questions' | 'topics' | 'days';
  targetValue: number;
  currentValue: number;
  deadlineDate: string | null;
  status: 'active' | 'completed' | 'archived';
  memberContributions: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export type StudyRoomType = 'public' | 'private' | 'circle' | 'scheduled';

export type StudyRoomAccessPolicy = 'open' | 'invite_only' | 'circle_members';

export type StudyRoomMemberRole = 'host' | 'moderator' | 'participant';

export interface StudyRoomRecord {
  id: string;
  hostId: string;
  hostDisplayName: string;
  hostAvatarId?: string | null;
  hostAvatarConfig?: StudentAvatarConfig | null;
  hostLevel?: number;
  hostTotalXp?: number;
  circleId: string | null;
  name: string;
  description: string;
  subjectOrExam: string | null;
  roomType: StudyRoomType;
  visibility: 'public' | 'private';
  accessPolicy: StudyRoomAccessPolicy;
  maxParticipants: number;
  sessionDurationMinutes: number;
  focusDurationMinutes: number;
  breakDurationMinutes: number;
  scheduledStartAt: string | null;
  roomRules: string | null;
  isLocked: boolean;
  isOfficialAdmin?: boolean;
  chatEnabled: boolean;
  status: 'scheduled' | 'active' | 'ended' | 'archived';
  participantCount: number;
  popularityScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudyRoomMemberRecord {
  roomId: string;
  userId: string;
  displayName: string;
  avatarId?: string | null;
  avatarConfig?: StudentAvatarConfig | null;
  role: StudyRoomMemberRole;
  status: 'joined' | 'left' | 'removed';
  personalStudyGoal: string | null;
  activeSubjectId?: string | null;
  activeSubjectName?: string | null;
  todayStudyMinutes?: number;
  userLevel?: number;
  userTotalXp?: number;
  joinedAt: string;
  leftAt: string | null;
  updatedAt: string;
}

export interface StudyRoomInvitationRecord {
  id: string;
  roomId: string;
  roomName: string;
  inviterId: string;
  inviterDisplayName: string;
  inviteeId: string;
  inviteeDisplayName?: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
  createdAt: string;
  respondedAt: string | null;
}

export interface RoomStudyRecord {
  id: string;
  roomId: string;
  roomName: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  localDate: string; // YYYY-MM-DD
}

export interface CommunityOverviewMetrics {
  createdRoomsCount: number;
  joinedRoomsCount: number;
  totalRoomStudyMinutes: number;
  distinctRoomSubjectsCount: number;
}

export type SharedRoomPhase =
  | 'idle'
  | 'focus'
  | 'break'
  | 'paused'
  | 'completed';

export interface SharedRoomSessionRecord {
  id: string;
  roomId: string;
  hostId: string;
  phase: SharedRoomPhase;
  previousActivePhase: 'focus' | 'break' | null;
  cycleNumber: number;
  phaseStartedAt: string | null;
  phaseEndsAt: string | null;
  remainingMsWhenPaused: number | null;
  focusDurationMinutes: number;
  breakDurationMinutes: number;
  status: 'idle' | 'running' | 'paused' | 'completed';
  version: number;
  updatedAt: string;
}

export interface SharedRoomTimerSnapshot {
  phase: SharedRoomPhase;
  status: 'idle' | 'running' | 'paused' | 'completed';
  cycleNumber: number;
  remainingMs: number;
  totalPhaseMs: number;
  progressPercent: number;
  formattedCountdown: string;
  isExpired: boolean;
}

export interface RoomParticipantPresence {
  userId: string;
  displayName: string;
  role: StudyRoomMemberRole;
  personalStudyGoal: string | null;
  lastHeartbeatAt: string;
  isStale: boolean;
}

export type CommunityReportTargetType =
  | 'profile'
  | 'circle'
  | 'message'
  | 'room'
  | 'participant';

export type CommunityReportReason =
  | 'spam'
  | 'harassment'
  | 'inappropriate_content'
  | 'impersonation'
  | 'suspicious_activity'
  | 'other';

export interface CommunityReportRecord {
  id: string;
  reporterId: string;
  targetType: CommunityReportTargetType;
  targetId: string;
  reason: CommunityReportReason;
  description: string | null;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  reviewedBy: string | null;
  moderatorNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface CommunityModerationActionRecord {
  id: string;
  actorId: string;
  targetType: CommunityReportTargetType | 'report';
  targetId: string;
  actionType:
    | 'hide_message'
    | 'remove_member'
    | 'restrict_member'
    | 'lock_room'
    | 'resolve_report'
    | 'dismiss_report';
  reason: string | null;
  createdAt: string;
}
