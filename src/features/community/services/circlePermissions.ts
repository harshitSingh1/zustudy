import type {
  StudyCirclePermissions,
  StudyCircleRole,
} from '../types/community';

export function getCirclePermissionsForRole(
  role: StudyCircleRole | null,
): StudyCirclePermissions {
  switch (role) {
    case 'owner':
      return {
        canEditCircleDetails: true,
        canInviteMembers: true,
        canApproveJoinRequests: true,
        canRemoveMembers: true,
        canManageModerators: true,
        canDeleteCircle: true,
        canSendMessages: true,
        canManageGroupGoals: true,
      };
    case 'admin':
      return {
        canEditCircleDetails: true,
        canInviteMembers: true,
        canApproveJoinRequests: true,
        canRemoveMembers: true,
        canManageModerators: false,
        canDeleteCircle: false,
        canSendMessages: true,
        canManageGroupGoals: true,
      };
    case 'moderator':
      return {
        canEditCircleDetails: false,
        canInviteMembers: false,
        canApproveJoinRequests: true,
        canRemoveMembers: true,
        canManageModerators: false,
        canDeleteCircle: false,
        canSendMessages: true,
        canManageGroupGoals: false,
      };
    case 'member':
      return {
        canEditCircleDetails: false,
        canInviteMembers: false,
        canApproveJoinRequests: false,
        canRemoveMembers: false,
        canManageModerators: false,
        canDeleteCircle: false,
        canSendMessages: true,
        canManageGroupGoals: false,
      };
    default:
      return {
        canEditCircleDetails: false,
        canInviteMembers: false,
        canApproveJoinRequests: false,
        canRemoveMembers: false,
        canManageModerators: false,
        canDeleteCircle: false,
        canSendMessages: false,
        canManageGroupGoals: false,
      };
  }
}

const ROLE_RANK: Record<StudyCircleRole, number> = {
  owner: 4,
  admin: 3,
  moderator: 2,
  member: 1,
};

export function canActorManageTargetRole(
  actorRole: StudyCircleRole | null,
  targetRole: StudyCircleRole,
): boolean {
  if (!actorRole) return false;
  if (actorRole === 'owner') {
    return targetRole !== 'owner';
  }
  if (actorRole === 'admin') {
    return ROLE_RANK[targetRole] < ROLE_RANK.admin;
  }
  if (actorRole === 'moderator') {
    return targetRole === 'member';
  }
  return false;
}

export function canActorAssignCircleRole(
  actorRole: StudyCircleRole | null,
  nextRole: StudyCircleRole,
): boolean {
  if (!actorRole) return false;
  if (nextRole === 'owner') {
    // Ownership changes require explicit transferOwnership
    return false;
  }
  if (actorRole === 'owner') {
    return true;
  }
  if (actorRole === 'admin') {
    return nextRole === 'moderator' || nextRole === 'member';
  }
  return false;
}

export function assertOwnerCanLeaveCircle(params: {
  actorRole: StudyCircleRole;
  activeMemberCount: number;
}): void {
  if (params.actorRole === 'owner' && params.activeMemberCount > 1) {
    throw new Error(
      'Circle owners must transfer ownership to another active member before leaving, or archive the circle.',
    );
  }
}
