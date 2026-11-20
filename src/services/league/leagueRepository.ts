import { z } from 'zod';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { logAdminAction } from '@/services/admin/adminAuditService';
import { leagueQuestionBankService } from '@/services/league/leagueQuestionBankService';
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
  LEAGUE_EXAM_QUESTION_COUNT,
  resolveSeasonStatusByTime,
} from '@/services/league/zustudyLeagueEngine';
import { createVersionedStore } from '@/services/storage/versionedStore';
import type {
  KnockoutMatchRecord,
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
  ratingSpreadTolerance: 180,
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

export const leagueRepository = {
  async getVirtualOpponentConfig(): Promise<VirtualOpponentAdminConfig> {
    const stored = virtualOpponentConfigStore.read();
    if (!stored) {
      return {
        ...DEFAULT_VIRTUAL_OPPONENT_CONFIG,
        tierProfiles: { ...TIER_SKILL_PROFILES },
      };
    }
    return {
      ...DEFAULT_VIRTUAL_OPPONENT_CONFIG,
      ...stored,
      tierProfiles: {
        ...TIER_SKILL_PROFILES,
        ...(stored.tierProfiles ?? {}),
      },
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
    const existing = virtualOpponentsStore.read();
    if (existing && existing.length > 0) {
      return existing;
    }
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

          if (!error && remoteRow) {
            const mappedRemote: LeagueProfileRecord = {
              userId: remoteRow.user_id,
              studentId: remoteRow.student_id,
              rating: Number(remoteRow.rating ?? INITIAL_LEAGUE_RATING),
              tier: (remoteRow.tier as LeagueTierName) || getLeagueTierName(Number(remoteRow.rating ?? INITIAL_LEAGUE_RATING)),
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
        } catch {
          // Fall through to local cache / creation when offline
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
              ) => Promise<{ error?: unknown }>;
            };
          };
          await client.from('league_profiles').upsert(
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
        } catch {
          // Local store remains authoritative fallback while offline
        }
      }
    }

    return newProfile;
  },

  /**
   * Pulls canonical League Profile, recent 1v1 Knockout matches, League Seasons,
   * and League Participations from Supabase into the user's isolated local stores.
   */
  async syncLeagueFromSupabase(userId: string): Promise<void> {
    if (!isSupabaseConfigured() || !isLeagueUuid(userId)) return;
    const supabase = getSupabaseClient();
    if (!supabase || typeof supabase.from !== 'function') return;

    try {
      const [profileRes, matchesRes, seasonsRes, participationsRes] =
        await Promise.all([
          Promise.resolve(
            supabase
              .from('league_profiles')
              .select('*')
              .eq('user_id', userId)
              .maybeSingle(),
          ).catch(() => ({ data: null, error: null })),
          Promise.resolve(
            supabase
              .from('league_matches')
              .select('*')
              .eq('participant_one_id', userId)
              .order('created_at', { ascending: false })
              .limit(MAX_KNOCKOUT_HISTORY_COUNT),
          ).catch(() => ({ data: null, error: null })),
          Promise.resolve(
            supabase
              .from('league_seasons')
              .select('*')
              .order('start_at', { ascending: false }),
          ).catch(() => ({ data: null, error: null })),
          Promise.resolve(
            supabase
              .from('league_participations')
              .select('*')
              .or(`user_id.eq.${userId},attempt_status.eq.submitted`),
          ).catch(() => ({ data: null, error: null })),
        ]);

      // 1. Canonical League Profile
      const remoteProf = profileRes.data as {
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

      if (remoteProf) {
        const localProfiles = leagueProfilesStore.read() ?? [];
        const mappedProfile: LeagueProfileRecord = {
          userId: remoteProf.user_id,
          studentId: remoteProf.student_id,
          rating: Number(remoteProf.rating ?? INITIAL_LEAGUE_RATING),
          tier:
            (remoteProf.tier as LeagueTierName) ||
            getLeagueTierName(Number(remoteProf.rating ?? INITIAL_LEAGUE_RATING)),
          wins: Number(remoteProf.wins ?? 0),
          losses: Number(remoteProf.losses ?? 0),
          draws: Number(remoteProf.draws ?? 0),
          createdAt: remoteProf.created_at,
          updatedAt: remoteProf.updated_at,
        };
        leagueProfilesStore.write([
          mappedProfile,
          ...localProfiles.filter((p) => p.userId !== userId),
        ]);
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
        question_ids?: string[];
        status: KnockoutMatchRecord['status'];
        started_at: string;
        ends_at: string;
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
          if (byId.has(row.id)) continue;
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
            participantOneId: row.participant_one_id,
            participantOneStudentId: row.participant_one_student_id,
            participantOneRating: p1RatingBefore,
            participantOneTier:
              ratingChanges.playerOneTierBefore ??
              getLeagueTierName(p1RatingBefore),
            participantTwoId:
              row.participant_two_id || row.virtual_opponent_id || 'virtual_opponent',
            participantTwoStudentId: row.participant_two_student_id,
            participantTwoRating: p2RatingBefore,
            participantTwoTier:
              ratingChanges.playerTwoTierBefore ??
              getLeagueTierName(p2RatingBefore),
            isVirtualOpponent: Boolean(row.is_virtual_opponent),
            questionIds: Array.isArray(row.question_ids) ? row.question_ids : [],
            questionSnapshots: [],
            participantOneAnswers: [],
            participantTwoScheduledAnswers: [],
            status: row.status,
            lifecycleState:
              row.status === 'completed' ? 'result_displayed' : 'active_match',
            createdAt: row.created_at,
            startedAt: row.started_at,
            startedAtMs,
            endsAt: row.ends_at,
            endsAtMs,
            endedAt: row.ended_at ?? null,
            endedReason: row.ended_reason ?? null,
            winnerId: row.winner_id ?? null,
            outcomeForPlayerOne:
              finalScores.outcomeForPlayerOne ?? ratingChanges.outcome ?? null,
            finalSummary:
              finalScores.playerOne && finalScores.playerTwo
                ? (finalScores as KnockoutMatchRecord['finalSummary'])
                : null,
            ratingApplied: row.status === 'completed',
          };
          byId.set(row.id, mappedMatch);
        }
        knockoutMatchesStore.write(
          pruneKnockoutMatchesToMaxSeven(Array.from(byId.values())),
        );
      }

      // 3. League Seasons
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
        const byId = new Map<string, ZustudyLeagueSeasonRecord>(
          localSeasons.map((s) => [s.id, s]),
        );
        for (const row of remoteSeasons) {
          const existing = byId.get(row.id);
          const remoteUpdated = Date.parse(row.updated_at) || 0;
          const localUpdated = existing?.updatedAt
            ? Date.parse(existing.updatedAt)
            : 0;
          if (!existing || remoteUpdated >= localUpdated) {
            byId.set(row.id, {
              id: row.id,
              type: row.type,
              seasonNumber: row.season_number,
              title: row.title,
              startAt: row.start_at,
              endAt: row.end_at,
              timezone: row.timezone || 'Asia/Kolkata',
              status: row.status,
              questionIds: Array.isArray(row.question_ids)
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
            });
          }
        }
        leagueSeasonsStore.write(Array.from(byId.values()));
      }

      // 4. League Participations
      const remoteParts = (participationsRes.data ?? []) as Array<{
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

      if (remoteParts.length > 0) {
        const localParts = leagueParticipationsStore.read() ?? [];
        const allSeasons = leagueSeasonsStore.read() ?? [];
        const seasonsById = new Map(allSeasons.map((s) => [s.id, s]));
        const byComposite = new Map<string, ZustudyLeagueParticipationRecord>();
        for (const p of localParts) {
          byComposite.set(`${p.seasonId}::${p.userId}`, p);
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
            maxScore: existing?.maxScore ?? 160,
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
    } catch {
      // Non-blocking sync when offline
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

  async cancelMatchmakingForUser(userId: string): Promise<void> {
    const all = await this.getMatchmakingQueue();
    const next = all.map((q) =>
      q.userId === userId && q.status === 'searching'
        ? { ...q, status: 'cancelled' as const }
        : q,
    );
    matchmakingQueueStore.write(next);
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
            console.warn(
              '[league] Remote knockout result persistence warning:',
              error.code || error.message || 'unknown_error',
            );
          }
        } catch {
          // Non-blocking when offline or RPC not yet migrated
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

    // 1. Activate any scheduled batches whose activation timestamp is due
    const scheduledBatches = leagueQuestionBankService.getScheduledBatches();
    for (const batch of scheduledBatches) {
      if (batch.status !== 'scheduled') continue;
      const dueMs = new Date(batch.scheduledAt).getTime();
      if (dueMs > nowMs) continue;

      const alreadyCreated = refreshed.some(
        (s) => s.scheduledBatchId === batch.id,
      );
      if (alreadyCreated) continue;

      try {
        const created = await createDefaultLeagueSeason({
          type: batch.seasonType,
          seasonNumber: batch.seasonNumber,
          title: batch.title,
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
    leagueParticipationsStore.write([normalized, ...filtered]);

    if (isSupabaseConfigured() && isLeagueUuid(normalized.userId)) {
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const localSeason = (leagueSeasonsStore.read() ?? []).find(
            (s) => s.id === normalized.seasonId,
          );
          if (typeof supabase.rpc === 'function') {
            const rpcCall = supabase.rpc as unknown as (
              fn: string,
              args: Record<string, unknown>,
            ) => Promise<{ error: { code?: string; message?: string } | null }>;
            const { error } = await rpcCall('record_league_participation', {
              p_id: normalized.id,
              p_season_id: normalized.seasonId,
              p_season_type: localSeason?.type ?? (normalized.seasonId.includes('biweekly') ? 'biweekly' : 'weekly'),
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
            });
            if (!error) {
              return normalized;
            }
          }

          // Fallback to direct table upsert if RPC is not yet applied
          if (typeof supabase.from === 'function') {
            await (
              supabase.from('league_participations') as unknown as {
                upsert: (
                  row: Record<string, unknown>,
                  opts: { onConflict: string },
                ) => Promise<unknown>;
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
          }
        } catch {
          // Non-blocking fallback when offline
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
