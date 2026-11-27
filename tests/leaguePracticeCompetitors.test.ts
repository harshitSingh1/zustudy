import { describe, it, expect } from 'vitest';
import { commerceRepository } from '@/services/commerce/commerceRepository';
import {
  buildLeaguePracticeCompetitors,
  mergeLeagueLeaderboardWithCompetitors,
} from '@/services/league/leaguePracticeCompetitors';
import type { ZustudyLeagueLeaderboardEntry } from '@/types/league';

describe('league competitors unified ranking & verified-email reward eligibility', () => {
  it('generates stable unique season-specific identities and scores from 30 to 70', () => {
    const season = { id: 'league_weekly_s47', type: 'weekly' as const, seasonNumber: 47 };
    const rows = buildLeaguePracticeCompetitors(season);
    expect(rows).toHaveLength(50);
    expect(new Set(rows.map((r) => r.studentId)).size).toBe(50);
    expect(rows.every((r) => r.score >= 30 && r.score <= 70)).toBe(true);
    expect(rows).toEqual(buildLeaguePracticeCompetitors(season));
    expect(rows.every((r, i) => i === 0 || rows[i - 1]!.score >= r.score)).toBe(true);
    expect(
      buildLeaguePracticeCompetitors({
        ...season,
        id: 'league_biweekly_s24',
        type: 'biweekly',
        seasonNumber: 24,
      }).some((r) => rows.some((w) => w.studentId === r.studentId)),
    ).toBe(false);
  });

  it('merges the 50 generated competitors into the live ranking alongside real players', () => {
    const season = {
      id: 'league_weekly_s48',
      type: 'weekly' as const,
      seasonNumber: 48,
      status: 'active' as const,
    };
    const realEntries: ZustudyLeagueLeaderboardEntry[] = [
      {
        rank: 1,
        participationId: 'p1',
        seasonId: season.id,
        userId: 'user-top',
        studentId: 'topstudent01',
        leagueTier: 'Advanced',
        score: 85,
        correctCount: 34,
        incorrectCount: 0,
        unansweredCount: 6,
        completionTimeMs: 900_000,
        submittedAt: '2026-11-26T10:00:00.000Z',
        isCurrentUser: true,
      },
      {
        rank: 2,
        participationId: 'p2',
        seasonId: season.id,
        userId: 'user-mid',
        studentId: 'midstudent02',
        leagueTier: 'Intermediate',
        score: 50,
        correctCount: 20,
        incorrectCount: 0,
        unansweredCount: 20,
        completionTimeMs: 1_000_000,
        submittedAt: '2026-11-26T11:00:00.000Z',
        isCurrentUser: false,
      },
    ];

    const standings = mergeLeagueLeaderboardWithCompetitors({
      season,
      realEntries,
      currentUserName: 'Top Student',
    });

    expect(standings).toHaveLength(52);
    expect(standings.map((r) => r.rank)).toEqual(
      Array.from({ length: 52 }, (_, i) => i + 1),
    );
    // Real player with 85 outscores all 50 competitors (30..70) -> rank #1
    expect(standings[0]!.userId).toBe('user-top');
    expect(standings[0]!.rank).toBe(1);
    expect(standings[0]!.isGenerated).toBe(false);
    // Generated competitors occupy ranks #2 and #3 above the 50-point real player
    expect(standings[1]!.isGenerated).toBe(true);
    expect(standings[1]!.rank).toBe(2);
    expect(standings[2]!.isGenerated).toBe(true);
    expect(standings[2]!.rank).toBe(3);
    // Mid-scoring real player sits accurately among the 50 generated competitors
    const midRow = standings.find((r) => r.userId === 'user-mid')!;
    expect(midRow.rank).toBeGreaterThan(3);
    expect(midRow.rank).toBeLessThan(52);
  });

  it('never rewards generated competitors in Top 3, blocks unverified emails, and credits verified users only after league ends', async () => {
    const seasonId = 'season_reward_gate_test_1';
    const endsAt = '2026-12-01T00:00:00.000Z';
    const beforeEndMs = Date.parse('2026-11-30T12:00:00.000Z');
    const afterEndMs = Date.parse('2026-12-01T00:05:00.000Z');

    const rankedEntries = [
      { userId: 'competitor:aaravkumar9701', rank: 1, isGenerated: true, emailVerified: false },
      { userId: 'real-unverified-user', rank: 2, isGenerated: false, emailVerified: false },
      { userId: 'real-verified-user', rank: 3, isGenerated: false, emailVerified: true },
    ];

    // Before league ends -> deferred, zero payouts
    const earlyRes = await commerceRepository.finalizeLeagueSeasonRankCoins({
      seasonId,
      leagueType: 'weekly',
      seasonEndAt: endsAt,
      nowMs: beforeEndMs,
      requireVerifiedEmail: true,
      rankedEntries,
    });
    expect(earlyRes.deferredUntilSeasonEnd).toBe(true);
    expect(earlyRes.awardedCount).toBe(0);
    expect(earlyRes.totalCoinsAwarded).toBe(0);

    // After league ends -> generated #1 and unverified #2 receive 0; verified #3 receives reward
    const finalRes = await commerceRepository.finalizeLeagueSeasonRankCoins({
      seasonId,
      leagueType: 'weekly',
      seasonEndAt: endsAt,
      nowMs: afterEndMs,
      requireVerifiedEmail: true,
      rankedEntries,
    });
    expect(finalRes.deferredUntilSeasonEnd).toBe(false);
    expect(finalRes.awardedCount).toBe(1);
    expect(finalRes.skippedGeneratedCount).toBe(1);
    expect(finalRes.skippedUnverifiedCount).toBe(1);
    expect(commerceRepository.getOrCreateWallet('competitor:aaravkumar9701').balance).toBe(0);
    expect(commerceRepository.getOrCreateWallet('real-unverified-user').balance).toBe(0);
    expect(commerceRepository.getOrCreateWallet('real-verified-user').balance).toBe(100);
  });
});
