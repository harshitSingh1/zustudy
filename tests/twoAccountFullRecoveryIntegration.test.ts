import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALLOWLISTED_ADMIN_EMAILS,
  isAllowlistedAdminEmail,
  verifyAdminStatus,
} from '@/services/admin/adminAuthService';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useLeagueStore } from '@/store/useLeagueStore';
import { leagueRepository } from '@/services/league/leagueRepository';
import { communityRepository } from '@/features/community/repositories/communityRepository';
import { useCommunityStore } from '@/features/community/stores/useCommunityStore';
import { createLocalIqArenaRepository } from '@/services/repositories/local/localIqArenaRepository';
import {
  createVersionedStore,
  setActiveStorageUserNamespace,
} from '@/services/storage/versionedStore';
import {
  applyUserStorageNamespaceAndSyncReset,
  resetAllStudentStoresForIdentityTransition,
} from '@/services/storage/userSessionReset';
import {
  exportUnreconciledLocalDiagnostics,
  reconcileLocalStudentDataToSupabase,
  resetReconciliationTrackerForTesting,
} from '@/services/sync/localToRemoteReconciler';
import { recordedSessionsStore } from '@/services/repositories';
import { createDefaultAvatarConfig } from '@/services/gamification/rewardEngine';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';
import type { IqArenaPersonalBestRecord } from '@/types/iqArena';
import type { RecordedStudySession } from '@/types/domain';
import * as supabaseClientModule from '@/lib/supabase/client';

const ACCOUNT_A_ID = 'a4f8892c-0218-4bef-bbb1-431f963fbbdc'; // Authorized admin / Student A (Harshit Singh)
const ACCOUNT_A_EMAIL = 'sharshitsingh007@gmail.com';
const ACCOUNT_B_ID = '555ad668-c421-4987-a51d-5dd5b240c46a'; // Standard student B (harsh — revoked admin)
const ACCOUNT_B_EMAIL = 'harsh.student@gmail.com';

interface SimulatedRemoteDb {
  profiles: Map<string, Record<string, unknown>>;
  gamificationProfiles: Map<string, Record<string, unknown>>;
  xpTransactions: Map<string, Record<string, unknown>>;
  studySessions: Map<string, Record<string, unknown>>;
  iqPersonalBests: Map<string, Record<string, unknown>>;
  leagueProfiles: Map<string, Record<string, unknown>>;
  leagueSeasons: Map<string, Record<string, unknown>>;
  leagueParticipations: Map<string, Record<string, unknown>>;
  leagueMatches: Map<string, Record<string, unknown>>;
  matchmakingQueue: Map<string, Record<string, unknown>>;
  studyRooms: Map<string, Record<string, unknown>>;
  studyRoomMembers: Map<string, Record<string, unknown>>;
  studyRoomSessions: Map<string, Record<string, unknown>>;
  studyRoomMessages: Map<string, Record<string, unknown>>;
  friendRequests: Map<string, Record<string, unknown>>;
  friendships: Map<string, Record<string, unknown>>;
  adminRoles: Map<string, { user_id: string; role: string }>;
}

function createSimulatedRemoteDb(): SimulatedRemoteDb {
  const db: SimulatedRemoteDb = {
    profiles: new Map(),
    gamificationProfiles: new Map(),
    xpTransactions: new Map(),
    studySessions: new Map(),
    iqPersonalBests: new Map(),
    leagueProfiles: new Map(),
    leagueSeasons: new Map(),
    leagueParticipations: new Map(),
    leagueMatches: new Map(),
    matchmakingQueue: new Map(),
    studyRooms: new Map(),
    studyRoomMembers: new Map(),
    studyRoomSessions: new Map(),
    studyRoomMessages: new Map(),
    friendRequests: new Map(),
    friendships: new Map(),
    adminRoles: new Map([
      [ACCOUNT_A_ID, { user_id: ACCOUNT_A_ID, role: 'super_admin' }],
    ]),
  };

  const avatarA = { ...createDefaultAvatarConfig(), outfitColor: '#0ea5e9', badgeStyle: 'crown' };
  const avatarB = { ...createDefaultAvatarConfig(), outfitColor: '#10b981', badgeStyle: 'star' };

  db.profiles.set(ACCOUNT_A_ID, {
    id: ACCOUNT_A_ID,
    display_name: 'Harshit Singh',
    email: ACCOUNT_A_EMAIL,
    avatar_id: 'avatar_cyan',
    level: 8,
    total_xp: 2150,
    today_study_minutes: 95,
  });
  db.profiles.set(ACCOUNT_B_ID, {
    id: ACCOUNT_B_ID,
    display_name: 'Harsh Learner',
    email: ACCOUNT_B_EMAIL,
    avatar_id: 'avatar_emerald',
    level: 3,
    total_xp: 480,
    today_study_minutes: 40,
  });

  db.gamificationProfiles.set(ACCOUNT_A_ID, {
    user_id: ACCOUNT_A_ID,
    personalization: { avatar: avatarA, displayName: 'Harshit Singh' },
    unlocked_achievements: ['first_session', 'streak_7'],
    unlocked_rewards: ['crown'],
  });
  db.gamificationProfiles.set(ACCOUNT_B_ID, {
    user_id: ACCOUNT_B_ID,
    personalization: { avatar: avatarB, displayName: 'Harsh Learner' },
    unlocked_achievements: ['first_session'],
    unlocked_rewards: [],
  });

  return db;
}

function createMultiUserSupabaseSimulator(
  db: SimulatedRemoteDb,
  getActor: () => { id: string; email: string } | null,
  getServerNowMs: () => number,
) {
  function getTableMap(table: string): Map<string, Record<string, unknown>> {
    switch (table) {
      case 'profiles':
        return db.profiles;
      case 'gamification_profiles':
        return db.gamificationProfiles;
      case 'xp_transactions':
        return db.xpTransactions;
      case 'study_sessions':
        return db.studySessions;
      case 'iq_arena_personal_bests':
        return db.iqPersonalBests;
      case 'league_profiles':
        return db.leagueProfiles;
      case 'league_seasons':
        return db.leagueSeasons;
      case 'league_participations':
        return db.leagueParticipations;
      case 'league_matches':
        return db.leagueMatches;
      case 'matchmaking_queue':
        return db.matchmakingQueue;
      case 'study_rooms':
        return db.studyRooms;
      case 'study_room_members':
        return db.studyRoomMembers;
      case 'study_room_sessions':
        return db.studyRoomSessions;
      case 'study_room_messages':
        return db.studyRoomMessages;
      case 'friend_requests':
        return db.friendRequests;
      case 'friendships':
        return db.friendships;
      case 'admin_roles':
        return db.adminRoles as unknown as Map<string, Record<string, unknown>>;
      default:
        return new Map();
    }
  }

  function rowKeyForTable(table: string, row: Record<string, unknown>): string {
    if (table === 'league_profiles' || table === 'gamification_profiles') {
      return String(row.user_id ?? row.id);
    }
    if (table === 'iq_arena_personal_bests') {
      return `${row.user_id}::${row.game_key}::${row.mode_key}::${row.configuration_key}`;
    }
    if (table === 'study_room_members') {
      return `${row.room_id}::${row.user_id}`;
    }
    if (table === 'study_room_sessions') {
      return String(row.room_id ?? row.id);
    }
    if (table === 'league_participations') {
      return `${row.season_id}::${row.user_id}`;
    }
    if (table === 'xp_transactions') {
      return String(row.event_id ?? row.id);
    }
    return String(row.id ?? `${Date.now()}_${Math.random()}`);
  }

  function buildQueryBuilder(table: string) {
    const map = getTableMap(table);
    const eqFilters: Array<[string, unknown]> = [];
    let orExpr: string | null = null;
    let isMaybeSingle = false;
    let pendingMutation: (() => { data: unknown; error: unknown }) | null = null;

    const execute = (): { data: unknown; error: unknown } => {
      if (pendingMutation) {
        return pendingMutation();
      }
      let rows = Array.from(map.values());
      for (const [col, val] of eqFilters) {
        rows = rows.filter((r) => r[col] === val);
      }
      if (orExpr) {
        const parts = orExpr.split(',').map((p) => p.trim());
        rows = rows.filter((r) =>
          parts.some((clause) => {
            const m = clause.match(/^([^.]+)\.eq\.(.+)$/);
            if (!m) return false;
            return String(r[m[1]] ?? '') === m[2];
          }),
        );
      }
      if (isMaybeSingle) {
        return { data: rows[0] ?? null, error: null };
      }
      return { data: rows, error: null };
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        eqFilters.push([col, val]);
        return builder;
      },
      neq: () => builder,
      in: () => builder,
      or: (expr: string) => {
        orExpr = expr;
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      maybeSingle: () => {
        isMaybeSingle = true;
        return Promise.resolve(execute());
      },
      single: () => {
        isMaybeSingle = true;
        return Promise.resolve(execute());
      },
      upsert: (payload: Record<string, unknown> | Array<Record<string, unknown>>) => {
        pendingMutation = () => {
          const items = Array.isArray(payload) ? payload : [payload];
          for (const item of items) {
            const key = rowKeyForTable(table, item);
            const prev = map.get(key) ?? {};
            map.set(key, { ...prev, ...item });
          }
          return { data: Array.isArray(payload) ? items : items[0], error: null };
        };
        return builder;
      },
      insert: (payload: Record<string, unknown> | Array<Record<string, unknown>>) => {
        pendingMutation = () => {
          const items = Array.isArray(payload) ? payload : [payload];
          for (const item of items) {
            const key = rowKeyForTable(table, item);
            map.set(key, { ...item });
          }
          return { data: Array.isArray(payload) ? items : items[0], error: null };
        };
        return builder;
      },
      update: (patch: Record<string, unknown>) => {
        pendingMutation = () => {
          for (const [key, row] of map.entries()) {
            const match = eqFilters.every(([col, val]) => row[col] === val);
            if (match) {
              map.set(key, { ...row, ...patch });
            }
          }
          return { data: null, error: null };
        };
        return builder;
      },
      delete: () => {
        pendingMutation = () => {
          for (const [key, row] of Array.from(map.entries())) {
            const match = eqFilters.every(([col, val]) => row[col] === val);
            if (match) {
              map.delete(key);
            }
          }
          return { data: null, error: null };
        };
        return builder;
      },
      then: (resolve: (val: { data: unknown; error: unknown }) => unknown) =>
        Promise.resolve(execute()).then(resolve),
    };

    return builder;
  }

  return {
    auth: {
      getUser: async () => {
        const actor = getActor();
        return {
          data: {
            user: actor
              ? { id: actor.id, email: actor.email, email_confirmed_at: '2026-01-01T00:00:00Z' }
              : null,
          },
          error: null,
        };
      },
      getSession: async () => {
        const actor = getActor();
        return {
          data: {
            session: actor
              ? {
                  user: {
                    id: actor.id,
                    email: actor.email,
                    email_confirmed_at: '2026-01-01T00:00:00Z',
                  },
                }
              : null,
          },
          error: null,
        };
      },
    },
    from: (table: string) => buildQueryBuilder(table),
    rpc: async (fn: string, args: Record<string, unknown> = {}) => {
      const actor = getActor();
      const nowMs = getServerNowMs();
      const nowIso = new Date(nowMs).toISOString();

      if (fn === 'get_my_admin_role') {
        if (!actor) return { data: null, error: null };
        const roleRow = db.adminRoles.get(actor.id);
        return { data: roleRow?.role ?? null, error: null };
      }

      if (fn === 'is_admin') {
        if (!actor) return { data: false, error: null };
        return { data: db.adminRoles.has(actor.id), error: null };
      }

      if (fn === 'get_community_public_profiles') {
        const ids = (args.p_user_ids as string[]) ?? [];
        const result = ids
          .map((id) => {
            const prof = db.profiles.get(id);
            const gam = db.gamificationProfiles.get(id);
            if (!prof) return null;
            const personalization = (gam?.personalization ?? {}) as Record<string, unknown>;
            return {
              user_id: id,
              display_name: prof.display_name,
              avatar_id: prof.avatar_id ?? 'avatar_cyan',
              avatar_config: personalization.avatar ?? null,
              level: prof.level ?? 1,
              total_xp: prof.total_xp ?? 0,
              today_study_minutes: prof.today_study_minutes ?? 0,
            };
          })
          .filter(Boolean);
        return { data: result, error: null };
      }

      if (fn === 'get_study_room_participants_public') {
        const roomId = String(args.p_room_id ?? '');
        const members = Array.from(db.studyRoomMembers.values())
          .filter((m) => m.room_id === roomId && m.status === 'joined')
          .map((m) => {
            const uid = String(m.user_id);
            const prof = db.profiles.get(uid);
            const gam = db.gamificationProfiles.get(uid);
            const personalization = (gam?.personalization ?? {}) as Record<string, unknown>;
            return {
              room_id: roomId,
              user_id: uid,
              display_name: prof?.display_name ?? 'Learner',
              avatar_id: prof?.avatar_id ?? 'avatar_cyan',
              avatar_config: personalization.avatar ?? null,
              level: prof?.level ?? 1,
              total_xp: prof?.total_xp ?? 0,
              today_study_minutes: prof?.today_study_minutes ?? 0,
              role: m.role,
              status: m.status,
              personal_study_goal: m.personal_study_goal ?? null,
              joined_at: m.joined_at ?? nowIso,
              last_active_at: m.last_active_at ?? nowIso,
            };
          });
        return { data: members, error: null };
      }

      if (fn === 'join_study_room_atomic') {
        if (!actor) return { data: null, error: { message: 'Not authenticated' } };
        const roomId = String(args.p_room_id ?? '');
        const room = db.studyRooms.get(roomId);
        if (!room) return { data: null, error: { message: 'Room not found' } };
        const key = `${roomId}::${actor.id}`;
        db.studyRoomMembers.set(key, {
          room_id: roomId,
          user_id: actor.id,
          role: room.host_id === actor.id ? 'host' : 'participant',
          status: 'joined',
          personal_study_goal: args.p_personal_study_goal ?? null,
          joined_at: nowIso,
          last_active_at: nowIso,
        });
        return { data: { room_id: roomId, user_id: actor.id, status: 'joined' }, error: null };
      }

      if (fn === 'accept_friend_request_atomic') {
        if (!actor) return { data: null, error: { message: 'Not authenticated' } };
        const reqId = String(args.p_request_id ?? '');
        const req = db.friendRequests.get(reqId);
        if (!req || req.recipient_id !== actor.id) {
          return { data: null, error: { message: 'Friend request not found or forbidden' } };
        }
        req.status = 'accepted';
        req.responded_at = nowIso;
        req.updated_at = nowIso;
        const senderId = String(req.sender_id);
        const recipientId = String(req.recipient_id);
        const [uA, uB] = senderId < recipientId ? [senderId, recipientId] : [recipientId, senderId];
        const fId = `friendship_${uA}_${uB}`;
        db.friendships.set(fId, {
          id: fId,
          user_a_id: uA,
          user_b_id: uB,
          created_at: nowIso,
        });
        return { data: { status: 'accepted', user_a_id: uA, user_b_id: uB }, error: null };
      }

      if (fn === 'enqueue_knockout_matchmaking') {
        if (!actor) return { data: null, error: { message: 'Not authenticated' } };
        const myProfile = db.leagueProfiles.get(actor.id);
        const myRating = Number(myProfile?.rating ?? 1000);
        const qIds = (args.p_question_ids as string[]) ?? ['q1', 'q2', 'q3'];

        const waitingPeer = Array.from(db.matchmakingQueue.values()).find(
          (q) =>
            q.status === 'searching' &&
            q.user_id !== actor.id &&
            Math.abs(Number(q.rating ?? 1000) - myRating) <= 150,
        );

        const queueId = `q_${actor.id}_${nowMs}`;
        if (waitingPeer) {
          const matchId = `m_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
          const matchRow = {
            id: matchId,
            match_type: 'real',
            participant_one_id: waitingPeer.user_id,
            participant_two_id: actor.id,
            participant_one_rating_before: waitingPeer.rating,
            participant_two_rating_before: myRating,
            question_ids: qIds,
            status: 'in_progress',
            created_at: nowIso,
          };
          db.leagueMatches.set(matchId, matchRow);
          waitingPeer.status = 'matched';
          waitingPeer.match_id = matchId;
          db.matchmakingQueue.set(queueId, {
            id: queueId,
            user_id: actor.id,
            rating: myRating,
            status: 'matched',
            match_id: matchId,
            created_at: nowIso,
          });
          return {
            data: {
              status: 'matched',
              match_type: 'real',
              queue_id: queueId,
              match_id: matchId,
              elapsed_seconds: 0,
              match: matchRow,
            },
            error: null,
          };
        }

        db.matchmakingQueue.set(queueId, {
          id: queueId,
          user_id: actor.id,
          rating: myRating,
          status: 'searching',
          created_at: nowIso,
          created_at_ms: nowMs,
        });
        return {
          data: {
            status: 'searching',
            match_type: null,
            queue_id: queueId,
            elapsed_seconds: 0,
            created_at: nowIso,
          },
          error: null,
        };
      }

      if (fn === 'poll_knockout_matchmaking') {
        if (!actor) return { data: null, error: { message: 'Not authenticated' } };
        const queueId = String(args.p_queue_id ?? '');
        const entry = db.matchmakingQueue.get(queueId);
        if (!entry) return { data: { status: 'expired' }, error: null };

        if (entry.status === 'matched' && entry.match_id) {
          const matchRow = db.leagueMatches.get(String(entry.match_id)) ?? null;
          return {
            data: {
              status: 'matched',
              match_type: matchRow?.match_type ?? 'real',
              queue_id: queueId,
              match_id: entry.match_id,
              elapsed_seconds: Math.floor((nowMs - Number(entry.created_at_ms ?? nowMs)) / 1000),
              match: matchRow,
            },
            error: null,
          };
        }

        const elapsedSeconds = Math.max(
          0,
          Math.floor((nowMs - Number(entry.created_at_ms ?? nowMs)) / 1000),
        );

        // STRICT SERVER GUARD: 0-15s NEVER assigns a bot!
        if (elapsedSeconds < 15) {
          return {
            data: {
              status: 'searching',
              match_type: null,
              queue_id: queueId,
              elapsed_seconds: elapsedSeconds,
              real_only_window: true,
            },
            error: null,
          };
        }

        const matchId = `m_bot_${nowMs}`;
        const botMatch = {
          id: matchId,
          match_type: 'bot',
          participant_one_id: actor.id,
          participant_two_id: null,
          virtual_opponent_id: String(args.p_fallback_bot_id ?? 'vo-calibrated-01'),
          participant_one_rating_before: entry.rating,
          participant_two_rating_before: entry.rating,
          question_ids: args.p_question_ids ?? ['q1', 'q2'],
          status: 'in_progress',
          created_at: nowIso,
        };
        db.leagueMatches.set(matchId, botMatch);
        entry.status = 'matched';
        entry.match_id = matchId;
        return {
          data: {
            status: 'matched',
            match_type: 'bot',
            queue_id: queueId,
            match_id: matchId,
            elapsed_seconds: elapsedSeconds,
            real_only_window: false,
            match: botMatch,
          },
          error: null,
        };
      }

      if (fn === 'cancel_knockout_matchmaking') {
        const queueId = String(args.p_queue_id ?? '');
        const entry = db.matchmakingQueue.get(queueId);
        if (entry) entry.status = 'cancelled';
        return { data: { status: 'cancelled' }, error: null };
      }

      return { data: null, error: null };
    },
  };
}

function makeAuthUser(id: string, email: string, fullName: string): AuthenticatedUserSummary {
  return {
    id,
    email,
    fullName,
    avatarUrl: null,
    provider: 'google',
    emailVerified: true,
    createdAt: '2026-01-01T00:00:00Z',
    lastSignInAt: '2026-11-20T08:00:00Z',
  };
}

function makeStudySession(id: string, userId: string, title: string): RecordedStudySession {
  return {
    id,
    userId,
    localDate: '2026-11-20',
    subjectId: 'sub-math',
    subjectName: 'Mathematics',
    timerMode: 'pomodoro',
    recordingMethod: 'timer',
    status: 'completed',
    startedAt: '2026-11-20T08:00:00.000Z',
    endedAt: '2026-11-20T08:45:00.000Z',
    activeMs: 45 * 60 * 1000,
    focusedSeconds: 2700,
    pausedMs: 0,
    sessionTitle: title,
    source: 'user',
    createdAt: '2026-11-20T08:45:00.000Z',
    updatedAt: '2026-11-20T08:45:00.000Z',
  };
}

describe('Phase 13 — Full Two-Account Production Recovery Integration Suite', () => {
  let remoteDb: SimulatedRemoteDb;
  let activeActor: { id: string; email: string } | null = null;
  let serverClockMs = new Date('2026-11-20T10:00:00.000Z').getTime();

  beforeEach(() => {
    localStorage.clear();
    resetReconciliationTrackerForTesting();
    remoteDb = createSimulatedRemoteDb();
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    serverClockMs = new Date('2026-11-20T10:00:00.000Z').getTime();

    const simClient = createMultiUserSupabaseSimulator(
      remoteDb,
      () => activeActor,
      () => serverClockMs,
    );

    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(
      simClient as unknown as ReturnType<typeof supabaseClientModule.getSupabaseClient>,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setActiveStorageUserNamespace(null);
    useAdminStore.getState().resetAdminAuth();
  });

  it('Scenario 1 & 2: Two accounts share Study Room (real name/avatar/XP/chat), atomic friendships, League standings, IQ/Speed Math aggregate stats (no question history), and 1v1 Knockout real-vs-bot matchmaking rules', async () => {
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);
    useCommunityStore.getState().initializeForUser(ACCOUNT_A_ID, 'Harshit Singh');

    // 1A. IQ Arena & Speed Math Sprint aggregate persistence WITHOUT storing question history
    const iqStore = createVersionedStore<IqArenaPersonalBestRecord[]>(
      'iq_arena_personal_bests_test_v1',
      1,
      z.array(z.any()) as unknown as z.ZodType<IqArenaPersonalBestRecord[]>,
    );
    const iqRepo = createLocalIqArenaRepository(iqStore);

    const run1 = await iqRepo.evaluateAndUpsertPersonalBest(
      {
        gameKey: 'speed_math',
        modeKey: 'time_attack',
        configurationKey: 'difficulty:medium|duration:60',
        score: 420,
        streak: 12,
        accuracy: 92,
        timeMs: 58000,
      },
      ACCOUNT_A_ID,
    );
    expect(run1.isNewBest).toBe(true);
    expect(run1.record.attemptsCount).toBe(1);
    expect(run1.record.bestScore).toBe(420);

    // Second run with LOWER score must still persist incremented attemptsCount & lastScore!
    const run2 = await iqRepo.evaluateAndUpsertPersonalBest(
      {
        gameKey: 'speed_math',
        modeKey: 'time_attack',
        configurationKey: 'difficulty:medium|duration:60',
        score: 310,
        streak: 7,
        accuracy: 85,
        timeMs: 60000,
      },
      ACCOUNT_A_ID,
    );
    expect(run2.isNewBest).toBe(false);
    expect(run2.record.bestScore).toBe(420);
    expect(run2.record.attemptsCount).toBe(2);
    expect(run2.record.lastScore).toBe(310);

    // Verify remote rows stored aggregate summary ONLY and zero question history arrays
    const specificRemoteIqRow = Array.from(remoteDb.iqPersonalBests.values()).find(
      (r) => r.configuration_key === 'difficulty:medium|duration:60',
    );
    expect(specificRemoteIqRow).toBeDefined();
    expect(specificRemoteIqRow?.attempts_count).toBe(2);
    expect(specificRemoteIqRow?.last_score).toBe(310);
    expect('questions' in (specificRemoteIqRow ?? {})).toBe(false);
    expect('question_history' in (specificRemoteIqRow ?? {})).toBe(false);

    // 1B. Account A creates a public Study Room, sends a room message, and sends a friend request to Account B
    const { room } = useCommunityStore.getState().createRoom({
      name: 'UPSC Quantitative Focus Room',
      description: 'Deep 50m Pomodoro sprint',
      focusDurationMinutes: 50,
      breakDurationMinutes: 10,
      maxParticipants: 8,
      visibility: 'public',
      chatEnabled: true,
    });

    const msgRes = await useCommunityStore
      .getState()
      .sendRoomMessageConfirmed(room.id, 'Welcome everyone! Let us solve 20 quant sets.');
    expect(msgRes.ok).toBe(true);

    const freqRes = await useCommunityStore
      .getState()
      .sendFriendRequestConfirmed(ACCOUNT_B_ID, 'Let us study together!');
    expect(freqRes.ok).toBe(true);
    expect(remoteDb.friendRequests.size).toBe(1);

    // 1C. Account A initializes League Profile & syncs with Supabase
    await leagueRepository.ensureLeagueProfile({
      userId: ACCOUNT_A_ID,
      displayName: 'Harshit Singh',
    });
    await leagueRepository.syncLeagueFromSupabase(ACCOUNT_A_ID);
    expect(remoteDb.leagueProfiles.has(ACCOUNT_A_ID)).toBe(true);

    // --- SWITCH TO ACCOUNT B (clean browser/device simulation) ---
    await resetAllStudentStoresForIdentityTransition(ACCOUNT_B_ID);
    localStorage.clear();
    activeActor = { id: ACCOUNT_B_ID, email: ACCOUNT_B_EMAIL };
    applyUserStorageNamespaceAndSyncReset(ACCOUNT_B_ID);
    useCommunityStore.getState().initializeForUser(ACCOUNT_B_ID, 'Harsh Learner');

    // 2A. Account B syncs Community & Room Detail from Supabase
    await useCommunityStore.getState().syncCommunityFromSupabase();
    useCommunityStore.getState().joinRoom(room.id);
    const client = supabaseClientModule.getSupabaseClient() as unknown as {
      rpc: (fn: string, args: Record<string, unknown>) => Promise<unknown>;
    };
    await client.rpc('join_study_room_atomic', {
      p_room_id: room.id,
      p_personal_study_goal: 'Revision',
    });
    await useCommunityStore.getState().syncRoomDetail(room.id);

    const visibleRoomForB = communityRepository.getRoomById(ACCOUNT_B_ID, room.id);
    expect(visibleRoomForB).not.toBeNull();
    // Must show real Host name, NEVER "StudentHost", and real XP/level, NEVER 0 XP
    expect(visibleRoomForB?.hostDisplayName).toBe('Harshit Singh');
    expect(visibleRoomForB?.hostDisplayName).not.toContain('StudentHost');
    expect(visibleRoomForB?.hostLevel).toBe(8);
    expect(visibleRoomForB?.hostTotalXp).toBe(2150);
    expect(visibleRoomForB?.hostAvatarConfig).toBeTruthy();

    const participantsForB = communityRepository.getRoomMembers(room.id);
    const hostParticipant = participantsForB.find((m) => m.userId === ACCOUNT_A_ID);
    expect(hostParticipant?.displayName).toBe('Harshit Singh');
    expect(hostParticipant?.userTotalXp).toBe(2150);
    expect(hostParticipant?.avatarConfig).toBeTruthy();

    // Account B sees Account A's discussion message
    const msgsForB = communityRepository.listRoomMessages(ACCOUNT_B_ID, room.id);
    expect(msgsForB.some((m) => m.content.includes('solve 20 quant sets'))).toBe(true);

    // 2B. Account B sees & accepts Account A's friend request via atomic RPC
    const incomingForB = useCommunityStore.getState().incomingFriendRequests;
    expect(incomingForB).toHaveLength(1);
    const acceptRes = await useCommunityStore
      .getState()
      .respondToFriendRequestConfirmed(incomingForB[0].id, 'accept');
    expect(acceptRes.ok).toBe(true);
    expect(remoteDb.friendships.size).toBe(1);
    expect(useCommunityStore.getState().friends.length).toBeGreaterThanOrEqual(1);

    // 2C. 1v1 Knockout Matchmaking — Strict 0-15s real-only guard & 2-real-player pairing
    await leagueRepository.ensureLeagueProfile({
      userId: ACCOUNT_B_ID,
      displayName: 'Harsh Learner',
    });

    // Solo player B queues at t=0s
    const enqueueSolo = await leagueRepository.enqueueRemoteMatchmaking({
      idempotencyKey: 'solo-test-1',
      questionIds: ['q1', 'q2', 'q3'],
    });
    expect(enqueueSolo.supported).toBe(true);
    expect(enqueueSolo.status).toBe('searching');
    const soloQueueId = enqueueSolo.queueId!;

    // At t=5s, t=10s, t=14s -> MUST remain 'searching', NEVER bot!
    for (const sec of [5, 10, 14]) {
      serverClockMs = new Date('2026-11-20T10:00:00.000Z').getTime() + sec * 1000;
      const poll = await leagueRepository.pollRemoteMatchmaking({
        queueId: soloQueueId,
        questionIds: ['q1', 'q2', 'q3'],
      });
      expect(poll.status).toBe('searching');
      expect(poll.matchType).toBeNull();
      expect(poll.realOnlyWindow).toBe(true);
    }

    // At t=16s (inside 15-20s window) -> calibrated bot fallback activates
    serverClockMs = new Date('2026-11-20T10:00:00.000Z').getTime() + 16 * 1000;
    const pollBot = await leagueRepository.pollRemoteMatchmaking({
      queueId: soloQueueId,
      questionIds: ['q1', 'q2', 'q3'],
    });
    expect(pollBot.status).toBe('matched');
    expect(pollBot.matchType).toBe('bot');

    // Now test TWO REAL PLAYERS queuing simultaneously within +/-150 rating -> real match in <15s!
    serverClockMs = new Date('2026-11-20T10:05:00.000Z').getTime();
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    const enqueueA = await leagueRepository.enqueueRemoteMatchmaking({
      idempotencyKey: 'dual-a',
      questionIds: ['q10', 'q11'],
    });
    expect(enqueueA.status).toBe('searching');

    activeActor = { id: ACCOUNT_B_ID, email: ACCOUNT_B_EMAIL };
    const enqueueB = await leagueRepository.enqueueRemoteMatchmaking({
      idempotencyKey: 'dual-b',
      questionIds: ['q10', 'q11'],
    });
    expect(enqueueB.status).toBe('matched');
    expect(enqueueB.matchType).toBe('real');
    expect(enqueueB.match?.participant_one_id).toBe(ACCOUNT_A_ID);
    expect(enqueueB.match?.participant_two_id).toBe(ACCOUNT_B_ID);

    // Account A polls and receives the exact same real match
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    const pollA = await leagueRepository.pollRemoteMatchmaking({
      queueId: enqueueA.queueId!,
      questionIds: ['q10', 'q11'],
    });
    expect(pollA.status).toBe('matched');
    expect(pollA.matchType).toBe('real');
    expect(pollA.matchId).toBe(enqueueB.matchId);
  });

  it('Scenario 3: Cross-device persistence & strict account isolation after clearing localStorage and switching accounts', async () => {
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

    const sessionA = makeStudySession(
      '11111111-1111-4111-8111-111111111111',
      ACCOUNT_A_ID,
      'Account A Private Math Session',
    );
    recordedSessionsStore.write([sessionA]);
    remoteDb.studySessions.set(sessionA.id, {
      id: sessionA.id,
      user_id: ACCOUNT_A_ID,
      subject_id: sessionA.subjectId,
      mode: 'pomodoro',
      status: sessionA.status,
      started_at: sessionA.startedAt,
      ended_at: sessionA.endedAt,
      focused_seconds: 2700,
      payload: sessionA,
    });

    // Switch to Account B -> localStorage namespace resets completely, ZERO Account A sessions visible
    await resetAllStudentStoresForIdentityTransition(ACCOUNT_B_ID);
    activeActor = { id: ACCOUNT_B_ID, email: ACCOUNT_B_EMAIL };
    const sessionsInB = recordedSessionsStore.read() ?? [];
    expect(sessionsInB.some((s) => s.userId === ACCOUNT_A_ID)).toBe(false);
    expect(sessionsInB).toHaveLength(0);

    // Clear ALL localStorage (simulating fresh device), log back into Account A
    localStorage.clear();
    await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    useCommunityStore.getState().initializeForUser(ACCOUNT_A_ID, 'Harshit Singh');

    await leagueRepository.ensureLeagueProfile({
      userId: ACCOUNT_A_ID,
      displayName: 'Harshit Singh',
    });
    const leagueSync = await leagueRepository.syncLeagueFromSupabase(ACCOUNT_A_ID);
    expect(leagueSync.synced).toBe(true);
    expect(leagueSync.leaderboardProfiles.some((p) => p.userId === ACCOUNT_A_ID)).toBe(true);
    expect(useLeagueStore.getState().matchmakingPhase).toBe('idle');
  });

  it('Scenario 4: Admin Security & Privilege Escalation Prevention (P0 Incident Verification)', async () => {
    expect(ALLOWLISTED_ADMIN_EMAILS).toEqual([ACCOUNT_A_EMAIL]);
    expect(isAllowlistedAdminEmail(ACCOUNT_A_EMAIL)).toBe(true);
    expect(isAllowlistedAdminEmail('sharshitsingh015@gmail.com')).toBe(false);
    expect(isAllowlistedAdminEmail(ACCOUNT_B_EMAIL)).toBe(false);

    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    useAuthStore.setState({
      user: makeAuthUser(ACCOUNT_A_ID, ACCOUNT_A_EMAIL, 'Harshit Singh'),
      status: 'authenticated',
    });

    const adminResult = await verifyAdminStatus();
    expect(adminResult.status).toBe('authorized');
    expect(adminResult.isAdmin).toBe(true);
    expect(adminResult.userId).toBe(ACCOUNT_A_ID);

    useAdminStore.setState({
      isAdmin: true,
      adminRole: 'super_admin',
      adminUserId: ACCOUNT_A_ID,
      adminEmail: ACCOUNT_A_EMAIL,
      authCheckStatus: 'authorized',
    });

    // Switch to fresh Google user harsh (555ad668) -> useAdminStore MUST synchronously clear!
    await resetAllStudentStoresForIdentityTransition(ACCOUNT_B_ID);
    expect(useAdminStore.getState().isAdmin).toBe(false);
    expect(useAdminStore.getState().adminUserId).toBeNull();
    expect(useAdminStore.getState().authCheckStatus).toBe('idle');

    // Verify harsh (555ad668) is strictly UNAUTHORIZED by verifyAdminStatus
    activeActor = { id: ACCOUNT_B_ID, email: ACCOUNT_B_EMAIL };
    const unauthorizedResult = await verifyAdminStatus();
    expect(unauthorizedResult.status).toBe('unauthorized');
    expect(unauthorizedResult.isAdmin).toBe(false);

    // Verify additive migration SQL revokes ONLY 555ad668's admin_roles row, preserves a4f8892c,
    // and enforces participant ownership & chat_enabled
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/20261120000003_full_backend_recovery_security_matchmaking_community.sql',
    );
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    expect(sql).toContain('555ad668-c421-4987-a51d-5dd5b240c46a');
    expect(sql).toContain('a4f8892c-0218-4bef-bbb1-431f963fbbdc');
    const sqlNoComments = sql
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    expect(sqlNoComments).not.toMatch(/DROP\s+TABLE|TRUNCATE\s+TABLE/i);
    expect(sql).toContain('handle_new_user_admin_check');
    expect(sql).toContain('poll_knockout_matchmaking');
    expect(sql).toContain('v_elapsed < 15');
    expect(sql).toContain('finalize_knockout_match');
    expect(sql).toContain('chat_enabled = true');
  });

  it('Scenario 5: Offline mutation reconciliation is idempotent (zero duplicates) and diagnostic export isolates foreign UUIDs', async () => {
    activeActor = { id: ACCOUNT_A_ID, email: ACCOUNT_A_EMAIL };
    applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);

    const offlineSessionA = makeStudySession(
      '22222222-2222-4222-8222-222222222222',
      ACCOUNT_A_ID,
      'Offline Physics Practice',
    );
    const foreignSessionB = makeStudySession(
      '33333333-3333-4333-8333-333333333333',
      ACCOUNT_B_ID,
      'Foreign User Session',
    );
    recordedSessionsStore.write([offlineSessionA, foreignSessionB]);

    const diag = exportUnreconciledLocalDiagnostics(ACCOUNT_A_ID);
    expect(diag.targetUserId).toBe(ACCOUNT_A_ID);
    expect(diag.counts.studySessionsOwnedOrLegacy).toBe(1);

    const authUserA = makeAuthUser(ACCOUNT_A_ID, ACCOUNT_A_EMAIL, 'Harshit Singh');
    await reconcileLocalStudentDataToSupabase(authUserA);
    resetReconciliationTrackerForTesting();
    await reconcileLocalStudentDataToSupabase(authUserA);

    expect(remoteDb.studySessions.has(offlineSessionA.id)).toBe(true);
    expect(remoteDb.studySessions.has(foreignSessionB.id)).toBe(false);
    expect(remoteDb.studySessions.size).toBe(1);
  });
});
