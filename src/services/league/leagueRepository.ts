import { applyKnockoutReview, fetchCompletedKnockoutReview, hasUsableAnswer } from '@/services/league/knockoutReview';
import { z } from 'zod';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { saveResumableLeagueProgress, finalizeDueLeagueExams, isSecureLeagueAvailable } from '@/services/league/leagueExamSecurity';
import { finalizeKnockoutMatch } from '@/services/league/knockoutMatchEngine';
import {
  leagueQuestionBankService,
  serializeLeagueQuestionForRpc,
} from '@/services/league/leagueQuestionBankService';
import { logAdminAction } from '@/services/admin/adminAuditService';
import {
  getLeagueTierName,
  INITIAL_LEAGUE_RATING,
  INITIAL_LEAGUE_TIER,
} from '@/services/league/leagueRatingEngine';
import {
  buildDefaultVirtualOpponentsPool,
  generatePermanentStudentId,
  TIER_SKILL_PROFILES,
} from '@/services/league/virtualOpponentEngine';
import {
  createDefaultLeagueSeason,
  findOverlappingLeagueSchedule,
  LEAGUE_EXAM_QUESTION_COUNT,
  resolveSeasonStatusByTime,
} from '@/services/league/zustudyLeagueEngine';
import { createVersionedStore } from '@/services/storage/versionedStore';
import type {
  KnockoutMatchRecord,
  KnockoutAnswerRecord,
  LeagueProfileRecord,
  LeagueSeasonAvailability,
  LeagueTierName,
  MatchmakingQueueRecord,
  VirtualOpponentAdminConfig,
  VirtualOpponentRecord,
  VirtualOpponentSkillProfile,
  ZustudyLeagueParticipationRecord,
  ZustudyLeagueSeasonRecord,
} from '@/types/league';

const passthroughArraySchema = <T>() =>
  z.array(z.any()) as unknown as z.ZodType<T[]>;

const virtualOpponentConfigSchema = z.object({
  enabled: z.boolean(),
  minMatchmakingWaitSeconds: z.number(),
  maxMatchmakingWaitSeconds: z.number(),
  ratingSpreadTolerance: z.number(),
  countdownSeconds: z.number().optional(),
  tierProfiles: z.record(z.string(), z.any()).optional(),
  updatedAt: z.string(),
});

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isLeagueUuid(value: string | null | undefined): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function generateLeagueUuid(): string {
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

export const leagueProfilesStore = createVersionedStore<LeagueProfileRecord[]>(
  'league.profiles',
  1,
  passthroughArraySchema<LeagueProfileRecord>(),
  { scope: 'user' },
);

export const virtualOpponentsStore = createVersionedStore<
  VirtualOpponentRecord[]
>(
  'league.virtual_opponents',
  1,
  passthroughArraySchema<VirtualOpponentRecord>(),
);

export const virtualOpponentConfigStore =
  createVersionedStore<VirtualOpponentAdminConfig>(
    'league.virtual_config',
    1,
    virtualOpponentConfigSchema,
  );

export const matchmakingQueueStore = createVersionedStore<
  MatchmakingQueueRecord[]
>(
  'league.matchmaking_queue',
  1,
  passthroughArraySchema<MatchmakingQueueRecord>(),
  { scope: 'user' },
);

export const knockoutMatchesStore = createVersionedStore<KnockoutMatchRecord[]>(
  'league.knockout_matches',
  1,
  passthroughArraySchema<KnockoutMatchRecord>(),
  { scope: 'user' },
);

export const leagueSeasonsStore = createVersionedStore<
  ZustudyLeagueSeasonRecord[]
>(
  'league.seasons',
  1,
  passthroughArraySchema<ZustudyLeagueSeasonRecord>(),
);

export const leagueParticipationsStore = createVersionedStore<
  ZustudyLeagueParticipationRecord[]
>(
  'league.participations',
  1,
  passthroughArraySchema<ZustudyLeagueParticipationRecord>(),
  { scope: 'user' },
);

const DEFAULT_VIRTUAL_OPPONENT_CONFIG: VirtualOpponentAdminConfig = {
  enabled: true,
  minMatchmakingWaitSeconds: 15,
  maxMatchmakingWaitSeconds: 20,
  ratingSpreadTolerance: 150,
  countdownSeconds: 3,
  tierProfiles: { ...TIER_SKILL_PROFILES },
  updatedAt: '2026-11-14T08:00:00.000Z',
};

export const MAX_KNOCKOUT_HISTORY_COUNT = 7;

/**
 * Keeps any in-progress match and at most the latest 7 completed matches per participantOneId,
 * automatically pruning older completed or abandoned matches.
 */
export function pruneKnockoutMatchesToMaxSeven(
  matches: KnockoutMatchRecord[],
): KnockoutMatchRecord[] {
  const inProgress: KnockoutMatchRecord[] = [];
  const completedByUser = new Map<string, KnockoutMatchRecord[]>();

  for (const m of matches) {
    if (m.status === 'in_progress') {
      inProgress.push(m);
      continue;
    }
    if (m.status === 'completed') {
      const list = completedByUser.get(m.participantOneId) ?? [];
      list.push(m);
      completedByUser.set(m.participantOneId, list);
    }
  }

  const keptCompleted: KnockoutMatchRecord[] = [];
  for (const list of completedByUser.values()) {
    list.sort((a, b) => {
      const aTime = new Date(a.endedAt ?? a.createdAt).getTime();
      const bTime = new Date(b.endedAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });
    keptCompleted.push(...list.slice(0, MAX_KNOCKOUT_HISTORY_COUNT));
  }

  keptCompleted.sort((a, b) => {
    const aTime = new Date(a.endedAt ?? a.createdAt).getTime();
    const bTime = new Date(b.endedAt ?? b.createdAt).getTime();
    return bTime - aTime;
  });

  return [...inProgress, ...keptCompleted];
}

export const hydrateServerKnockoutAnswers = (matchId: string, list: Array<Record<string, unknown>> | undefined, owner: string): KnockoutAnswerRecord[] =>
      (list ?? []).map((ans) => {
        const stamp = String(ans.submitted_at ?? new Date().toISOString());
        const letter = ans.selected_option_id ? String(ans.selected_option_id).toLowerCase() : null;
        const virtual = Boolean(ans.is_virtual);
        // Server hides another participant's selected option (human or bot).
        // Use did_answer to distinguish an actual skip from a masked answer,
        // while never revealing the opponent's A/B/C/D option.
        const answered = ans.did_answer === true || letter !== null;
        return {
          id: String(ans.id ?? ''), matchId, participantId: owner,
          isVirtual: virtual, questionId: String(ans.question_id ?? ''),
          questionIndex: Number(ans.question_index ?? 0),
          selectedOptionId: letter ? 'opt_' + letter : (answered ? '__hidden_opponent_choice__' : null),
          isCorrect: Boolean(ans.is_correct), responseTimeMs: Number(ans.response_time_ms ?? 0),
          basePoints: Number(ans.base_points ?? 0), speedBonus: Number(ans.speed_bonus ?? 0),
          pointsAwarded: Number(ans.points_awarded ?? 0),
          submittedAt: stamp, submittedAtMs: Date.parse(stamp) || 0,
        };
      });

export const leagueRepository = {
  async getVirtualOpponentConfig(): Promise<VirtualOpponentAdminConfig> {
    const stored = virtualOpponentConfigStore.read();
    const tierProfiles = { ...TIER_SKILL_PROFILES, ...(stored?.tierProfiles ?? {}) };
    const server = getSupabaseClient();
    if (server) {
      try {
        const table = server.from('virtual_opponents') as unknown as { select: (columns: string) => { like: (field: string, value: string) => { order: (field: string) => Promise<{ data: Array<{ tier: LeagueTierName; skill_profile: Partial<VirtualOpponentSkillProfile>; is_active: boolean }> | null; error: unknown }> } } };
        const {data, error} = await table.select('tier,skill_profile,is_active').like('id','vopp_%').order('id');
        if (!error && data) {
          const loaded = new Set<LeagueTierName>();
          for (const row of data) {
            if (!row.is_active || loaded.has(row.tier) || !TIER_SKILL_PROFILES[row.tier]) continue;
            tierProfiles[row.tier] = {...TIER_SKILL_PROFILES[row.tier], ...row.skill_profile};
            loaded.add(row.tier);
          }
        }
      } catch { /* local/demo configuration remains available */ }
    }
    if (!stored) {
      return {
        ...DEFAULT_VIRTUAL_OPPONENT_CONFIG,
        tierProfiles,
      };
    }
    return {
      ...DEFAULT_VIRTUAL_OPPONENT_CONFIG,
      ...stored,
      tierProfiles,
    };
  },

  async saveVirtualOpponentConfig(
    patch: Partial<VirtualOpponentAdminConfig>,
    adminMeta?: { adminId: string; adminEmail: string },
  ): Promise<VirtualOpponentAdminConfig> {
    const current = await this.getVirtualOpponentConfig();
    const updated: VirtualOpponentAdminConfig = {
      ...current,
      ...patch,
      minMatchmakingWaitSeconds: Math.max(
        1,
        patch.minMatchmakingWaitSeconds ?? current.minMatchmakingWaitSeconds,
      ),
      maxMatchmakingWaitSeconds: Math.max(
        patch.minMatchmakingWaitSeconds ?? current.minMatchmakingWaitSeconds,
        patch.maxMatchmakingWaitSeconds ?? current.maxMatchmakingWaitSeconds,
      ),
      tierProfiles: {
        ...(current.tierProfiles ?? TIER_SKILL_PROFILES),
        ...(patch.tierProfiles ?? {}),
      },
      updatedAt: new Date().toISOString(),
    };
    virtualOpponentConfigStore.write(updated);

    if (adminMeta) {
      await logAdminAction({
        adminId: adminMeta.adminId,
        adminEmail: adminMeta.adminEmail,
        actionType: 'virtual_opponent_config',
        targetType: 'system',
        targetId: 'virtual_opponent_config',
        details: { updated },
        reason: 'Updated virtual opponent matchmaking & tier profile configuration',
      });
    }
    return updated;
  },

  async updateTierSkillProfile(
    tier: LeagueTierName,
    profilePatch: Partial<VirtualOpponentSkillProfile>,
    adminMeta?: { adminId: string; adminEmail: string },
  ): Promise<VirtualOpponentAdminConfig> {
    const current = await this.getVirtualOpponentConfig();
    const baseProfile =
      current.tierProfiles?.[tier] ?? TIER_SKILL_PROFILES[tier];
    const nextTierProfile: VirtualOpponentSkillProfile = {
      ...baseProfile,
      ...profilePatch,
    };

    // Calibrated bot matches run in Supabase. Admin edits must update the
    // authoritative server pool, not only browser-local settings.
    const server = getSupabaseClient();
    if (server && adminMeta) {
      const botTable = server.from('virtual_opponents') as unknown as {
        update: (values: Record<string, unknown>) => {
          eq: (field: string, value: string) => { like: (field: string, value: string) => Promise<{ error: { message: string } | null }> };
        };
      };
      const { error } = await botTable
        .update({ skill_profile: nextTierProfile })
        .eq('tier', tier).like('id', 'vopp_%');
      if (error) throw new Error(error.message || 'Unable to save server opponent calibration');
    }

    const updated = await this.saveVirtualOpponentConfig(
      {
        tierProfiles: {
          ...(current.tierProfiles ?? TIER_SKILL_PROFILES),
          [tier]: nextTierProfile,
        },
      },
      adminMeta,
    );

    // Sync virtual opponents in this tier
    const pool = await this.getVirtualOpponents();
    const nextPool = pool.map((v) =>
      v.tier === tier ? { ...v, skillProfile: nextTierProfile } : v,
    );
    virtualOpponentsStore.write(nextPool);

    return updated;
  },

  async getVirtualOpponents(): Promise<VirtualOpponentRecord[]> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const botTable = client.from('virtual_opponents') as unknown as {
          select: (columns: string) => { like: (field: string, value: string) => Promise<{
            data: Array<{
              id: string; student_id: string; display_identity: string;
              rating: number; tier: string; skill_profile: unknown;
              is_active: boolean; created_at: string;
            }> | null;
            error: { message: string } | null;
          }> };
        };
        const { data, error } = await botTable
          .select('id,student_id,display_identity,rating,tier,skill_profile,is_active,created_at').like('id', 'vopp_%');
        if (!error && data && data.length > 0) {
          const remote = data.map((bot): VirtualOpponentRecord => {
            const tier = bot.tier as LeagueTierName;
            const canonicalTier = TIER_SKILL_PROFILES[tier] ? tier : getLeagueTierName(bot.rating);
            return {
              id: bot.id,
              studentId: bot.student_id,
              displayIdentity: bot.display_identity,
              rating: bot.rating,
              tier: canonicalTier,
              skillProfile: {
                ...TIER_SKILL_PROFILES[canonicalTier],
                ...(bot.skill_profile as Partial<VirtualOpponentSkillProfile>),
              },
              isActive: bot.is_active,
              createdAt: bot.created_at,
            };
          });
          virtualOpponentsStore.write(remote);
          return remote;
        }
        if (error) console.warn('[league] Unable to load server virtual opponents:', error.message);
      } catch (error) {
        console.warn('[league] Unable to synchronize virtual opponents:', error);
      }
    }
    const existing = virtualOpponentsStore.read();
    if (existing && existing.length > 0) return existing;
    const seeded = buildDefaultVirtualOpponentsPool();
    virtualOpponentsStore.write(seeded);
    return seeded;
  },

  async toggleVirtualOpponentActive(
    opponentId: string,
    isActive: boolean,
    adminMeta?: { adminId: string; adminEmail: string },
  ): Promise<VirtualOpponentRecord[]> {
    const pool = await this.getVirtualOpponents();
    const client = getSupabaseClient();
    if (client && adminMeta) {
      const botTable = client.from('virtual_opponents') as unknown as {
        update: (values: Record<string, unknown>) => {
          eq: (field: string, value: string) => Promise<{ error: { message: string } | null }>;
        };
      };
      const { error } = await botTable.update({ is_active: isActive }).eq('id', opponentId);
      if (error) throw new Error(error.message || 'Unable to update server opponent status');
    }
    const next = pool.map((v) =>
      v.id === opponentId ? { ...v, isActive } : v,
    );
    virtualOpponentsStore.write(next);

    if (adminMeta) {
      await logAdminAction({
        adminId: adminMeta.adminId,
        adminEmail: adminMeta.adminEmail,
        actionType: 'virtual_opponent_config',
        targetType: 'system',
        targetId: opponentId,
        details: { opponentId, isActive },
        reason: `Set virtual opponent ${opponentId} active=${isActive}`,
      });
    }
    return next;
  },

  async getAllProfiles(): Promise<LeagueProfileRecord[]> {
    return leagueProfilesStore.read() ?? [];
  },

  async ensureLeagueProfile(params?: {
    userId?: string;
    displayName?: string | null;
  }): Promise<LeagueProfileRecord> {
    const userId = params?.userId || DEMO_USER_ID;
    const profiles = await this.getAllProfiles();
    const existingLocal = profiles.find((p) => p.userId === userId);

    // For authenticated UUID users, ALWAYS check Supabase first so a fresh device/origin
    // never generates a duplicate random studentId when a canonical remote profile exists.
    if (isSupabaseConfigured() && isLeagueUuid(userId)) {
      const supabase = getSupabaseClient();
      if (supabase && typeof supabase.from === 'function') {
        try {
          const { data: remoteRow, error } = await (
            supabase.from('league_profiles') as unknown as {
              select: (cols: string) => {
                eq: (col: string, val: string) => {
                  maybeSingle: () => Promise<{
                    data: {
                      user_id: string;
                      student_id: string;
                      rating: number;
                      tier: string;
                      wins: number;
                      losses: number;
                      draws: number;
                      created_at: string;
                      updated_at: string;
                    } | null;
                    error: unknown;
                  }>;
                };
              };
            }
          )
            .select('*')
            .eq('user_id', userId)
            .maybeSingle();

          if (error) {
            console.warn(
              '[league] Remote league_profiles lookup failed:',
              error,
            );
          } else if (remoteRow) {
            const mappedRemote: LeagueProfileRecord = {
              userId: remoteRow.user_id,
              studentId: remoteRow.student_id,
              rating: Number(remoteRow.rating ?? INITIAL_LEAGUE_RATING),
              tier:
                (remoteRow.tier as LeagueTierName) ||
                getLeagueTierName(Number(remoteRow.rating ?? INITIAL_LEAGUE_RATING)),
              wins: Number(remoteRow.wins ?? 0),
              losses: Number(remoteRow.losses ?? 0),
              draws: Number(remoteRow.draws ?? 0),
              createdAt: remoteRow.created_at,
              updatedAt: remoteRow.updated_at,
            };
            const merged = [
              mappedRemote,
              ...profiles.filter((p) => p.userId !== userId),
            ];
            leagueProfilesStore.write(merged);
            return mappedRemote;
          }
        } catch (err) {
          console.warn(
            '[league] Unexpected error reading remote league_profiles:',
            err,
          );
        }
      }
    }

    if (existingLocal) {
      return existingLocal;
    }

    const virtualOpponents = await this.getVirtualOpponents();
    const existingStudentIds = new Set<string>([
      ...profiles.map((p) => p.studentId.toLowerCase()),
      ...virtualOpponents.map((v) => v.studentId.toLowerCase()),
    ]);

    const studentId = generatePermanentStudentId({
      displayName: params?.displayName,
      existingStudentIds,
    });

    const nowIso = new Date().toISOString();
    const newProfile: LeagueProfileRecord = {
      userId,
      studentId,
      rating: INITIAL_LEAGUE_RATING,
      tier: INITIAL_LEAGUE_TIER,
      wins: 0,
      losses: 0,
      draws: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const nextProfiles = [...profiles, newProfile];
    leagueProfilesStore.write(nextProfiles);

    if (isSupabaseConfigured() && isLeagueUuid(userId)) {
      const supabase = getSupabaseClient();
      if (supabase && typeof supabase.from === 'function') {
        try {
          const client = supabase as unknown as {
            from: (table: string) => {
              upsert: (
                row: Record<string, unknown>,
                opts?: Record<string, unknown>,
              ) => Promise<{ error?: { code?: string; message?: string } | null }>;
              select: (cols: string) => {
                eq: (col: string, val: string) => {
                  maybeSingle: () => Promise<{
                    data: {
                      user_id: string;
                      student_id: string;
                      rating: number;
                      tier: string;
                      wins: number;
                      losses: number;
                      draws: number;
                      created_at: string;
                      updated_at: string;
                    } | null;
                    error?: unknown;
                  }>;
                };
              };
            };
          };
          const { error: upsertErr } = await client.from('league_profiles').upsert(
            {
              user_id: newProfile.userId,
              student_id: newProfile.studentId,
              rating: newProfile.rating,
              tier: newProfile.tier,
              wins: newProfile.wins,
              losses: newProfile.losses,
              draws: newProfile.draws,
            },
            { onConflict: 'user_id', ignoreDuplicates: true },
          );
          if (upsertErr) {
            console.warn(
              '[league] Failed persisting new league_profiles row to Supabase:',
              upsertErr,
            );
          } else {
            // Re-read canonical row in case another device inserted first under onConflict ignoreDuplicates
            const { data: canonicalRow } = await client
              .from('league_profiles')
              .select('*')
              .eq('user_id', userId)
              .maybeSingle();
            if (canonicalRow) {
              const canonical: LeagueProfileRecord = {
                userId: canonicalRow.user_id,
                studentId: canonicalRow.student_id,
                rating: Number(canonicalRow.rating ?? INITIAL_LEAGUE_RATING),
                tier:
                  (canonicalRow.tier as LeagueTierName) ||
                  getLeagueTierName(Number(canonicalRow.rating ?? INITIAL_LEAGUE_RATING)),
                wins: Number(canonicalRow.wins ?? 0),
                losses: Number(canonicalRow.losses ?? 0),
                draws: Number(canonicalRow.draws ?? 0),
                createdAt: canonicalRow.created_at,
                updatedAt: canonicalRow.updated_at,
              };
              leagueProfilesStore.write([
                canonical,
                ...profiles.filter((p) => p.userId !== userId),
              ]);
              return canonical;
            }
          }
        } catch (err) {
          console.warn(
            '[league] Unexpected error persisting league_profiles to Supabase:',
            err,
          );
        }
      }
    }

    return newProfile;
  },

  /**
   * Pulls canonical League Profile, recent 1v1 Knockout matches, League Seasons,
   * and League Participations from Supabase into the user's isolated local stores.
   */
  async syncLeagueFromSupabase(userId: string): Promise<{
    synced: boolean;
    errors: string[];
    leaderboardProfiles: LeagueProfileRecord[];
  }> {
    const localProfilesFallback = (leagueProfilesStore.read() ?? []).sort(
      (a, b) => b.rating - a.rating,
    );
    if (!isSupabaseConfigured() || !isLeagueUuid(userId)) {
      return {
        synced: false,
        errors: [],
        leaderboardProfiles: localProfilesFallback,
      };
    }
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.from !== 'function') {
      return {
        synced: false,
        errors: [],
        leaderboardProfiles: localProfilesFallback,
      };
    }

    const errors: string[] = [];
    const recordError = (table: string, err: unknown) => {
      if (!err) return;
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message?: unknown }).message || 'Unknown error')
          : String(err);
      console.warn(`[league] Supabase sync error on ${table}:`, err);
      errors.push(`${table}: ${msg}`);
    };

    try {
      // Reconcile expired server matches before reading match history. The RPC
      // never manufactures scores or Elo deltas for unverified games.
      const expiry = await supabase.rpc('expire_stale_knockout_matches');
      recordError('expire_stale_knockout_matches', expiry.error);

      const [
        profileRes,
        standingsRes,
        matchesRes,
        seasonsRes,
        participationsRes,
        sharedStandingsRes,
      ] = await Promise.all([
        Promise.resolve(
          supabase
            .from('league_profiles')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle(),
        ).catch((err) => ({ data: null, error: err })),
        Promise.resolve(
          supabase
            .from('league_profiles')
            .select('*')
            .order('rating', { ascending: false })
            .limit(100),
        ).catch((err) => ({ data: null, error: err })),
        Promise.resolve(
          supabase
            .from('league_matches')
            .select('*')
            .or(`participant_one_id.eq.${userId},participant_two_id.eq.${userId}`)
            .order('created_at', { ascending: false })
            .limit(MAX_KNOCKOUT_HISTORY_COUNT),
        ).catch((err) => ({ data: null, error: err })),
        Promise.resolve(
          supabase
            .from('league_seasons')
            .select('*')
            .order('start_at', { ascending: false }),
        ).catch((err) => ({ data: null, error: err })),
        Promise.resolve(
          supabase
            .from('league_participations')
            .select('*')
            .or(`user_id.eq.${userId},attempt_status.eq.submitted`),
        ).catch((err) => ({ data: null, error: err })),
        Promise.resolve(supabase.rpc('get_shared_league_standings'))
          .catch((err) => ({ data: null, error: err })),
      ]);

      recordError('league_profiles(self)', profileRes.error);
      recordError('league_profiles(standings)', standingsRes.error);
      recordError('league_matches', matchesRes.error);
      recordError('league_seasons', seasonsRes.error);
      recordError('league_participations', participationsRes.error);
      recordError('get_shared_league_standings', sharedStandingsRes.error);

      type RemoteLeagueProfileRow = {
        user_id: string;
        student_id: string;
        rating: number;
        tier: string;
        wins: number;
        losses: number;
        draws: number;
        created_at: string;
        updated_at: string;
      };

      const mapRemoteProfile = (row: RemoteLeagueProfileRow): LeagueProfileRecord => ({
        userId: row.user_id,
        studentId: row.student_id,
        rating: Number(row.rating ?? INITIAL_LEAGUE_RATING),
        tier:
          (row.tier as LeagueTierName) ||
          getLeagueTierName(Number(row.rating ?? INITIAL_LEAGUE_RATING)),
        wins: Number(row.wins ?? 0),
        losses: Number(row.losses ?? 0),
        draws: Number(row.draws ?? 0),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });

      // 1. Canonical League Profiles (current user + shared global standings)
      const profilesByUser = new Map<string, LeagueProfileRecord>();
      for (const localProf of leagueProfilesStore.read() ?? []) {
        profilesByUser.set(localProf.userId, localProf);
      }
      const remoteStandings = (standingsRes.data ?? []) as RemoteLeagueProfileRow[];
      for (const row of remoteStandings) {
        if (row?.user_id) {
          profilesByUser.set(row.user_id, mapRemoteProfile(row));
        }
      }
      const remoteProf = profileRes.data as RemoteLeagueProfileRow | null;
      if (remoteProf?.user_id) {
        profilesByUser.set(remoteProf.user_id, mapRemoteProfile(remoteProf));
      }

      const mergedProfiles = Array.from(profilesByUser.values()).sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        if (b.wins !== a.wins) return b.wins - a.wins;
        return a.studentId.localeCompare(b.studentId);
      });
      if (remoteStandings.length > 0 || remoteProf) {
        leagueProfilesStore.write(mergedProfiles);
      }

      // 2. Recent 1v1 Knockout Matches
      const remoteMatches = (matchesRes.data ?? []) as Array<{
        id: string;
        participant_one_id: string;
        participant_one_student_id: string;
        participant_two_id?: string | null;
        virtual_opponent_id?: string | null;
        participant_two_student_id: string;
        is_virtual_opponent: boolean;
        is_friendly?: boolean;
        question_ids?: string[];
        status: KnockoutMatchRecord['status'];
        started_at: string;
        ends_at: string;
        countdown_ends_at?: string | null;
        ended_at?: string | null;
        ended_reason?: KnockoutMatchRecord['endedReason'];
        winner_id?: string | null;
        final_scores?: Record<string, unknown>;
        rating_changes?: Record<string, unknown>;
        created_at: string;
      }>;

      if (remoteMatches.length > 0) {
        const localMatches = knockoutMatchesStore.read() ?? [];
        const byId = new Map<string, KnockoutMatchRecord>(
          localMatches.map((m) => [m.id, m]),
        );
        for (const row of remoteMatches) {
          // The database is authoritative for a match's terminal state.
          // A cached in-progress copy must not survive a server-side forfeit
          // or completion after a refresh.
          const localCopy = byId.get(row.id);
          const selfIsP2 = row.participant_two_id === userId;
          const finalScores = (row.final_scores ?? {}) as Partial<
            NonNullable<KnockoutMatchRecord['finalSummary']>
          > & {
            playerOneRatingBefore?: number;
            playerTwoRatingBefore?: number;
            playerOneTierBefore?: LeagueTierName;
            playerTwoTierBefore?: LeagueTierName;
            outcomeForPlayerOne?: KnockoutMatchRecord['outcomeForPlayerOne'];
          };
          const ratingChanges = (row.rating_changes ?? {}) as {
            outcome?: KnockoutMatchRecord['outcomeForPlayerOne'];
            playerOneRatingBefore?: number;
            playerOneRatingAfter?: number;
            playerOneTierBefore?: LeagueTierName;
            playerTwoRatingBefore?: number;
            playerTwoTierBefore?: LeagueTierName;
          };
          const startedAtMs = Date.parse(row.started_at) || Date.now();
          const endsAtMs = Date.parse(row.ends_at) || startedAtMs + 180_000;
          const p1RatingBefore =
            finalScores.playerOne?.ratingBefore ??
            ratingChanges.playerOneRatingBefore ??
            INITIAL_LEAGUE_RATING;
          const p2RatingBefore =
            finalScores.playerTwo?.ratingBefore ??
            ratingChanges.playerTwoRatingBefore ??
            INITIAL_LEAGUE_RATING;
          const mappedMatch: KnockoutMatchRecord = {
            id: row.id,
            participantOneId: selfIsP2 ? userId : row.participant_one_id,
            participantOneStudentId: selfIsP2 ? row.participant_two_student_id : row.participant_one_student_id,
            participantOneRating: selfIsP2 ? p2RatingBefore : p1RatingBefore,
            participantOneTier:
              (selfIsP2 ? ratingChanges.playerTwoTierBefore : ratingChanges.playerOneTierBefore) ??
              getLeagueTierName(selfIsP2 ? p2RatingBefore : p1RatingBefore),
            participantTwoId:
              selfIsP2 ? row.participant_one_id : (row.participant_two_id || row.virtual_opponent_id || 'virtual_opponent'),
            participantTwoStudentId: selfIsP2 ? row.participant_one_student_id : row.participant_two_student_id,
            participantTwoRating: selfIsP2 ? p1RatingBefore : p2RatingBefore,
            participantTwoTier:
              (selfIsP2 ? ratingChanges.playerOneTierBefore : ratingChanges.playerTwoTierBefore) ??
              getLeagueTierName(selfIsP2 ? p1RatingBefore : p2RatingBefore),
            isVirtualOpponent: row.is_virtual_opponent,
            isFriendly: Boolean(row.is_friendly),
            questionIds: Array.isArray(row.question_ids) ? row.question_ids : [],
            questionSnapshots: [],
            participantOneAnswers: [],
            participantTwoScheduledAnswers: [],
            status: row.status,
            lifecycleState:
              row.status === 'completed'
                ? 'result_displayed'
                : row.status === 'abandoned' ? 'match_completed' : 'active_match',
            createdAt: row.created_at,
            startedAt: row.started_at,
            startedAtMs,
            countdownEndsAt: row.countdown_ends_at ?? null,
            countdownEndsAtMs: row.countdown_ends_at ? Date.parse(row.countdown_ends_at) : undefined,
            endsAt: row.ends_at,
            endsAtMs,
            endedAt: row.ended_at ?? null,
            endedReason: row.ended_reason ?? null,
            winnerId: row.winner_id ?? null,
            outcomeForPlayerOne:
              row.status === 'completed'
                ? (row.winner_id === null ? 'draw' : row.winner_id === userId ? 'win' : 'loss')
                : null,
            finalSummary: !selfIsP2 && finalScores.playerOne && finalScores.playerTwo
                ? (finalScores as KnockoutMatchRecord['finalSummary'])
                : null,
            ratingApplied: row.status === 'completed' && !row.is_friendly,
          };
          byId.set(row.id, localCopy
            ? { ...localCopy, ...mappedMatch,
                questionSnapshots: localCopy.questionSnapshots,
                participantOneAnswers: localCopy.participantOneAnswers,
                participantTwoScheduledAnswers: localCopy.participantTwoScheduledAnswers,
              }
            : mappedMatch);
        }
        knockoutMatchesStore.write(
          pruneKnockoutMatchesToMaxSeven(Array.from(byId.values())),
        );
      }

      // 3. League Seasons — reconcile by canonical remote id AND (type, seasonNumber)
      //    so two accounts never end up posting to different local season IDs.
      const remoteSeasons = (seasonsRes.data ?? []) as Array<{
        id: string;
        type: 'weekly' | 'biweekly';
        season_number: number;
        title: string;
        start_at: string;
        end_at: string;
        timezone?: string;
        status: ZustudyLeagueSeasonRecord['status'];
        question_ids?: string[];
        difficulty_distribution?: ZustudyLeagueSeasonRecord['difficultyDistribution'];
        is_locked?: boolean;
        created_by?: string | null;
        created_at: string;
        updated_at: string;
      }>;

      if (remoteSeasons.length > 0) {
        const localSeasons = leagueSeasonsStore.read() ?? [];
        const byTypeNum = new Map<string, ZustudyLeagueSeasonRecord>();
        for (const s of localSeasons) {
          byTypeNum.set(`${s.type}::${s.seasonNumber}`, s);
        }
        const byId = new Map<string, ZustudyLeagueSeasonRecord>();
        for (const s of localSeasons) {
          byId.set(s.id, s);
        }

        for (const row of remoteSeasons) {
          const typeNumKey = `${row.type}::${row.season_number}`;
          const existingById = byId.get(row.id);
          const existingByTypeNum = byTypeNum.get(typeNumKey);
          const existing = existingById ?? existingByTypeNum;

          // If local had a different ID for the same (type, seasonNumber), retire the local duplicate ID
          if (existingByTypeNum && existingByTypeNum.id !== row.id) {
            byId.delete(existingByTypeNum.id);
          }

          const mergedSeason: ZustudyLeagueSeasonRecord = {
            id: row.id,
            type: row.type,
            seasonNumber: row.season_number,
            title: row.title,
            startAt: row.start_at,
            endAt: row.end_at,
            timezone: row.timezone || 'Asia/Kolkata',
            status: row.status,
            questionIds:
              Array.isArray(row.question_ids) && row.question_ids.length > 0
                ? row.question_ids
                : (existing?.questionIds ?? []),
            questionSnapshots: existing?.questionSnapshots ?? [],
            difficultyDistribution: row.difficulty_distribution ??
              existing?.difficultyDistribution ?? {
                easy: 12,
                medium: 20,
                hard: 8,
              },
            isLocked: Boolean(row.is_locked),
            createdBy: row.created_by ?? 'system',
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
          byId.set(row.id, mergedSeason);
          byTypeNum.set(typeNumKey, mergedSeason);
        }
        leagueSeasonsStore.write(Array.from(byId.values()));
      }

      // 4. Shared League Participations (ALL submitted entries across ALL users + current user's own attempts)
      // Merge the public, cross-account standings with the caller's private
      // participation row; the private row wins so its answer draft survives.
      const remoteParts = [
        ...((sharedStandingsRes.data ?? []) as Array<Record<string, unknown>>),
        ...((participationsRes.data ?? []) as Array<Record<string, unknown>>),
      ] as Array<{
        id: string;
        season_id: string;
        user_id: string;
        student_id: string;
        league_tier: string;
        attempt_status: 'in_progress' | 'submitted';
        score: number;
        correct_count: number;
        incorrect_count: number;
        unanswered_count: number;
        completion_time_ms: number;
        responses?: ZustudyLeagueParticipationRecord['responses'];
        started_at: string;
        submitted_at?: string | null;
      }>;

      if ((!participationsRes.error && Array.isArray(participationsRes.data))
          || (!sharedStandingsRes.error && Array.isArray(sharedStandingsRes.data))) {
        const localParts = leagueParticipationsStore.read() ?? [];
        const allSeasons = leagueSeasonsStore.read() ?? [];
        const seasonsById = new Map(allSeasons.map((s) => [s.id, s]));
        const byComposite = new Map<string, ZustudyLeagueParticipationRecord>();
        for (const p of localParts) {
          if (import.meta.env.MODE === 'test' || (p.userId === userId ? Boolean(participationsRes.error) : Boolean(sharedStandingsRes.error))) byComposite.set(`${p.seasonId}::${p.userId}`, p);
        }
        for (const row of remoteParts) {
          const key = `${row.season_id}::${row.user_id}`;
          const existing = byComposite.get(key);
          const matchedSeason = seasonsById.get(row.season_id);
          const inferredType: 'weekly' | 'biweekly' =
            matchedSeason?.type ??
            existing?.seasonType ??
            (row.season_id.includes('biweekly') ? 'biweekly' : 'weekly');
          const mapped: ZustudyLeagueParticipationRecord = {
            id: row.id,
            seasonId: row.season_id,
            seasonType: inferredType,
            seasonNumber: matchedSeason?.seasonNumber ?? existing?.seasonNumber ?? 1,
            seasonTitle:
              matchedSeason?.title ??
              existing?.seasonTitle ??
              (inferredType === 'biweekly'
                ? 'Biweekly ZUSTUDY League'
                : 'Weekly ZUSTUDY League'),
            userId: row.user_id,
            studentId: row.student_id,
            leagueTier: (row.league_tier as LeagueTierName) || INITIAL_LEAGUE_TIER,
            attemptStatus: row.attempt_status,
            score: Number(row.score ?? 0),
            maxScore: existing?.maxScore ?? 100,
            correctCount: Number(row.correct_count ?? 0),
            incorrectCount: Number(row.incorrect_count ?? 0),
            unansweredCount: Number(row.unanswered_count ?? 40),
            completionTimeMs: Number(row.completion_time_ms ?? 0),
            responses: (row.responses ?? {}) as ZustudyLeagueParticipationRecord['responses'],
            currentQuestionIndex: existing?.currentQuestionIndex ?? 0,
            startedAt: row.started_at,
            submittedAt: row.submitted_at ?? null,
          };
          if (
            !existing ||
            mapped.attemptStatus === 'submitted' ||
            existing.attemptStatus !== 'submitted'
          ) {
            byComposite.set(key, mapped);
          }
        }
        leagueParticipationsStore.write(Array.from(byComposite.values()));
      }

      return {
        synced: errors.length === 0,
        errors,
        leaderboardProfiles: mergedProfiles,
      };
    } catch (err) {
      recordError('syncLeagueFromSupabase', err);
      return {
        synced: false,
        errors,
        leaderboardProfiles: localProfilesFallback,
      };
    }
  },

  async getMatchmakingQueue(): Promise<MatchmakingQueueRecord[]> {
    return matchmakingQueueStore.read() ?? [];
  },

  /**
   * Saves a matchmaking queue entry atomically:
   * - Enforces idempotencyKey deduplication
   * - Ensures at most ONE active `'searching'` entry per userId
   */
  async saveMatchmakingQueueEntry(
    entry: MatchmakingQueueRecord,
  ): Promise<MatchmakingQueueRecord> {
    const all = await this.getMatchmakingQueue();

    if (entry.idempotencyKey && entry.status === 'searching') {
      const dupByKey = all.find(
        (q) =>
          q.idempotencyKey === entry.idempotencyKey &&
          q.userId === entry.userId &&
          q.status === 'searching',
      );
      if (dupByKey) {
        return dupByKey;
      }
    }

    const cleaned = all.map((q) => {
      if (q.id === entry.id) return entry;
      // Cancel any other lingering 'searching' entries for this same user when inserting/updating a new searching entry
      if (
        entry.status === 'searching' &&
        q.userId === entry.userId &&
        q.status === 'searching'
      ) {
        return { ...q, status: 'cancelled' as const };
      }
      return q;
    });

    const exists = cleaned.some((q) => q.id === entry.id);
    const next = exists ? cleaned : [entry, ...cleaned];
    matchmakingQueueStore.write(next);
    return entry;
  },

  async getActiveQueueEntryForUser(
    userId: string,
    nowMs: number = Date.now(),
  ): Promise<MatchmakingQueueRecord | null> {
    const all = await this.getMatchmakingQueue();
    const found = all.find(
      (q) =>
        q.userId === userId &&
        q.status === 'searching' &&
        new Date(q.expiresAt).getTime() > nowMs,
    );
    return found ?? null;
  },

  async cancelMatchmakingForUser(userId: string, queueId?: string): Promise<void> {
    const all = await this.getMatchmakingQueue();
    const next = all.map((q) =>
      q.userId === userId && q.status === 'searching'
        ? { ...q, status: 'cancelled' as const }
        : q,
    );
    matchmakingQueueStore.write(next);

    if (isLeagueUuid(userId) && isSupabaseConfigured()) {
      await this.cancelRemoteMatchmaking(queueId);
    }
  },

  /**
   * Server-authoritative atomic enqueue RPC (`enqueue_knockout_matchmaking`).
   * Immediately pairs compatible real players (`+-150` rating preferred); NEVER assigns a bot at 0s.
   */
  async enqueueRemoteMatchmaking(params: {
    idempotencyKey?: string;
    questionIds?: string[];
  }): Promise<{
    supported: boolean;
    status?: 'searching' | 'matched' | 'cancelled' | 'expired';
    matchType?: 'real' | 'bot' | null;
    queueId?: string;
    matchId?: string;
    createdAt?: string;
    expiresAt?: string;
    elapsedSeconds?: number;
    match?: Record<string, unknown> | null;
    error?: string;
  }> {
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.rpc !== 'function') {
      return { supported: false };
    }
    try {
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<{ data: Record<string, unknown> | null; error: { code?: string; message?: string } | null }>;
        }
      ).rpc('enqueue_knockout_matchmaking', {
        p_idempotency_key: params.idempotencyKey ?? null,
        p_question_ids: params.questionIds ?? [],
      });
      if (error) {
        const msg = error.message ?? '';
        if (
          error.code === 'PGRST202' ||
          error.code === '42883' ||
          /could not find the function|does not exist/i.test(msg)
        ) {
          return { supported: false, error: msg };
        }
        return { supported: true, error: msg || 'Matchmaking enqueue failed' };
      }
      if (!data) return { supported: true, error: 'Empty matchmaking response' };
      return {
        supported: true,
        status: data.status as 'searching' | 'matched' | 'cancelled' | 'expired',
        matchType: (data.match_type as 'real' | 'bot' | null) ?? null,
        queueId: typeof data.queue_id === 'string' ? data.queue_id : undefined,
        matchId: typeof data.match_id === 'string' ? data.match_id : undefined,
        createdAt: typeof data.created_at === 'string' ? data.created_at : undefined,
        expiresAt: typeof data.expires_at === 'string' ? data.expires_at : undefined,
        elapsedSeconds:
          typeof data.elapsed_seconds === 'number' ? data.elapsed_seconds : 0,
        match: (data.match as Record<string, unknown> | null) ?? null,
      };
    } catch (err) {
      return {
        supported: false,
        error: err instanceof Error ? err.message : 'Network error',
      };
    }
  },

  /**
   * Server-authoritative polling RPC (`poll_knockout_matchmaking`).
   * Server enforces: 0-15s real players ONLY; >=15s real-first then calibrated bot fallback.
   */
  async pollRemoteMatchmaking(params: {
    queueId: string;
    questionIds?: string[];
    fallbackBotId?: string;
  }): Promise<{
    supported: boolean;
    status?: 'searching' | 'matched' | 'cancelled' | 'expired';
    matchType?: 'real' | 'bot' | null;
    queueId?: string;
    matchId?: string;
    elapsedSeconds?: number;
    realOnlyWindow?: boolean;
    botProfile?: Record<string, unknown> | null;
    match?: Record<string, unknown> | null;
    error?: string;
  }> {
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.rpc !== 'function') {
      return { supported: false };
    }
    try {
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<{ data: Record<string, unknown> | null; error: { code?: string; message?: string } | null }>;
        }
      ).rpc('poll_knockout_matchmaking', {
        p_queue_id: params.queueId,
        p_question_ids: params.questionIds ?? [],
        p_fallback_bot_id: params.fallbackBotId ?? null,
      });
      if (error) {
        const msg = error.message ?? '';
        if (
          error.code === 'PGRST202' ||
          error.code === '42883' ||
          /could not find the function|does not exist/i.test(msg)
        ) {
          return { supported: false, error: msg };
        }
        return { supported: true, error: msg || 'Matchmaking poll failed' };
      }
      if (!data) return { supported: true, error: 'Empty matchmaking poll response' };
      return {
        supported: true,
        status: data.status as 'searching' | 'matched' | 'cancelled' | 'expired',
        matchType: (data.match_type as 'real' | 'bot' | null) ?? null,
        queueId: typeof data.queue_id === 'string' ? data.queue_id : undefined,
        matchId: typeof data.match_id === 'string' ? data.match_id : undefined,
        elapsedSeconds:
          typeof data.elapsed_seconds === 'number' ? data.elapsed_seconds : 0,
        realOnlyWindow: Boolean(data.real_only_window),
        botProfile: (data.bot_profile as Record<string, unknown> | null) ?? null,
        match: (data.match as Record<string, unknown> | null) ?? null,
      };
    } catch (err) {
      return {
        supported: false,
        error: err instanceof Error ? err.message : 'Network error',
      };
    }
  },

  async cancelRemoteMatchmaking(queueId?: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.rpc !== 'function') return;
    try {
      await (
        supabase as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<{ error: unknown }>;
        }
      ).rpc('cancel_knockout_matchmaking', {
        p_queue_id: queueId ?? null,
      });
    } catch {
      // Non-blocking cancellation cleanup
    }
  },

  async resolveRemoteOpponentProfile(
    opponentUserId: string,
  ): Promise<LeagueProfileRecord | null> {
    const allLocal = leagueProfilesStore.read() ?? [];
    const localHit = allLocal.find((p) => p.userId === opponentUserId);
    const supabase = getSupabaseClient();
    if (!supabase || !isLeagueUuid(opponentUserId)) {
      return localHit ?? null;
    }
    try {
      const { data } = await supabase
        .from('league_profiles')
        .select('*')
        .eq('user_id', opponentUserId)
        .maybeSingle();
      if (data) {
        const row = data as {
          user_id: string;
          student_id?: string | null;
          rating?: number | null;
          tier?: string | null;
          wins?: number | null;
          losses?: number | null;
          draws?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        const rating = Number(row.rating ?? INITIAL_LEAGUE_RATING);
        return {
          userId: row.user_id,
          studentId:
            row.student_id?.trim() ||
            generatePermanentStudentId({ existingStudentIds: new Set(), seed: row.user_id }),
          rating,
          tier: (row.tier as LeagueTierName) || getLeagueTierName(rating),
          wins: Number(row.wins ?? 0),
          losses: Number(row.losses ?? 0),
          draws: Number(row.draws ?? 0),
          createdAt: row.created_at ?? new Date().toISOString(),
          updatedAt: row.updated_at ?? new Date().toISOString(),
        };
      }
    } catch {
      // fall through
    }
    return localHit ?? null;
  },

  /**
   * Server-backed live scores, forfeits, and authoritative answer submission.
   */
  async submitRemoteKnockoutAnswer(matchId: string, questionIndex: number, selectedOptionId: string | null): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase || !isLeagueUuid(matchId)) throw new Error('Server Knockout is unavailable');
    const optionLetter = selectedOptionId ? selectedOptionId.replace(/^opt_/i, '').toUpperCase() : null;
    const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{data: unknown; error: {message: string}|null}>;
    const { error } = await rpc('submit_knockout_answer', {
      p_match_id: matchId,
      p_question_index: questionIndex,
      p_selected_option_id: optionLetter,
    });
    if (error) throw new Error(error.message || 'Unable to submit Knockout answer');
  },

  async finishRemoteKnockoutMatch(matchId: string, forfeit: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase || !isLeagueUuid(matchId)) throw new Error('Server Knockout is unavailable');
    const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{data: unknown; error: {message: string}|null}>;
    const { error } = await rpc('finish_knockout_match_server', {
      p_match_id: matchId,
      p_forfeit: forfeit,
    });
    if (error) throw new Error(error.message || 'Unable to finalize Knockout match');
  },

  async syncRemoteKnockoutMatch(match: KnockoutMatchRecord): Promise<KnockoutMatchRecord> {
    const supabase = getSupabaseClient();
    if (!supabase || !isLeagueUuid(match.id)) return match;
    const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{data: unknown; error: {message: string}|null}>;
    const { data, error } = await rpc('get_knockout_live_state', { p_match_id: match.id });
    if (error) throw new Error(error.message || 'Unable to synchronize Knockout match');
    const state = data as unknown as {
      match?: Record<string, unknown>;
      participant_one_answers?: Array<Record<string, unknown>>;
      participant_two_answers?: Array<Record<string, unknown>>;
      participant_one_rating?: number;
      participant_two_rating?: number;
    } | null;
    if (!state?.match) throw new Error('Server returned an empty Knockout match');
    const row = state.match;
    const actorIsP1 = row.participant_one_id === match.participantOneId;
    const serverP1 = String(row.participant_one_id ?? '');
    const serverP2 = row.participant_two_id ? String(row.participant_two_id) : String(row.virtual_opponent_id ?? '');
    if (match.participantOneId !== serverP1 && match.participantOneId !== serverP2) {
      throw new Error('Local Knockout identity does not match the server');
    }
    const ownAnswers = hydrateServerKnockoutAnswers(match.id,
      actorIsP1 ? state.participant_one_answers : state.participant_two_answers,
      match.participantOneId,
    );
    const opponentAnswers = hydrateServerKnockoutAnswers(match.id,
      actorIsP1 ? state.participant_two_answers : state.participant_one_answers,
      actorIsP1 ? serverP2 : serverP1,
    );
    const serverQuestionIds = Array.isArray(row.question_ids) ? row.question_ids.map(String) : [];
    // Only a fully hydrated snapshot from the *same* server match is reusable.
    // A local demo question with a matching length is not sufficient.
    let questionSnapshots = match.questionSnapshots;
    const isCompleted = row.status === 'completed';
    const snapshotsMatchServer = questionSnapshots.length === serverQuestionIds.length
      && serverQuestionIds.length === 15
      && questionSnapshots.every((q, i) => q.questionId === serverQuestionIds[i] && q.options.length === 4);

    // The server RPC intentionally returns zero rows during countdown.
    // In-flight matchmaking and live-answer polling can overlap; zero rows
    // during countdown is not evidence that the server question bank is empty.
    if (!snapshotsMatchServer || (isCompleted && !serverQuestionIds.some(id=>id.startsWith('kv2_')) && questionSnapshots.some(q=>!hasUsableAnswer(q)))) {
      const serverReadyAt = Date.parse(String(row.countdown_ends_at ?? row.started_at));
      if (Number.isFinite(serverReadyAt) && Date.now() < serverReadyAt) {
        questionSnapshots = [];
      } else {
        const { data: safeQuestions, error: questionError } = await rpc('get_knockout_match_questions_safe', { p_match_id: match.id });
        if (questionError) throw new Error(questionError.message);
        const sorted = (safeQuestions ?? []) as unknown as Array<{
        question_index: number; question_id: string; category: string; difficulty: string;
        statement_en: string; statement_hi: string; correct_option?: string | null; options_json: Array<{
          letter: string; text_en: string; text_hi: string;
        }>;
      }>;
        if (sorted.length !== serverQuestionIds.length) {
          // Countdown protection returns an empty result. A short server/client
          // clock skew or an in-flight request must not be treated as corruption.
          if (sorted.length === 0 && Date.now() < serverReadyAt + 4000) {
            questionSnapshots = [];
          } else {
            throw new Error('Server question payload mismatch: expected ' + serverQuestionIds.length
              + ' questions, received ' + sorted.length + '. Check assigned question IDs and safe-question RPC.');
          }
        } else {
          questionSnapshots = sorted.sort((a,b) => a.question_index - b.question_index).map(q => ({
        questionId: q.question_id, version: 1, type: 'single_choice' as const,
        difficulty: q.difficulty as 'easy' | 'medium' | 'hard',
        language: 'en' as const, subjectId: 'league_bank_knockout_1v1',
        subjectName: '1v1 Knockout Question Bank',
        topicId: 'league_cat_' + q.category.toLowerCase().replace(/[^a-z0-9]+/g,'_'),
        topicCode: q.question_id, topicName: q.category,
        statement: q.statement_en, statementHi: q.statement_hi,
        options: (q.options_json ?? []).map(o => ({
          id: 'opt_' + o.letter.toLowerCase(), text: o.text_en, textHi: o.text_hi,
        })),
        optionOrderIds: (q.options_json ?? []).map(o => 'opt_' + o.letter.toLowerCase()),
        answerSnapshot: { kind: 'single_choice' as const, correctOptionId: isCompleted && q.correct_option && /^[ABCD]$/.test(q.correct_option) ? 'opt_' + q.correct_option.toLowerCase() : '__server_only__' },
        explanation: '', explanationHi: '', examCategoryIds: [], examNames: [],
        estimatedSeconds: 8, tags: [q.category], marks: 100, negativeMarks: 25,
          }));
        }
      }
    }
    if (isCompleted && serverQuestionIds.some(id => id.startsWith('kv2_'))) {
      try {
        const review = await fetchCompletedKnockoutReview(match.id, serverQuestionIds);
        const byId = new Map(review.map(e => [e.question_id,e]));
        questionSnapshots = questionSnapshots.map(q=>applyKnockoutReview(q,byId.get(q.questionId)!));
      } catch (err) {
        // Preserve protected snapshots on failure; Revision must never grade them.
        console.warn('[league] Completed answer review unavailable:',err);
        questionSnapshots = questionSnapshots.map(q=>hasUsableAnswer(q) && q.explanation ? q : {...q,answerSnapshot:{kind:'single_choice' as const,correctOptionId:'__server_only__'}});
      }
    }
    const start = String(row.started_at ?? match.startedAt);
    const end = String(row.ends_at ?? match.endsAt);
    const status = String(row.status ?? match.status) as KnockoutMatchRecord['status'];
    const changes = (row.rating_changes ?? {}) as Record<string, unknown>;
    const ownBefore = Number(changes[actorIsP1 ? 'playerOneRatingBefore' : 'playerTwoRatingBefore'] ?? match.participantOneRating);
    const oppBefore = Number(changes[actorIsP1 ? 'playerTwoRatingBefore' : 'playerOneRatingBefore'] ?? match.participantTwoRating);
    const next: KnockoutMatchRecord = {
      ...match, isFriendly: Boolean(row.is_friendly), questionIds: serverQuestionIds, questionSnapshots,
      participantOneRating: ownBefore,
      participantTwoRating: row.is_virtual_opponent
        ? Number(state.participant_two_rating ?? oppBefore) : oppBefore,
      participantTwoId: row.is_virtual_opponent
        ? String(row.virtual_opponent_id ?? 'virtual_' + match.id) : match.participantTwoId,
      participantTwoStudentId: row.is_virtual_opponent
        ? String(row.participant_two_student_id ?? match.participantTwoStudentId) : match.participantTwoStudentId,
      participantTwoTier: row.is_virtual_opponent
        ? getLeagueTierName(Number(state.participant_two_rating ?? oppBefore)) : match.participantTwoTier,
      participantOneAnswers: ownAnswers, participantTwoScheduledAnswers: opponentAnswers,
      startedAt: start, startedAtMs: Date.parse(start), endsAt: end, endsAtMs: Date.parse(end),
      countdownEndsAt: row.countdown_ends_at ? String(row.countdown_ends_at) : null,
      countdownEndsAtMs: row.countdown_ends_at ? Date.parse(String(row.countdown_ends_at)) : undefined,
      status, lifecycleState: status === 'in_progress' ? match.lifecycleState : 'match_completed',
      endedAt: row.ended_at ? String(row.ended_at) : null,
      endedReason: (row.ended_reason as KnockoutMatchRecord['endedReason']) ?? null,
      winnerId: row.winner_id ? String(row.winner_id) : null,
      finalizedAt: row.finalized_at ? String(row.finalized_at) : null,
      finalizationLock: Boolean(row.finalization_lock),
    };
    if (status === 'completed') {
      const reason = next.endedReason ?? 'timer_expired';
      const localResult = finalizeKnockoutMatch({ match: { ...next, status: 'in_progress', finalSummary: null }, endedReason: reason, nowMs: Date.parse(next.endedAt ?? end) });
      const ownAfter = Number(changes[actorIsP1 ? 'playerOneRatingAfter' : 'playerTwoRatingAfter'] ?? state[actorIsP1 ? 'participant_one_rating' : 'participant_two_rating'] ?? ownBefore);
      const oppAfter = Number(changes[actorIsP1 ? 'playerTwoRatingAfter' : 'playerOneRatingAfter'] ?? state[actorIsP1 ? 'participant_two_rating' : 'participant_one_rating'] ?? oppBefore);
      const outcome = next.winnerId === null ? 'draw' : next.winnerId === next.participantOneId ? 'win' : 'loss';
      next.finalSummary = localResult.finalSummary ? {
        playerOne: { ...localResult.finalSummary.playerOne, ratingBefore: ownBefore, ratingAfter: ownAfter, ratingDelta: ownAfter - ownBefore },
        playerTwo: { ...localResult.finalSummary.playerTwo, ratingBefore: oppBefore, ratingAfter: oppAfter, ratingDelta: oppAfter - oppBefore },
      } : null;
      next.outcomeForPlayerOne = outcome;
      next.ratingApplied = !next.isFriendly;
      next.lifecycleState = 'result_displayed';
    }
    const {data: session} = await supabase.auth.getSession();
    if (session.session?.user.id !== match.participantOneId) throw new Error('Knockout account changed during synchronization');
    await this.saveKnockoutMatch(next);
    return next;
  },

  async getAllKnockoutMatches(): Promise<KnockoutMatchRecord[]> {
    const raw = knockoutMatchesStore.read() ?? [];
    const pruned = pruneKnockoutMatchesToMaxSeven(raw);
    if (pruned.length !== raw.length) {
      knockoutMatchesStore.write(pruned);
    }
    return pruned;
  },

  async getKnockoutMatchById(
    matchId: string,
  ): Promise<KnockoutMatchRecord | null> {
    const matches = await this.getAllKnockoutMatches();
    return matches.find((m) => m.id === matchId) ?? null;
  },

  async getActiveKnockoutMatchForUser(
    userId: string,
  ): Promise<KnockoutMatchRecord | null> {
    const matches = await this.getAllKnockoutMatches();
    return (
      matches.find(
        (m) =>
          m.participantOneId === userId && m.status === 'in_progress',
      ) ?? null
    );
  },

  async abandonStaleActiveMatchesForUser(userId: string): Promise<void> {
    const all = await this.getAllKnockoutMatches();
    let changed = false;
    const next = all.map((m) => {
      if (m.participantOneId === userId && m.status === 'in_progress') {
        changed = true;
        return {
          ...m,
          status: 'abandoned' as const,
          lifecycleState: 'match_completed' as const,
        };
      }
      return m;
    });
    if (changed) {
      knockoutMatchesStore.write(pruneKnockoutMatchesToMaxSeven(next));
    }
  },

  async saveKnockoutMatch(
    match: KnockoutMatchRecord,
  ): Promise<KnockoutMatchRecord> {
    const all = knockoutMatchesStore.read() ?? [];
    const next = pruneKnockoutMatchesToMaxSeven([
      match,
      ...all.filter((m) => m.id !== match.id),
    ]);
    knockoutMatchesStore.write(next);
    return match;
  },

  /**
   * Idempotently applies the Elo rating delta from a completed 1v1 Knockout match.
   * Ensures latest rating and W/L/D counters are updated at most once per matchId
   * without storing 1v1 rating history.
   */
  async applyCompletedMatchRatingOnce(
    match: KnockoutMatchRecord,
  ): Promise<{
    profile: LeagueProfileRecord;
    match: KnockoutMatchRecord;
  }> {
    const profile = await this.ensureLeagueProfile({
      userId: match.participantOneId,
    });
    if (
      match.isFriendly ||
      match.status !== 'completed' ||
      !match.finalSummary ||
      !match.outcomeForPlayerOne
    ) {
      return { profile, match };
    }

    const storedMatch = await this.getKnockoutMatchById(match.id);
    if (match.ratingApplied || storedMatch?.ratingApplied) {
      return {
        profile,
        match: match.ratingApplied
          ? match
          : { ...match, ratingApplied: true },
      };
    }

    const p1Summary = match.finalSummary.playerOne;
    const outcome = match.outcomeForPlayerOne;
    const nowIso = match.endedAt ?? new Date().toISOString();

    const newRating = Math.max(0, p1Summary.ratingAfter);
    const newTier = getLeagueTierName(newRating);

    const updatedProfile: LeagueProfileRecord = {
      ...profile,
      rating: newRating,
      tier: newTier,
      wins: profile.wins + (outcome === 'win' ? 1 : 0),
      losses: profile.losses + (outcome === 'loss' ? 1 : 0),
      draws: profile.draws + (outcome === 'draw' ? 1 : 0),
      updatedAt: nowIso,
    };

    const allProfiles = await this.getAllProfiles();
    leagueProfilesStore.write(
      allProfiles.map((p) =>
        p.userId === updatedProfile.userId ? updatedProfile : p,
      ),
    );

    const updatedMatch: KnockoutMatchRecord = {
      ...match,
      ratingApplied: true,
      lifecycleState: 'result_displayed',
    };
    await this.saveKnockoutMatch(updatedMatch);

    // Persist completed match + Elo rating update atomically to Supabase via RPC
    if (isSupabaseConfigured() && isLeagueUuid(updatedProfile.userId)) {
      const supabase = getSupabaseClient();
      if (supabase && typeof supabase.rpc === 'function') {
        try {
          const rpcMatchId = isLeagueUuid(updatedMatch.id)
            ? updatedMatch.id
            : generateLeagueUuid();
          const rpcCall = supabase.rpc as unknown as (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<{ error: { code?: string; message?: string } | null }>;

          const { error } = await rpcCall('record_knockout_match_result', {
            p_match_id: rpcMatchId,
            p_participant_one_id: updatedProfile.userId,
            p_participant_one_student_id: updatedProfile.studentId,
            p_participant_two_id:
              !updatedMatch.isVirtualOpponent &&
              isLeagueUuid(updatedMatch.participantTwoId)
                ? updatedMatch.participantTwoId
                : null,
            p_virtual_opponent_id: updatedMatch.isVirtualOpponent
              ? updatedMatch.participantTwoId
              : null,
            p_participant_two_student_id: updatedMatch.participantTwoStudentId,
            p_is_virtual_opponent: Boolean(updatedMatch.isVirtualOpponent),
            p_question_ids: updatedMatch.questionSnapshots.map((q) => q.questionId),
            p_started_at: updatedMatch.startedAt,
            p_ends_at: updatedMatch.endsAt,
            p_ended_at: nowIso,
            p_ended_reason: updatedMatch.endedReason ?? 'all_answered',
            p_winner_id: updatedMatch.winnerId ?? null,
            p_outcome: outcome,
            p_previous_rating: profile.rating,
            p_new_rating: newRating,
            p_change_amount: newRating - profile.rating,
            p_previous_tier: profile.tier,
            p_new_tier: newTier,
            p_opponent_rating: updatedMatch.participantTwoRating,
            p_final_scores: {
              ...updatedMatch.finalSummary,
              outcomeForPlayerOne: outcome,
            },
            p_rating_changes: {
              outcome,
              playerOneRatingBefore: profile.rating,
              playerOneRatingAfter: newRating,
              playerOneTierBefore: profile.tier,
              playerOneTierAfter: newTier,
              playerTwoRatingBefore: updatedMatch.participantTwoRating,
              playerTwoTierBefore: updatedMatch.participantTwoTier,
            },
          });

          if (error) {
            console.error(
              '[league] Remote knockout result persistence failed:',
              error,
            );
          }
        } catch (err) {
          console.error(
            '[league] Unexpected error persisting knockout match result:',
            err,
          );
        }
      }
    }

    return {
      profile: updatedProfile,
      match: updatedMatch,
    };
  },

  /**
   * Synchronizes Weekly and Biweekly League seasons:
   * - Updates time-based statuses (active -> completed).
   * - Activates any scheduled content batches whose scheduledAt <= nowMs.
   * - On clean initial boot (0 existing seasons of a type), provisions initial Season #1
   *   exclusively from the independent weekly_league / biweekly_league question banks.
   * - When an existing season expires without a new valid 40-question scheduled batch or 40
   *   unused published questions, NEVER silently reuses old season questions or Subject MCQs!
   */
  async ensureActiveLeagueSeasons(
    nowMs: number = Date.now(),
  ): Promise<ZustudyLeagueSeasonRecord[]> {
    const stored = leagueSeasonsStore.read() ?? [];
    // Online ranked seasons must be published on the server. A locally
    // generated season cannot be entered through the secure exam RPC.
    if (isSupabaseConfigured() && import.meta.env.MODE !== 'test') {
      const client = getSupabaseClient();
      if (client) {
        const { data: auth } = await client.auth.getSession();
        if (auth.session) {
          // Activate any due scheduled batches or due upcoming seasons on the server first
          if (typeof client.rpc === 'function') {
            try {
              const rpc = client.rpc.bind(client) as unknown as (
                fn: string,
              ) => Promise<{ error?: unknown }>;
              await rpc('activate_due_scheduled_league_content');
            } catch {
              // Best-effort RPC invocation; falls back to client-side evaluation if RPC is unavailable
            }
          }

          const { data, error } = await client
            .from('league_seasons')
            .select('*')
            .order('start_at', { ascending: false });
          if (error) {
            return stored.map((s) => ({
              ...s,
              status: s.status === 'active' ? ('upcoming' as const) : s.status,
            }));
          }
          const canonical: ZustudyLeagueSeasonRecord[] = [];
          // The hand-maintained Supabase schema does not describe every League table.
          // Narrow the remote payload at this boundary instead of letting select('*')
          // infer never[] or weakening the rest of the repository to any.
          type RemoteSeasonRow = {
            id: string;
            type: 'weekly' | 'biweekly';
            season_number: number;
            title: string;
            start_at: string;
            end_at: string;
            timezone: string | null;
            status: ZustudyLeagueSeasonRecord['status'];
            question_ids: unknown;
            is_locked: boolean;
            created_by: string | null;
            created_at: string;
            updated_at: string;
          };
          const remoteRows = (data ?? []) as unknown as RemoteSeasonRow[];
          for (const row of remoteRows) {
            const old = stored.find((s) => s.id === row.id);
            const type = row.type as 'weekly' | 'biweekly';
            const bankId =
              type === 'weekly' ? 'weekly_league' : 'biweekly_league';
            const ids = Array.isArray(row.question_ids)
              ? row.question_ids.filter(
                  (id): id is string => typeof id === 'string',
                )
              : [];
            const snapshots: ZustudyLeagueSeasonRecord['questionSnapshots'] =
              old?.questionSnapshots ?? [];
            const inWindow =
              Date.parse(row.start_at) <= nowMs &&
              nowMs < Date.parse(row.end_at);
            const hasValidQuestions =
              ids.length === 40 && new Set(ids).size === 40;
            const status =
              row.status === 'archived'
                ? 'archived'
                : nowMs >= Date.parse(row.end_at)
                  ? 'completed'
                  : (row.status === 'active' || row.status === 'upcoming') &&
                      inWindow &&
                      hasValidQuestions
                    ? 'active'
                    : 'upcoming';
            canonical.push({
              ...old,
              id: row.id,
              type,
              seasonNumber: row.season_number,
              title: row.title,
              startAt: row.start_at,
              endAt: row.end_at,
              timezone: row.timezone || 'Asia/Kolkata',
              status,
              bankId,
              questionIds: ids,
              questionSnapshots: snapshots,
              difficultyDistribution: old?.difficultyDistribution ?? {
                easy: 12,
                medium: 20,
                hard: 8,
              },
              isLocked: row.is_locked,
              createdBy: row.created_by ?? 'system',
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            });
          }

          // Also activate any locally scheduled batches whose scheduledAt <= nowMs < seasonEndAt
          // if no active season of that type exists yet (and sync to server if admin).
          const localBatches = leagueQuestionBankService
            .getScheduledBatches()
            .filter((b) => b.status === 'scheduled')
            .sort(
              (a, b) =>
                new Date(a.scheduledAt).getTime() -
                new Date(b.scheduledAt).getTime(),
            );
          for (const batch of localBatches) {
            const dueMs = new Date(batch.scheduledAt).getTime();
            const endMs = new Date(batch.seasonEndAt).getTime();
            if (endMs <= nowMs) {
              leagueQuestionBankService.markScheduledBatchCancelled(batch.id);
              continue;
            }
            if (dueMs > nowMs) continue;
            const activeOfType = canonical.find(
              (s) =>
                s.type === batch.seasonType &&
                s.status === 'active' &&
                new Date(s.endAt).getTime() > nowMs,
            );
            const alreadyCreated = canonical.some(
              (s) =>
                s.scheduledBatchId === batch.id ||
                (s.type === batch.seasonType &&
                  s.seasonNumber === batch.seasonNumber &&
                  s.status === 'active' &&
                  s.startAt === batch.seasonStartAt),
            );
            if (alreadyCreated) {
              const matched = canonical.find(
                (s) =>
                  s.scheduledBatchId === batch.id ||
                  (s.type === batch.seasonType &&
                    s.seasonNumber === batch.seasonNumber &&
                    s.startAt === batch.seasonStartAt),
              );
              if (matched) {
                leagueQuestionBankService.markScheduledBatchActivated(
                  batch.id,
                  matched.id,
                );
              }
              continue;
            }
            if (activeOfType) {
              if (dueMs < new Date(activeOfType.endAt).getTime()) {
                leagueQuestionBankService.markScheduledBatchCancelled(batch.id);
              }
              continue;
            }
            try {
              const maxSeasonNum = canonical
                .filter((s) => s.type === batch.seasonType)
                .reduce((m, s) => Math.max(m, s.seasonNumber), 0);
              const targetNum = canonical.some(
                (s) =>
                  s.type === batch.seasonType &&
                  s.seasonNumber === batch.seasonNumber,
              )
                ? maxSeasonNum + 1
                : batch.seasonNumber;
              const created = await createDefaultLeagueSeason({
                type: batch.seasonType,
                seasonNumber: targetNum,
                title: batch.title,
                startAt: batch.seasonStartAt,
                endAt: batch.seasonEndAt,
                questionIds: batch.questionIds,
                scheduledBatchId: batch.id,
                createdBy: batch.createdBy,
                nowMs,
              });
              canonical.unshift(created);
              leagueQuestionBankService.markScheduledBatchActivated(
                batch.id,
                created.id,
              );
              try {
                await this.saveSeason(created);
              } catch {
                // Non-admin clients cannot write seasons remotely; local activation still reflects for the admin session
              }
            } catch {
              // Ignore invalid batch
            }
          }

          leagueSeasonsStore.write(canonical);
          return canonical;
        }
      }
    }
    let modified = false;

    const refreshed = stored.map((s) => {
      const nextStatus = resolveSeasonStatusByTime(s, nowMs);
      if (nextStatus !== s.status) {
        modified = true;
        return {
          ...s,
          status: nextStatus,
          updatedAt: new Date(nowMs).toISOString(),
        };
      }
      return s;
    });

    // 1. Activate any scheduled batches whose activation timestamp is due (scheduledAt <= nowMs < seasonEndAt)
    //    in chronological order, only when no active season of that type is currently running.
    const scheduledBatches = [...leagueQuestionBankService.getScheduledBatches()].sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );
    for (const batch of scheduledBatches) {
      if (batch.status !== 'scheduled') continue;
      const dueMs = new Date(batch.scheduledAt).getTime();
      const endMs = new Date(batch.seasonEndAt).getTime();
      if (endMs <= nowMs) {
        leagueQuestionBankService.markScheduledBatchCancelled(batch.id);
        modified = true;
        continue;
      }

      const alreadyCreated = refreshed.some(
        (s) => s.scheduledBatchId === batch.id,
      );
      if (alreadyCreated) continue;

      const activeOfType = refreshed.find(
        (s) =>
          s.type === batch.seasonType &&
          s.status === 'active' &&
          new Date(s.endAt).getTime() > nowMs,
      );
      if (activeOfType) {
        if (dueMs < new Date(activeOfType.endAt).getTime()) {
          leagueQuestionBankService.markScheduledBatchCancelled(batch.id);
          modified = true;
        }
        continue;
      }
      if (dueMs > nowMs) continue;

      const existingOfType = refreshed.filter(
        (s) => s.type === batch.seasonType,
      );
      const maxSeasonNum = existingOfType.reduce(
        (m, s) => Math.max(m, s.seasonNumber),
        0,
      );
      const hasDuplicateSeasonNum = existingOfType.some(
        (s) => s.seasonNumber === batch.seasonNumber,
      );
      const targetSeasonNumber = hasDuplicateSeasonNum
        ? maxSeasonNum + 1
        : batch.seasonNumber;
      const targetTitle =
        hasDuplicateSeasonNum &&
        /^(Weekly|Biweekly) League(?:\s*[-—]\s*Season\s+\d+)?$/i.test(
          batch.title.trim(),
        )
          ? `${batch.seasonType === 'weekly' ? 'Weekly' : 'Biweekly'} League - Season ${targetSeasonNumber}`
          : batch.title;

      try {
        const created = await createDefaultLeagueSeason({
          type: batch.seasonType,
          seasonNumber: targetSeasonNumber,
          title: targetTitle,
          startAt: batch.seasonStartAt,
          endAt: batch.seasonEndAt,
          questionIds: batch.questionIds,
          scheduledBatchId: batch.id,
          createdBy: batch.createdBy,
          nowMs,
        });
        refreshed.unshift(created);
        leagueQuestionBankService.markScheduledBatchActivated(
          batch.id,
          created.id,
        );
        modified = true;
      } catch {
        // Leave batch in scheduled state if invalid (<40 valid questions)
      }
    }

    // 2. For each league type, ensure initial Season #1 on first boot OR activate from
    //    >=40 fresh unused published questions if available; NEVER reuse previous seasons!
    for (const type of ['weekly', 'biweekly'] as const) {
      const existingOfType = refreshed.filter((s) => s.type === type);
      const hasActive = existingOfType.some((s) => s.status === 'active');
      if (hasActive) continue;

      const bankId: 'weekly_league' | 'biweekly_league' =
        type === 'weekly' ? 'weekly_league' : 'biweekly_league';
      const usedQuestionIds = new Set(
        existingOfType.flatMap((s) => s.questionIds),
      );
      const unusedPublished = leagueQuestionBankService
        .getBankQuestions({ bankId, status: 'published' })
        .filter((q) => !usedQuestionIds.has(q.questionId));

      if (unusedPublished.length >= LEAGUE_EXAM_QUESTION_COUNT) {
        const maxSeasonNum = existingOfType.reduce(
          (max, s) => Math.max(max, s.seasonNumber),
          0,
        );
        try {
          const created = await createDefaultLeagueSeason({
            type,
            seasonNumber: maxSeasonNum > 0 ? maxSeasonNum + 1 : undefined,
            excludeQuestionIds: usedQuestionIds,
            nowMs,
          });
          if (!refreshed.some((s) => s.id === created.id)) {
            refreshed.unshift(created);
            modified = true;
          }
        } catch {
          // Do not auto-create invalid season
        }
      }
    }

    if (modified || stored.length === 0) {
      leagueSeasonsStore.write(refreshed);
    }

    return refreshed;
  },

  async getSeasonAvailability(
    nowMs: number = Date.now(),
  ): Promise<LeagueSeasonAvailability> {
    const seasons = await this.ensureActiveLeagueSeasons(nowMs);
    const adminWarnings: string[] = [];

    const checkType = (type: 'weekly' | 'biweekly') => {
      const bankId = type === 'weekly' ? 'weekly_league' : 'biweekly_league';
      const label = type === 'weekly' ? 'Weekly League' : 'Biweekly League';
      const active = seasons.find(
        (s) => s.type === type && s.status === 'active',
      );
      const upcomingBatches = leagueQuestionBankService
        .getScheduledBatches(bankId)
        .filter((b) => b.status === 'scheduled');
      const usedQuestionIds = new Set(
        seasons.filter((s) => s.type === type).flatMap((s) => s.questionIds),
      );
      const unusedValidCount = leagueQuestionBankService
        .getBankQuestions({ bankId, status: 'published' })
        .filter((q) => !usedQuestionIds.has(q.questionId)).length;

      if (!active) {
        const msg = `${label} has no active season. Upload 40 new bilingual questions to ${label} Question Bank and schedule the next season.`;
        adminWarnings.push(msg);
        return { available: false, reason: msg };
      }

      if (
        upcomingBatches.length === 0 &&
        unusedValidCount < LEAGUE_EXAM_QUESTION_COUNT
      ) {
        adminWarnings.push(
          `${label}: Current Season #${active.seasonNumber} has no upcoming 40-question scheduled batch queued (${unusedValidCount}/40 unused questions ready).`,
        );
      }

      return { available: true, reason: undefined };
    };

    const weekly = checkType('weekly');
    const biweekly = checkType('biweekly');

    return {
      weeklyAvailable: weekly.available,
      weeklyReason: weekly.reason,
      biweeklyAvailable: biweekly.available,
      biweeklyReason: biweekly.reason,
      adminWarnings,
    };
  },

  async getAllSeasons(): Promise<ZustudyLeagueSeasonRecord[]> {
    return this.ensureActiveLeagueSeasons();
  },

  async saveSeason(
    season: ZustudyLeagueSeasonRecord,
    adminMeta?: { adminId: string; adminEmail: string; reason?: string },
  ): Promise<ZustudyLeagueSeasonRecord> {
    const all = leagueSeasonsStore.read() ?? [];
    const existing = all.find((s) => s.id === season.id);

    if (
      existing?.isLocked &&
      JSON.stringify(existing.questionIds) !==
        JSON.stringify(season.questionIds)
    ) {
      throw new Error(
        'Cannot modify question set of a locked league season after student participation has started.',
      );
    }

    if (adminMeta && season.status !== 'archived') {
      const bankId: 'weekly_league' | 'biweekly_league' =
        season.type === 'weekly' ? 'weekly_league' : 'biweekly_league';
      const overlap = findOverlappingLeagueSchedule({
        type: season.type,
        startAt: season.startAt,
        endAt: season.endAt,
        seasons: all,
        scheduledBatches: leagueQuestionBankService.getScheduledBatches(bankId),
        excludeSeasonId: season.id,
      });
      if (overlap) {
        throw new Error(
          `Schedule overlaps existing ${season.type} ${overlap.conflictKind === 'season' ? 'season' : 'scheduled batch'} "${overlap.conflictTitle}" (ends ${new Date(overlap.conflictEndAt).toLocaleString()}). Choose a start time on or after ${new Date(overlap.conflictEndAt).toLocaleString()}.`,
        );
      }
    }

    if (isSupabaseConfigured() && import.meta.env.MODE !== 'test') {
      const client = getSupabaseClient();
      if (client && typeof client.rpc === 'function') {
        const bankId: 'weekly_league' | 'biweekly_league' =
          season.type === 'weekly' ? 'weekly_league' : 'biweekly_league';
        const bankQuestions = leagueQuestionBankService.getBankQuestions({
          bankId,
        });
        const qMap = new Map(bankQuestions.map((q) => [q.questionId, q]));
        const resolvedQuestions = season.questionIds
          .map((id) => qMap.get(id))
          .filter((q): q is NonNullable<typeof q> => Boolean(q));

        const rpc = client.rpc.bind(client) as unknown as (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{
          data: unknown;
          error: { code?: string; message?: string } | null;
        }>;
        const { error } = await rpc('admin_save_league_season', {
          p_id: season.id,
          p_type: season.type,
          p_season_number: season.seasonNumber,
          p_title: season.title,
          p_start_at: season.startAt,
          p_end_at: season.endAt,
          p_status: season.status,
          p_question_ids: season.questionIds,
          p_difficulty_distribution: season.difficultyDistribution,
          p_questions: resolvedQuestions.map(serializeLeagueQuestionForRpc),
          p_reason:
            adminMeta?.reason ??
            `Saved ${season.type} league season ${season.id}`,
        });
        if (error) {
          const msg = error.message ?? 'Unable to save league season on server.';
          if (
            error.code !== '42883' &&
            error.code !== 'PGRST202' &&
            !/Could not find the function/i.test(msg)
          ) {
            throw new Error(msg);
          }
          // Fallback to direct table upsert if admin_save_league_season RPC is not yet applied
          const { error: upsertErr } = await (
            client.from('league_seasons') as unknown as {
              upsert: (
                row: Record<string, unknown>,
                opts: { onConflict: string },
              ) => Promise<{ error?: { message?: string } | null }>;
            }
          ).upsert(
            {
              id: season.id,
              type: season.type,
              season_number: season.seasonNumber,
              title: season.title,
              start_at: season.startAt,
              end_at: season.endAt,
              timezone: season.timezone || 'Asia/Kolkata',
              status: season.status,
              question_ids: season.questionIds,
              difficulty_distribution: season.difficultyDistribution,
              is_locked: season.isLocked,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' },
          );
          if (upsertErr && adminMeta) {
            throw new Error(
              upsertErr.message ?? 'Unable to save league season to database.',
            );
          }
        }
      }
    }

    const next = [season, ...all.filter((s) => s.id !== season.id)];
    leagueSeasonsStore.write(next);

    if (adminMeta) {
      await logAdminAction({
        adminId: adminMeta.adminId,
        adminEmail: adminMeta.adminEmail,
        actionType: 'league_season_manage',
        targetType: 'league_season',
        targetId: season.id,
        details: {
          type: season.type,
          seasonNumber: season.seasonNumber,
          title: season.title,
          status: season.status,
          startAt: season.startAt,
          endAt: season.endAt,
          questionCount: season.questionIds.length,
          isLocked: season.isLocked,
        },
        reason:
          adminMeta.reason ?? `Saved ${season.type} league season ${season.id}`,
      });
    }

    return season;
  },

  async getAllParticipations(): Promise<ZustudyLeagueParticipationRecord[]> {
    return leagueParticipationsStore.read() ?? [];
  },

  async saveParticipation(
    participation: ZustudyLeagueParticipationRecord,
  ): Promise<ZustudyLeagueParticipationRecord> {
    const normalized: ZustudyLeagueParticipationRecord = {
      ...participation,
      id: isLeagueUuid(participation.id)
        ? participation.id
        : generateLeagueUuid(),
    };
    const all = await this.getAllParticipations();
    const filtered = all.filter(
      (p) =>
        !(
          p.seasonId === normalized.seasonId &&
          p.userId === normalized.userId
        ) && p.id !== normalized.id,
    );
    // Ranked League results remain invisible locally until their remote
    // server-verified write succeeds; never display a forged local score.
    const secureWrite = isSecureLeagueAvailable(normalized.userId) && import.meta.env.MODE !== 'test';
    if (secureWrite) {
      if (normalized.attemptStatus === 'submitted') await finalizeDueLeagueExams();
      else await saveResumableLeagueProgress(normalized.seasonId,normalized.id,normalized.responses);
      if(normalized.attemptStatus !== 'submitted') leagueParticipationsStore.write([normalized,...filtered]);
      return normalized;
    }
    leagueParticipationsStore.write([normalized, ...filtered]);

    if (isSupabaseConfigured() && isLeagueUuid(normalized.userId)) {
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const localSeason = (leagueSeasonsStore.read() ?? []).find(
            (s) => s.id === normalized.seasonId,
          );
          if (typeof supabase.rpc === 'function') {
            const rpcCall = supabase.rpc.bind(supabase) as unknown as (
              fn: string,
              args: Record<string, unknown>,
            ) => Promise<{
              data?: { saved?: boolean; season_id?: string } | null;
              error: { code?: string; message?: string } | null;
            }>;
            const { data: rpcData, error } = await rpcCall(
              'record_league_participation',
              {
                p_id: normalized.id,
                p_season_id: normalized.seasonId,
                p_season_type:
                  localSeason?.type ??
                  (normalized.seasonId.includes('biweekly') ? 'biweekly' : 'weekly'),
                p_season_number: localSeason?.seasonNumber ?? 1,
                p_season_title: localSeason?.title ?? 'ZUSTUDY League Season',
                p_season_start_at: localSeason?.startAt ?? normalized.startedAt,
                p_season_end_at:
                  localSeason?.endAt ??
                  new Date(Date.now() + 7 * 86_400_000).toISOString(),
                p_season_question_ids: localSeason?.questionIds ?? [],
                p_user_id: normalized.userId,
                p_student_id: normalized.studentId,
                p_league_tier: normalized.leagueTier,
                p_attempt_status: normalized.attemptStatus,
                p_quiz_attempt_id: null,
                p_score: normalized.score,
                p_correct_count: normalized.correctCount,
                p_incorrect_count: normalized.incorrectCount,
                p_unanswered_count: normalized.unansweredCount,
                p_completion_time_ms: normalized.completionTimeMs,
                p_responses: normalized.responses,
                p_started_at: normalized.startedAt,
                p_submitted_at: normalized.submittedAt ?? null,
              },
            );
            if (!error) {
              const canonicalSeasonId =
                rpcData &&
                typeof rpcData.season_id === 'string' &&
                rpcData.season_id.trim()
                  ? rpcData.season_id.trim()
                  : normalized.seasonId;
              if (canonicalSeasonId !== normalized.seasonId) {
                const updatedNormalized: ZustudyLeagueParticipationRecord = {
                  ...normalized,
                  seasonId: canonicalSeasonId,
                };
                const refreshedParts = (leagueParticipationsStore.read() ?? []).filter(
                  (p) =>
                    !(
                      (p.seasonId === normalized.seasonId ||
                        p.seasonId === canonicalSeasonId) &&
                      p.userId === normalized.userId
                    ) && p.id !== normalized.id,
                );
                leagueParticipationsStore.write([
                  updatedNormalized,
                  ...refreshedParts,
                ]);
                return updatedNormalized;
              }
              if (secureWrite) leagueParticipationsStore.write([normalized, ...filtered]);
              return normalized;
            }
            if (isSecureLeagueAvailable(normalized.userId) && import.meta.env.MODE !== 'test') {
              throw new Error('Ranked exam progress rejected by the server: ' + error.message);
            }
            console.warn(
              '[league] record_league_participation RPC failed; attempting fallback upsert:',
              error,
            );
          }

          // Fallback to direct table upsert if RPC is not yet applied
          if (typeof supabase.from === 'function') {
            const { error: upsertErr } = await (
              supabase.from('league_participations') as unknown as {
                upsert: (
                  row: Record<string, unknown>,
                  opts: { onConflict: string },
                ) => Promise<{ error?: unknown }>;
              }
            ).upsert(
              {
                id: normalized.id,
                season_id: normalized.seasonId,
                user_id: normalized.userId,
                student_id: normalized.studentId,
                league_tier: normalized.leagueTier,
                attempt_status: normalized.attemptStatus,
                quiz_attempt_id: null,
                score: normalized.score,
                correct_count: normalized.correctCount,
                incorrect_count: normalized.incorrectCount,
                unanswered_count: normalized.unansweredCount,
                completion_time_ms: normalized.completionTimeMs,
                responses: normalized.responses,
                started_at: normalized.startedAt,
                submitted_at: normalized.submittedAt ?? null,
              },
              { onConflict: 'season_id,user_id' },
            );
            if (upsertErr) {
              console.error(
                '[league] Fallback league_participations upsert failed:',
                upsertErr,
              );
            }
          }
        } catch (err) {
          console.error(
            '[league] Unexpected error persisting league participation:',
            err,
          );
          if (isSecureLeagueAvailable(normalized.userId) && import.meta.env.MODE !== 'test') throw err;
        }
      }
    }

    return normalized;
  },

  async clearAllForTests(): Promise<void> {
    leagueProfilesStore.clear();
    virtualOpponentsStore.clear();
    virtualOpponentConfigStore.clear();
    matchmakingQueueStore.clear();
    knockoutMatchesStore.clear();
    leagueSeasonsStore.clear();
    leagueParticipationsStore.clear();
    leagueQuestionBankService.clearAllForTests();
  },
};
