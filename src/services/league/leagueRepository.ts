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

export const leagueProfilesStore = createVersionedStore<LeagueProfileRecord[]>(
  'league.profiles',
  1,
  passthroughArraySchema<LeagueProfileRecord>(),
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
);

export const knockoutMatchesStore = createVersionedStore<KnockoutMatchRecord[]>(
  'league.knockout_matches',
  1,
  passthroughArraySchema<KnockoutMatchRecord>(),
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
    const existing = profiles.find((p) => p.userId === userId);
    if (existing) {
      return existing;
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

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const client = supabase as unknown as {
            from: (table: string) => {
              upsert: (
                row: Record<string, unknown>,
                opts?: Record<string, unknown>,
              ) => Promise<unknown>;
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
            { onConflict: 'user_id' },
          );
        } catch {
          // Local store remains authoritative fallback
        }
      }
    }

    return newProfile;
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
    const all = await this.getAllParticipations();
    const filtered = all.filter(
      (p) =>
        !(
          p.seasonId === participation.seasonId &&
          p.userId === participation.userId
        ) && p.id !== participation.id,
    );
    leagueParticipationsStore.write([participation, ...filtered]);
    return participation;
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
