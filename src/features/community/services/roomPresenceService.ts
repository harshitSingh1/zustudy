import { getSupabaseClient } from '@/lib/supabase/client';
import type {
  RoomParticipantPresence,
  StudyRoomMemberRole,
} from '@/features/community/types/community';

export const PRESENCE_TTL_MS = 60_000;

/**
 * The server records the current authenticated participant's activity and
 * retires timed-out members who previously sent a heartbeat.
 * Call only while a room is actually being viewed.
 */
export async function touchStudyRoomMembership(
  roomId: string,
): Promise<{ ok: boolean; expiredCount: number }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, expiredCount: 0 };
  const rpc = client.rpc.bind(client) as unknown as (
    functionName: string,
    args: Record<string, unknown>,
  ) => Promise<{
    data: { ok?: boolean; expired_count?: number } | null;
    error: { message?: string; code?: string } | null;
  }>;
  const { data, error } = await rpc('touch_study_room_membership', {
    p_room_id: roomId,
  });
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') {
      return { ok: false, expiredCount: 0 };
    }
    throw new Error(error.message || 'Unable to update Study Room presence.');
  }
  return {
    ok: data?.ok === true,
    expiredCount: Math.max(0, Number(data?.expired_count ?? 0)),
  };
} // 60 seconds before heartbeat is considered stale

export type RealtimeChannelConnectionState =
  | 'live_connected'
  | 'reconnecting'
  | 'offline_stale'
  | 'backend_unavailable';

interface ActiveRoomChannelEntry {
  roomId: string;
  unsubscribe: () => void;
  participants: Map<string, RoomParticipantPresence>;
}

const activeChannels = new Map<string, ActiveRoomChannelEntry>();

/**
 * Filters out stale presence records whose `lastHeartbeatAt` is older than `PRESENCE_TTL_MS`.
 */
export function filterActiveParticipantPresence(
  entries: RoomParticipantPresence[],
  nowMs: number = Date.now(),
): RoomParticipantPresence[] {
  return entries
    .map((entry) => {
      const heartbeatMs = new Date(entry.lastHeartbeatAt).getTime();
      const isStale =
        Number.isNaN(heartbeatMs) || nowMs - heartbeatMs > PRESENCE_TTL_MS;
      return {
        ...entry,
        isStale,
      };
    })
    .filter((entry) => !entry.isStale);
}

/**
 * Builds a privacy-safe presence payload.
 * - Never includes email addresses, IP addresses, device fingerprints, or private study hours.
 * - Returns `null` if the user has disabled `showOnlinePresence`.
 */
export function buildSafePresencePayload(params: {
  userId: string;
  displayName: string;
  role: StudyRoomMemberRole;
  personalStudyGoal?: string | null;
  showOnlinePresence: boolean;
  nowMs?: number;
}): RoomParticipantPresence | null {
  if (!params.showOnlinePresence) {
    return null;
  }

  return {
    userId: params.userId,
    displayName: params.displayName.trim() || 'Student',
    role: params.role,
    personalStudyGoal: params.personalStudyGoal ?? null,
    lastHeartbeatAt: new Date(params.nowMs ?? Date.now()).toISOString(),
    isStale: false,
  };
}

/**
 * Subscribes to a specific collaborative focus room's Realtime channel.
 * - Deduplicates subscriptions per `roomId`.
 * - Cleans up cleanly on navigation/unmount.
 * - Reports honest connection state (`backend_unavailable` or `offline_stale` when not connected).
 */
export function subscribeToStudyRoomRealtime(params: {
  roomId: string;
  currentUserPresence: RoomParticipantPresence | null;
  onSessionUpdated?: () => void;
  onMembersUpdated?: () => void;
  onMessageReceived?: () => void;
  onPresenceChanged?: (participants: RoomParticipantPresence[]) => void;
  onStatusChanged?: (status: RealtimeChannelConnectionState) => void;
}): () => void {
  const { roomId } = params;

  // Clean up any existing subscription for the same roomId before re-subscribing
  const existing = activeChannels.get(roomId);
  if (existing) {
    existing.unsubscribe();
    activeChannels.delete(roomId);
  }

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  if (!isOnline) {
    params.onStatusChanged?.('offline_stale');
    return () => {};
  }

  const client = getSupabaseClient();
  const channelFactory = (
    client as unknown as {
      channel?: (
        name: string,
        opts?: Record<string, unknown>,
      ) => {
        on: (...args: unknown[]) => unknown;
        subscribe: (cb?: (status: string) => void) => unknown;
        track?: (payload: Record<string, unknown>) => Promise<void>;
        unsubscribe: () => Promise<void> | void;
      };
    } | null
  )?.channel;

  if (!client || typeof channelFactory !== 'function') {
    params.onStatusChanged?.('backend_unavailable');
    return () => {};
  }

  const participants = new Map<string, RoomParticipantPresence>();
  if (params.currentUserPresence) {
    participants.set(
      params.currentUserPresence.userId,
      params.currentUserPresence,
    );
  }

  const channelName = `zustudy_room_${roomId}`;
  const channel = channelFactory.call(client, channelName, {
    config: {
      presence: {
        key: params.currentUserPresence?.userId ?? 'guest',
      },
    },
  });

  channel.on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'study_room_sessions',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      params.onSessionUpdated?.();
    },
  );

  channel.on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'study_room_members',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      params.onMembersUpdated?.();
    },
  );

  channel.on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'study_room_messages',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      params.onMessageReceived?.();
    },
  );

  channel.subscribe((status: string) => {
    if (status === 'SUBSCRIBED') {
      params.onStatusChanged?.('live_connected');
      if (params.currentUserPresence && typeof channel.track === 'function') {
        void channel.track({
          userId: params.currentUserPresence.userId,
          displayName: params.currentUserPresence.displayName,
          role: params.currentUserPresence.role,
          personalStudyGoal: params.currentUserPresence.personalStudyGoal,
          lastHeartbeatAt: new Date().toISOString(),
        });
      }
      params.onPresenceChanged?.(
        filterActiveParticipantPresence(Array.from(participants.values())),
      );
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      params.onStatusChanged?.('reconnecting');
    }
  });

  const unsubscribe = () => {
    void channel.unsubscribe();
    activeChannels.delete(roomId);
  };

  activeChannels.set(roomId, {
    roomId,
    unsubscribe,
    participants,
  });

  return unsubscribe;
}

export function getActiveRealtimeChannelCount(): number {
  return activeChannels.size;
}

export function cleanupAllCommunityChannels(): void {
  for (const entry of activeChannels.values()) {
    try {
      entry.unsubscribe();
    } catch {
      // ignore cleanup error
    }
  }
  activeChannels.clear();
}

/**
 * Subscribes to live friend request & friendship changes for the authenticated user.
 */
export function subscribeToCommunitySocialRealtime(params: {
  userId: string;
  onSocialUpdated: () => void;
}): () => void {
  const client = getSupabaseClient();
  const channelFactory = (
    client as unknown as {
      channel?: (name: string) => {
        on: (...args: unknown[]) => unknown;
        subscribe: () => unknown;
        unsubscribe: () => Promise<void> | void;
      };
    } | null
  )?.channel;

  if (!client || typeof channelFactory !== 'function' || !params.userId) {
    return () => {};
  }

  const key = `social_${params.userId}`;
  const existing = activeChannels.get(key);
  if (existing) {
    existing.unsubscribe();
    activeChannels.delete(key);
  }

  const channel = channelFactory.call(client, `zustudy_${key}`);
  channel.on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'friend_requests',
    },
    () => params.onSocialUpdated(),
  );
  channel.on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'friendships',
    },
    () => params.onSocialUpdated(),
  );
  channel.on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'study_room_invitations',
    },
    () => params.onSocialUpdated(),
  );
  channel.subscribe();

  const unsubscribe = () => {
    void channel.unsubscribe();
    activeChannels.delete(key);
  };

  activeChannels.set(key, {
    roomId: key,
    unsubscribe,
    participants: new Map(),
  });

  return unsubscribe;
}
