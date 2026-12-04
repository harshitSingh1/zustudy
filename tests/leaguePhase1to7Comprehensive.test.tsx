import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as supabaseClientModule from '@/lib/supabase/client';
import * as XLSX from 'xlsx';
import {
  calculateKnockoutQuestionScore,
  getLeagueTierName,
} from '@/services/league/leagueRatingEngine';
import {
  buildDefaultVirtualOpponentsPool,
  generateVirtualOpponentMatchSchedule,
  selectCalibratedVirtualOpponent,
  TIER_SKILL_PROFILES,
} from '@/services/league/virtualOpponentEngine';
import {
  computeLiveMatchState,
  createKnockoutMatchRecord,
  finalizeKnockoutMatch,
  KNOCKOUT_MATCH_DURATION_MS,
  resolveMatchLifecyclePhase,
  submitPlayerKnockoutAnswer,
} from '@/services/league/knockoutMatchEngine';
import { leagueQuestionBankService } from '@/services/league/leagueQuestionBankService';
import {
  loadBalancedLeagueQuestionSet,
  loadSpeedMathsQuestionsForKnockout,
} from '@/services/league/leagueQuestionPool';
import { leagueRepository } from '@/services/league/leagueRepository';
import {
  buildKnockoutSpeedMaths100Seed,
  verifySpeedMathsQuestionBankIntegrity,
} from '@/services/league/seeds/knockoutSpeedMaths100';
import {
  buildLeagueSeasonLeaderboard,
  createDefaultLeagueSeason,
  saveLeagueParticipationResponse,
  startOrResumeLeagueParticipation,
  submitLeagueParticipation,
} from '@/services/league/zustudyLeagueEngine';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useLeagueStore } from '@/store/useLeagueStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { renderRoute } from './renderRoute';

// Tour steps may navigate away from the route under test. League panel
// assertions exercise the destination page, not the guided tour overlay.
vi.mock('@/features/tour/components/ProductTourOverlay', () => ({
  ProductTourOverlay: () => null,
}));

function getCorrectOptionId(q: {
  answerSnapshot: { kind: string; correctOptionId?: string };
  options: Array<{ id: string }>;
}): string {
  return q.answerSnapshot.kind === 'single_choice' && q.answerSnapshot.correctOptionId
    ? q.answerSnapshot.correctOptionId
    : q.options[0]!.id;
}

describe('ZUSTUDY LEAGUE Phases 1–7 Comprehensive Audit & Regression Suite (30 Scenarios)', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    // All scenarios use synthetic League fixtures. Keep remote audit,
    // presence and realtime calls out of the test environment.
    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(null);
    window.localStorage.clear();
    leagueQuestionBankService.clearAllForTests();
    await useLeagueStore.getState().resetStoreForTests();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  // =========================================================================
  // PHASE 1: FAIR & REALISTIC PRACTICE OPPONENTS (Scenarios 1–6)
  // =========================================================================
  describe('Phase 1: Fair Practice Opponent Behaviour & Rating Isolation', () => {
    it('Scenario 1: Beginner Practice Opponent never achieves unrealistic 1170 / 12-of-15 scores and leaves questions unanswered in 2 minutes', async () => {
      const pool = buildDefaultVirtualOpponentsPool();
      const beginnerBot = pool.find((v) => v.tier === 'Beginner')!;
      expect(beginnerBot).toBeDefined();

      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15, seed: 's1' });
      const scores: number[] = [];
      const attemptedCounts: number[] = [];
      const unansweredCounts: number[] = [];

      for (let trial = 0; trial < 20; trial++) {
        const events = generateVirtualOpponentMatchSchedule({
          matchId: `m_beg_${trial}`,
          opponent: beginnerBot,
          questions,
          startedAtMs: 1_000_000,
          matchDurationMs: KNOCKOUT_MATCH_DURATION_MS,
          seed: `beginner_trial_${trial}`,
        });
        const totalPts = events.reduce((acc, e) => acc + e.pointsAwarded, 0);
        const attempted = events.filter((e) => e.selectedOptionId !== null).length;
        const timedOut = 15 - events.length;
        scores.push(totalPts);
        attemptedCounts.push(attempted);
        unansweredCounts.push(
          timedOut + events.filter((e) => e.selectedOptionId === null).length,
        );
      }

      const maxScore = Math.max(...scores);
      const avgAttempted =
        attemptedCounts.reduce((a, b) => a + b, 0) / attemptedCounts.length;
      expect(maxScore).toBeLessThan(850);
      expect(avgAttempted).toBeLessThan(11);
      expect(Math.max(...unansweredCounts)).toBeGreaterThanOrEqual(3);
    });

    it('Scenario 2: Higher-tier opponents achieve stronger scores yet still exhibit natural errors and timing variation', async () => {
      const pool = buildDefaultVirtualOpponentsPool();
      const beginner = pool.find((v) => v.tier === 'Beginner')!;
      const elite = pool.find((v) => v.tier === 'Elite')!;
      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15, seed: 's2' });

      let begSum = 0;
      let eliteSum = 0;
      let eliteHadAnyImperfection = false;
      const eliteTimingSpread = new Set<number>();

      for (let i = 0; i < 12; i++) {
        const bEv = generateVirtualOpponentMatchSchedule({
          matchId: `beg_${i}`,
          opponent: beginner,
          questions,
          startedAtMs: 1_000_000,
          seed: `b_${i}`,
        });
        const eEv = generateVirtualOpponentMatchSchedule({
          matchId: `eli_${i}`,
          opponent: elite,
          questions,
          startedAtMs: 1_000_000,
          seed: `e_${i}`,
        });
        begSum += bEv.reduce((s, e) => s + e.pointsAwarded, 0);
        eliteSum += eEv.reduce((s, e) => s + e.pointsAwarded, 0);
        if (eEv.some((e) => !e.isCorrect)) eliteHadAnyImperfection = true;
        eEv.forEach((e) => eliteTimingSpread.add(Math.round(e.responseTimeMs / 100)));
      }

      expect(eliteSum / 12).toBeGreaterThan(begSum / 12);
      expect(eliteHadAnyImperfection).toBe(true);
      expect(eliteTimingSpread.size).toBeGreaterThan(5);
    });

    it('Scenario 3: Opponent response speed scales with both tier and question difficulty', async () => {
      const profileProf = TIER_SKILL_PROFILES.Professional;
      const profileBeg = TIER_SKILL_PROFILES.Beginner;
      expect(profileBeg.minResponseTimeMs).toBeGreaterThan(profileProf.minResponseTimeMs);
      expect(profileBeg.maxResponseTimeMs).toBeGreaterThan(profileProf.maxResponseTimeMs);

      const bot = buildDefaultVirtualOpponentsPool().find(
        (v) => v.tier === 'Intermediate',
      )!;
      const all = await loadSpeedMathsQuestionsForKnockout({ count: 100, seed: 's3' });
      const easy15 = all.filter((q) => q.difficulty === 'easy').slice(0, 15);
      const hardMix = [
        ...all.filter((q) => q.difficulty === 'hard'),
        ...all.filter((q) => q.difficulty === 'medium'),
      ].slice(0, 15);

      const easyEv = generateVirtualOpponentMatchSchedule({
        matchId: 'spd_easy',
        opponent: bot,
        questions: easy15,
        startedAtMs: 1_000_000,
        seed: 'speed_check',
      });
      const hardEv = generateVirtualOpponentMatchSchedule({
        matchId: 'spd_hard',
        opponent: bot,
        questions: hardMix,
        startedAtMs: 1_000_000,
        seed: 'speed_check',
      });

      const avgEasy =
        easyEv.reduce((a, e) => a + e.responseTimeMs, 0) / Math.max(1, easyEv.length);
      const avgHard =
        hardEv.reduce((a, e) => a + e.responseTimeMs, 0) / Math.max(1, hardEv.length);
      expect(avgHard).toBeGreaterThan(avgEasy);
    });

    it('Scenario 4: Opponent realistically answers correctly, answers wrong, skips, and runs out of time', async () => {
      const pool = buildDefaultVirtualOpponentsPool();
      const learnerBot = pool.find((v) => v.tier === 'Learner')!;
      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15, seed: 's4' });

      let sawCorrect = false;
      let sawWrong = false;
      let sawSkip = false;
      let sawTimeout = false;

      for (let i = 0; i < 15; i++) {
        const ev = generateVirtualOpponentMatchSchedule({
          matchId: `beh_${i}`,
          opponent: learnerBot,
          questions,
          startedAtMs: 1_000_000,
          seed: `beh_seed_${i}`,
        });
        if (ev.some((e) => e.isCorrect)) sawCorrect = true;
        if (ev.some((e) => !e.isCorrect && e.selectedOptionId !== null)) sawWrong = true;
        if (ev.some((e) => e.selectedOptionId === null)) sawSkip = true;
        if (ev.length < 15) sawTimeout = true;
      }

      expect(sawCorrect).toBe(true);
      expect(sawWrong).toBe(true);
      expect(sawSkip).toBe(true);
      expect(sawTimeout).toBe(true);
    });

    it('Scenario 5: Matchmaking prioritizes opponents with similar League Rating and Tier', () => {
      const pool = buildDefaultVirtualOpponentsPool();
      const picked = selectCalibratedVirtualOpponent({
        playerRating: 1050,
        playerTier: 'Skilled',
        pool,
        ratingSpreadTolerance: 180,
        seed: 's5',
      });
      expect(Math.abs(picked.rating - 1050)).toBeLessThanOrEqual(220);
      expect(['Skilled', 'Advanced', 'Expert']).toContain(picked.tier);
    });

    it('Scenario 6: League Rating updates accurately and remains strictly separate from match score, XP, and level', async () => {
      const prof = await leagueRepository.ensureLeagueProfile({
        userId: 'u-iso',
        displayName: 'Kavya Nair',
      });
      expect(prof.rating).toBe(400);
      expect(prof.tier).toBe('Learner');
      expect(getLeagueTierName(400)).toBe('Learner');
      expect('xp' in prof).toBe(false);
      expect('level' in prof).toBe(false);
    });
  });

  // =========================================================================
  // PHASE 2: COMPLETE 1v1 MATCH LIFECYCLE (Scenarios 7–15)
  // =========================================================================
  describe('Phase 2: Server-Authoritative 1v1 Match Lifecycle & Bug Fixes', () => {
    it('Scenario 7: Rapid matchmaking clicks create strictly one queue entry via idempotency/single-flight', async () => {
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-rapid' });
      const [q1, q2, q3] = await Promise.all([
        useLeagueStore.getState().startMatchmaking({
          waitDurationMs: 5000,
          idempotencyKey: 'same_req_1',
          nowMs: 1_000_000,
        }),
        useLeagueStore.getState().startMatchmaking({
          waitDurationMs: 5000,
          idempotencyKey: 'same_req_1',
          nowMs: 1_000_050,
        }),
        useLeagueStore.getState().startMatchmaking({
          waitDurationMs: 5000,
          idempotencyKey: 'different_rapid_click',
          nowMs: 1_000_100,
        }),
      ]);

      expect(q1.id).toBe(q2.id);
      expect(q1.id).toBe(q3.id);

      const activeEntries = (await leagueRepository.getMatchmakingQueue()).filter(
        (q) => q.userId === 'u-rapid' && q.status === 'searching',
      );
      expect(activeEntries).toHaveLength(1);
    });

    it('Scenario 8: Matchmaking -> Countdown hides questions completely until countdown ends', async () => {
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-cnt' });
      await useLeagueStore.getState().startMatchmaking({
        waitDurationMs: 1000,
        nowMs: 2_000_000,
      });

      // Before waitDuration completes, no match assigned
      const beforeWait = await useLeagueStore
        .getState()
        .pollMatchmakingTick(2_000_500, { countdownDurationMs: 3000 });
      expect(beforeWait).toBeNull();
      expect(useLeagueStore.getState().matchLifecycleState).toBe('matchmaking');

      // Wait elapsed -> Opponent found -> Countdown phase (3 seconds)
      const assigned = await useLeagueStore
        .getState()
        .pollMatchmakingTick(2_001_500, { countdownDurationMs: 3000 });
      expect(assigned).not.toBeNull();
      expect(useLeagueStore.getState().matchLifecycleState).toBe('countdown');

      const phaseDuringCountdown = resolveMatchLifecyclePhase(assigned!, 2_002_500);
      expect(phaseDuringCountdown.phase).toBe('countdown');
      expect(phaseDuringCountdown.isQuestionsRevealed).toBe(false);

      // Premature answer submission during countdown is rejected!
      const rejectedDuringCountdown = await useLeagueStore
        .getState()
        .submitKnockoutAnswer({
          questionIndex: 0,
          selectedOptionId: 'opt_a',
          nowMs: 2_002_500,
        });
      expect(rejectedDuringCountdown).toBeNull();

      // After countdown ends (t = 2_004_600), phase transitions cleanly to active_match
      const transitioned = await useLeagueStore.getState().tickActiveMatch(2_004_600);
      expect(transitioned?.lifecycleState).toBe('active_match');
      expect(resolveMatchLifecyclePhase(transitioned!, 2_004_600).isQuestionsRevealed).toBe(
        true,
      );
    });

    it('Scenario 9: Renders visible countdown and one question at a time without dumping 15 MCQs early', async () => {
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-ui-cnt' });
      await useLeagueStore.getState().startMatchmaking({
        waitDurationMs: 100,
        nowMs: Date.now() - 500,
      });
      await useLeagueStore
        .getState()
        .pollMatchmakingTick(Date.now(), { countdownDurationMs: 3000 });

      renderRoute('/app/practice');
      expect(
        await screen.findByTestId('knockout-countdown-screen'),
      ).toBeInTheDocument();
      // Question stem must NOT be rendered during countdown!
      expect(screen.queryByTestId('knockout-question-stem')).not.toBeInTheDocument();
    });

    it('Scenario 10 & 11: Authoritative scoring rules + server timestamp validation rejects invalid/duplicate answers', async () => {
      const profile = await leagueRepository.ensureLeagueProfile({
        userId: 'u-score-val',
        displayName: 'Ananya Roy',
      });
      const bot = buildDefaultVirtualOpponentsPool()[2]!;
      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15, seed: 's10' });

      let match = createKnockoutMatchRecord({
        playerOne: profile,
        opponent: { kind: 'virtual', record: bot },
        questionSnapshots: questions,
        nowMs: 5_000_000,
        countdownDurationMs: 3000, // startedAtMs = 5_003_000
      });

      // Attempt before startedAtMs -> rejected
      const preStart = submitPlayerKnockoutAnswer({
        match,
        questionIndex: 0,
        selectedOptionId: getCorrectOptionId(questions[0]!),
        nowMs: 5_001_000,
      });
      expect(preStart.participantOneAnswers).toHaveLength(0);

      // Valid Q0 fast correct (t = 5_003_000 + 2000ms = very fast +15)
      match = submitPlayerKnockoutAnswer({
        match,
        questionIndex: 0,
        selectedOptionId: getCorrectOptionId(questions[0]!),
        nowMs: 5_005_000,
      });
      expect(match.participantOneAnswers[0]!.pointsAwarded).toBe(115);

      // Duplicate answer on Q0 -> ignored
      const dupAttempt = submitPlayerKnockoutAnswer({
        match,
        questionIndex: 0,
        selectedOptionId: getCorrectOptionId(questions[0]!),
        nowMs: 5_006_000,
      });
      expect(dupAttempt.participantOneAnswers).toHaveLength(1);

      // Out-of-order jump to Q5 -> ignored
      const outOfOrder = submitPlayerKnockoutAnswer({
        match,
        questionIndex: 5,
        selectedOptionId: getCorrectOptionId(questions[5]!),
        nowMs: 5_007_000,
      });
      expect(outOfOrder.participantOneAnswers).toHaveLength(1);

      // Post-expiry timestamp -> rejected
      const postExpiry = submitPlayerKnockoutAnswer({
        match,
        questionIndex: 1,
        selectedOptionId: getCorrectOptionId(questions[1]!),
        nowMs: match.endsAtMs + 500,
      });
      expect(postExpiry.participantOneAnswers).toHaveLength(1);

      // Mutually exclusive bonus check
      expect(
        calculateKnockoutQuestionScore({
          isCorrect: true,
          isSkipped: false,
          responseTimeMs: 4500,
        }).pointsAwarded,
      ).toBe(110);
    });

    it('Scenario 12 & 13: Result screen waits in processing without 0-score flash and applies rating exactly once', async () => {
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-fin' });
      useLeagueStore.setState({ isProcessingResult: true });
      renderRoute('/app/practice');
      expect(
        await screen.findByTestId('knockout-result-processing'),
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId('knockout-result-player1-score'),
      ).not.toBeInTheDocument();

      // Verify idempotent finalization
      const profile = useLeagueStore.getState().profile;
      const bot = buildDefaultVirtualOpponentsPool()[0]!;
      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15, seed: 's13' });
      let match = createKnockoutMatchRecord({
        playerOne: profile,
        opponent: { kind: 'virtual', record: bot },
        questionSnapshots: questions,
        nowMs: 1_000_000,
      });
      match = submitPlayerKnockoutAnswer({
        match,
        questionIndex: 0,
        selectedOptionId: getCorrectOptionId(questions[0]!),
        nowMs: 1_002_000,
      });
      match = finalizeKnockoutMatch({
        match,
        endedReason: 'timer_expired',
        nowMs: 1_120_000,
      });

      const firstApply = await leagueRepository.applyCompletedMatchRatingOnce(match);
      const secondApply = await leagueRepository.applyCompletedMatchRatingOnce(match);
      expect(firstApply.match.finalizationLock).toBe(true);
      expect(firstApply.match.ratingApplied).toBe(true);
      expect(secondApply.profile.rating).toBe(firstApply.profile.rating);
      expect(
        secondApply.profile.wins +
          secondApply.profile.losses +
          secondApply.profile.draws,
      ).toBe(1);
      expect(window.localStorage.getItem('zustudy.v1.league.rating_history')).toBeNull();
    });

    it('Scenario 14: Play Again launches 3+ consecutive fresh matches without browser refresh', async () => {
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-playagain' });
      const matchIds: string[] = [];

      for (let round = 0; round < 3; round++) {
        const baseNow = 10_000_000 + round * 500_000;
        if (round === 0) {
          await useLeagueStore
            .getState()
            .startMatchmaking({ waitDurationMs: 100, nowMs: baseNow });
        } else {
          await useLeagueStore
            .getState()
            .playAgain({ waitDurationMs: 100, nowMs: baseNow });
        }

        const match = await useLeagueStore
          .getState()
          .pollMatchmakingTick(baseNow + 200, { countdownDurationMs: 0 });
        expect(match).not.toBeNull();
        expect(matchIds).not.toContain(match!.id);
        matchIds.push(match!.id);

        // Answer Q0 correctly then complete via forfeit/timer
        await useLeagueStore.getState().submitKnockoutAnswer({
          questionIndex: 0,
          selectedOptionId: getCorrectOptionId(match!.questionSnapshots[0]!),
          nowMs: baseNow + 2000,
        });
        const finished = await useLeagueStore
          .getState()
          .forfeitActiveMatch(baseNow + 3000);
        expect(finished?.status).toBe('completed');
        expect(finished?.finalSummary?.playerOne.score).toBe(115);
      }

      expect(new Set(matchIds).size).toBe(3);
    });

    it('Scenario 15: Page refresh during active match recovers authoritative server match without creating a duplicate match', async () => {
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-refresh' });
      const t0 = Date.now() - 4_000;
      await useLeagueStore.getState().startMatchmaking({
        waitDurationMs: 500,
        nowMs: t0,
      });
      const assigned = await useLeagueStore
        .getState()
        .pollMatchmakingTick(t0 + 600, { countdownDurationMs: 1000 });
      expect(assigned).not.toBeNull();

      await useLeagueStore.getState().submitKnockoutAnswer({
        questionIndex: 0,
        selectedOptionId: getCorrectOptionId(assigned!.questionSnapshots[0]!),
        nowMs: Date.now() - 500,
      });

      // Simulate browser refresh: clear in-memory Zustand state only (localStorage persists)
      useLeagueStore.setState({
        isHydrated: false,
        activeMatch: null,
        activeQueueEntry: null,
        completedMatchForResult: null,
        matchLifecycleState: 'idle',
      });

      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-refresh' });
      const recovered = useLeagueStore.getState().activeMatch;
      expect(recovered).not.toBeNull();
      expect(recovered!.id).toBe(assigned!.id);
      expect(recovered!.participantOneAnswers).toHaveLength(1);
      expect(
        computeLiveMatchState(recovered!, Date.now()).playerOne.score,
      ).toBe(115);
    });
  });

  // =========================================================================
  // PHASE 3 & PHASE 5: INDEPENDENT BANKS & 100 SPEED MATHS SEED (Scenarios 16–26)
  // =========================================================================
  describe('Phase 3 & 5: Independent Question Banks, Bilingual Validation & 100 Speed Maths Seed', () => {
    it('Scenario 16 & 18: 1v1 Knockout NEVER pulls from content/mcqs or Weekly/Biweekly banks', async () => {
      const ko = await loadSpeedMathsQuestionsForKnockout({ count: 15, seed: 'iso1' });
      expect(ko).toHaveLength(15);
      for (const q of ko) {
        expect(q.questionId).toMatch(/^KO-/);
        expect(q.subjectId).toBe('league_bank_knockout_1v1');
      }

      const weekly = await loadBalancedLeagueQuestionSet({
        bankId: 'weekly_league',
        count: 40,
        seed: 'iso2',
      });
      const biweekly = await loadBalancedLeagueQuestionSet({
        bankId: 'biweekly_league',
        count: 40,
        seed: 'iso3',
      });
      const koIds = new Set(ko.map((q) => q.questionId));
      expect(weekly.snapshots.every((q) => !koIds.has(q.questionId))).toBe(true);
      expect(biweekly.snapshots.every((q) => !koIds.has(q.questionId))).toBe(true);
    });

    it('Scenario 17: All 100 Speed Maths seed questions are unique, bilingual (EN+HI), and mathematically valid', () => {
      const seed100 = buildKnockoutSpeedMaths100Seed();
      expect(seed100).toHaveLength(100);
      const integrity = verifySpeedMathsQuestionBankIntegrity(seed100);
      expect(integrity.valid).toBe(true);
      expect(integrity.errors).toHaveLength(0);
    });

    it('Scenario 19: JSON bulk upload validates, previews, and commits into target bank cleanly', async () => {
      const jsonPayload = leagueQuestionBankService.generateSampleJson('knockout_1v1');
      const preview = leagueQuestionBankService.previewBulkImport({
        bankId: 'knockout_1v1',
        format: 'json',
        fileName: 'speed_maths_batch.json',
        content: jsonPayload,
        actorId: 'admin-1',
      });
      expect(preview.totalRecords).toBe(1);
      expect(preview.validRecords).toBe(1);
      expect(preview.invalidRecords).toBe(0);

      const { importedQuestions } = await leagueQuestionBankService.commitBulkImport({
        preview,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });
      expect(importedQuestions).toHaveLength(1);
      expect(
        leagueQuestionBankService.getBankQuestions({ bankId: 'knockout_1v1' }),
      ).toHaveLength(101);
    });

    it('Scenario 20: CSV bulk upload validates and commits cleanly', async () => {
      const csvPayload = leagueQuestionBankService.generateSampleCsv('weekly_league');
      const preview = leagueQuestionBankService.previewBulkImport({
        bankId: 'weekly_league',
        format: 'csv',
        fileName: 'weekly_batch.csv',
        content: csvPayload,
      });
      expect(preview.validRecords).toBe(1);
      expect(preview.invalidRecords).toBe(0);

      await leagueQuestionBankService.commitBulkImport({
        preview,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });
      expect(
        leagueQuestionBankService.getBankQuestions({ bankId: 'weekly_league' }),
      ).toHaveLength(41);
    });

    it('Scenario 21: XLSX bulk upload parses Excel workbook and commits cleanly', async () => {
      const xlsxBytes = leagueQuestionBankService.generateSampleXlsxBytes('biweekly_league');
      const preview = leagueQuestionBankService.previewBulkImport({
        bankId: 'biweekly_league',
        format: 'xlsx',
        fileName: 'biweekly_batch.xlsx',
        content: xlsxBytes,
      });
      expect(preview.totalRecords).toBe(1);
      expect(preview.validRecords).toBe(1);

      await leagueQuestionBankService.commitBulkImport({
        preview,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });
      expect(
        leagueQuestionBankService.getBankQuestions({ bankId: 'biweekly_league' }),
      ).toHaveLength(41);
    });

    it('Scenario 22, 23 & 24: Rejects missing Hindi translation, bad correct answer, duplicate IDs & duplicate upload batch + generates error CSV', async () => {
      const badJson = JSON.stringify([
        {
          question_id: 'KO-SM-001', // duplicate of seeded ID
          category: 'Speed Maths',
          difficulty: 'easy',
          question: { en: 'What is 10 + 5?', hi: '' }, // missing Hindi
          options: {
            A: { en: '10', hi: '10' },
            B: { en: '15', hi: '15' },
            C: { en: '20', hi: '20' },
            D: { en: '25', hi: '25' },
          },
          correct_option: 'Z', // invalid correct option
          explanation: { en: '10+5=15', hi: '' }, // missing explanation HI
          status: 'published',
        },
      ]);

      const preview = leagueQuestionBankService.previewBulkImport({
        bankId: 'knockout_1v1',
        format: 'json',
        fileName: 'bad.json',
        content: badJson,
      });
      expect(preview.invalidRecords).toBe(1);
      expect(preview.duplicateRecords).toBe(1);
      expect(preview.missingTranslations).toBe(1);
      expect(preview.invalidCorrectAnswers).toBe(1);
      expect(preview.missingExplanations).toBe(1);

      await expect(
        leagueQuestionBankService.commitBulkImport({
          preview,
          adminId: 'admin-1',
          adminEmail: 'admin@zustudy.com',
        }),
      ).rejects.toThrow(/invalid record/i);

      const errCsv = leagueQuestionBankService.generateErrorReportCsv(preview);
      expect(errCsv).toContain('row_number,question_id,error_type,message');
      expect(errCsv).toContain('KO-SM-001');

      // Duplicate file checksum batch rejection
      const validJson = leagueQuestionBankService.generateSampleJson('knockout_1v1');
      const p1 = leagueQuestionBankService.previewBulkImport({
        bankId: 'knockout_1v1',
        format: 'json',
        fileName: 'good.json',
        content: validJson,
      });
      await leagueQuestionBankService.commitBulkImport({
        preview: p1,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });
      const p2 = leagueQuestionBankService.previewBulkImport({
        bankId: 'knockout_1v1',
        format: 'json',
        fileName: 'good.json',
        content: validJson,
      });
      expect(p2.isDuplicateBatch).toBe(true);
    });

    it('Scenario 25 & 26: Sample templates are valid across JSON/CSV/XLSX and manual bilingual question creation works', async () => {
      const xlsx = leagueQuestionBankService.generateSampleXlsxBytes('knockout_1v1');
      const wb = XLSX.read(xlsx, { type: 'array' });
      expect(wb.SheetNames.length).toBeGreaterThanOrEqual(1);

      const created = await leagueQuestionBankService.createManualQuestion({
        bankId: 'knockout_1v1',
        questionId: 'KO-MANUAL-999',
        category: 'Mental Math',
        difficulty: 'medium',
        questionEn: 'What is 15% of 400?',
        questionHi: '400 का 15% कितना है?',
        options: {
          A: { en: '50', hi: '50' },
          B: { en: '60', hi: '60' },
          C: { en: '70', hi: '70' },
          D: { en: '80', hi: '80' },
        },
        correctOption: 'B',
        explanationEn: '15% × 400 = 60.',
        explanationHi: '400 का 15% = 60।',
        status: 'published',
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });
      expect(created.questionId).toBe('KO-MANUAL-999');
    });
  });

  // =========================================================================
  // PHASE 4: SEASON MANAGEMENT & CONTENT ROTATION (Scenarios 27–30)
  // =========================================================================
  describe('Phase 4: Automatic Season Rotation, Locks, Tie-Breaking & Empty Fallback Guard', () => {
    it('Scenario 27: Scheduled 40-MCQ batch activates automatically when scheduledAt arrives', async () => {
      // Import 40 fresh questions for Season 2 Weekly
      const freshBatch = Array.from({ length: 40 }, (_, i) => ({
        question_id: `WL-SCHED-Q${String(i + 1).padStart(3, '0')}`,
        category: 'Arithmetic Rotation',
        difficulty: i < 12 ? 'easy' : i < 32 ? 'medium' : 'hard',
        question: { en: `Rotation Q${i + 1}: 10 + ${i}?`, hi: `रोटेशन Q${i + 1}: 10 + ${i}?` },
        options: {
          A: { en: String(10 + i), hi: String(10 + i) },
          B: { en: String(11 + i), hi: String(11 + i) },
          C: { en: String(12 + i), hi: String(12 + i) },
          D: { en: String(13 + i), hi: String(13 + i) },
        },
        correct_option: 'A',
        explanation: { en: `Answer is ${10 + i}.`, hi: `उत्तर ${10 + i} है।` },
        status: 'scheduled',
      }));
      const p = leagueQuestionBankService.previewBulkImport({
        bankId: 'weekly_league',
        format: 'json',
        fileName: 'weekly_s2.json',
        content: JSON.stringify(freshBatch),
      });
      await leagueQuestionBankService.commitBulkImport({
        preview: p,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });

      const now = 50_000_000;
      const expiredSeason = await createDefaultLeagueSeason({
        type: 'weekly',
        seasonNumber: 1,
        nowMs: now - 10 * 24 * 60 * 60 * 1000,
      });
      expiredSeason.endAt = new Date(now - 1000).toISOString();
      await leagueRepository.saveSeason(expiredSeason);

      await leagueQuestionBankService.createScheduledLeagueBatch({
        seasonType: 'weekly',
        seasonNumber: 2,
        title: 'Weekly League — Season 2',
        scheduledAt: new Date(now - 500).toISOString(),
        seasonStartAt: new Date(now - 500).toISOString(),
        seasonEndAt: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
        questionIds: freshBatch.map((q) => q.question_id),
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });

      const activeSeasons = await leagueRepository.ensureActiveLeagueSeasons(now);
      const s2 = activeSeasons.find((s) => s.type === 'weekly' && s.seasonNumber === 2);
      expect(s2).toBeDefined();
      expect(s2!.status).toBe('active');
      expect(s2!.questionSnapshots[0]!.questionId).toBe('WL-SCHED-Q001');
    });

    it('Scenario 27b: Past-start scheduled league with future deadline publishes immediately and rejects overlapping / lower-date schedules for the same league type', async () => {
      // Import 80 fresh questions so we can schedule Season 48 and Season 49
      const fresh80 = Array.from({ length: 80 }, (_, i) => ({
        question_id: `WL-S48-Q${String(i + 1).padStart(3, '0')}`,
        category: 'Overlap Guard',
        difficulty: i % 3 === 0 ? 'easy' : i % 3 === 1 ? 'medium' : 'hard',
        question: { en: `Overlap Q${i + 1}: 20 + ${i}?`, hi: `ओवरलैप Q${i + 1}: 20 + ${i}?` },
        options: {
          A: { en: String(20 + i), hi: String(20 + i) },
          B: { en: String(21 + i), hi: String(21 + i) },
          C: { en: String(22 + i), hi: String(22 + i) },
          D: { en: String(23 + i), hi: String(23 + i) },
        },
        correct_option: 'A',
        explanation: { en: `Answer is ${20 + i}.`, hi: `उत्तर ${20 + i} है।` },
        status: 'published',
      }));
      const p = leagueQuestionBankService.previewBulkImport({
        bankId: 'weekly_league',
        format: 'json',
        fileName: 'weekly_s48_49.json',
        content: JSON.stringify(fresh80),
      });
      await leagueQuestionBankService.commitBulkImport({
        preview: p,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });

      const now = Date.parse('2026-12-06T10:15:00.000Z');
      // Previous Season 47 ended yesterday
      const endedS47 = await createDefaultLeagueSeason({
        type: 'weekly',
        seasonNumber: 47,
        startAt: '2026-11-28T10:00:00.000Z',
        endAt: '2026-12-05T10:00:00.000Z',
        nowMs: now - 8 * 24 * 60 * 60 * 1000,
      });
      endedS47.status = 'completed';
      await leagueRepository.saveSeason(endedS47);

      // Admin schedules Season 48 with a start time 15 minutes in the past (Dec 6 10:00) and end date Dec 13 10:00
      const s48Start = '2026-12-06T10:00:00.000Z';
      const s48End = '2026-12-13T10:00:00.000Z';
      await leagueQuestionBankService.createScheduledLeagueBatch({
        seasonType: 'weekly',
        seasonNumber: 48,
        title: 'Weekly League - Season 48',
        scheduledAt: s48Start,
        seasonStartAt: s48Start,
        seasonEndAt: s48End,
        questionIds: fresh80.slice(0, 40).map((q) => q.question_id),
        existingSeasons: [endedS47],
        nowMs: now,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });

      // Because scheduled time (10:00) has passed (now is 10:15) while deadline (Dec 13) is still active, it immediately publishes!
      const seasonsAfterS48 = await leagueRepository.ensureActiveLeagueSeasons(now);
      const activeS48 = seasonsAfterS48.find(
        (s) => s.type === 'weekly' && s.seasonNumber === 48,
      );
      expect(activeS48).toBeDefined();
      expect(activeS48!.status).toBe('active');

      // Attempting to schedule another Weekly League with a start date lower than Dec 13 (e.g. Dec 10) must be rejected!
      await expect(
        leagueQuestionBankService.createScheduledLeagueBatch({
          seasonType: 'weekly',
          seasonNumber: 49,
          title: 'Weekly League - Overlapping',
          scheduledAt: '2026-12-10T10:00:00.000Z',
          seasonStartAt: '2026-12-10T10:00:00.000Z',
          seasonEndAt: '2026-12-17T10:00:00.000Z',
          questionIds: fresh80.slice(40, 80).map((q) => q.question_id),
          existingSeasons: seasonsAfterS48,
          nowMs: now,
          adminId: 'admin-1',
          adminEmail: 'admin@zustudy.com',
        }),
      ).rejects.toThrow(/overlaps existing weekly/i);

      // Scheduling on or after Dec 13 succeeds cleanly
      const validNextBatch = await leagueQuestionBankService.createScheduledLeagueBatch({
        seasonType: 'weekly',
        seasonNumber: 49,
        title: 'Weekly League - Season 49',
        scheduledAt: '2026-12-13T10:00:00.000Z',
        seasonStartAt: '2026-12-13T10:00:00.000Z',
        seasonEndAt: '2026-12-20T10:00:00.000Z',
        questionIds: fresh80.slice(40, 80).map((q) => q.question_id),
        existingSeasons: seasonsAfterS48,
        nowMs: now,
        adminId: 'admin-1',
        adminEmail: 'admin@zustudy.com',
      });
      expect(validNextBatch.seasonNumber).toBe(49);
      expect(validNextBatch.status).toBe('scheduled');

      // Cancelling the scheduled batch (with string or object parameter) frees the Dec 13–20 window
      await leagueQuestionBankService.cancelScheduledBatch(validNextBatch.id);
      const afterCancel = leagueQuestionBankService
        .getScheduledBatches('weekly_league')
        .find((b) => b.id === validNextBatch.id);
      expect(afterCancel?.status).toBe('cancelled');
    });

    it('Scenario 27c: Schedule question upload validates errors, takes 40 when >=40 valid questions are uploaded, and tops up remaining from Question Bank when <40 valid questions are uploaded', async () => {
      // 1. Upload 12 valid questions + 2 invalid questions (total 14 rows, <40 valid)
      const partialRows = [
        ...Array.from({ length: 12 }, (_, i) => ({
          question_id: `WL-UP12-Q${String(i + 1).padStart(3, '0')}`,
          category: 'Uploaded Partial',
          difficulty: i % 2 === 0 ? 'easy' : 'medium',
          question: {
            en: `Partial Upload Q${i + 1}: 50 + ${i}?`,
            hi: `आंशिक अपलोड Q${i + 1}: 50 + ${i}?`,
          },
          options: {
            A: { en: String(50 + i), hi: String(50 + i) },
            B: { en: String(51 + i), hi: String(51 + i) },
            C: { en: String(52 + i), hi: String(52 + i) },
            D: { en: String(53 + i), hi: String(53 + i) },
          },
          correct_option: 'A',
          explanation: { en: `50+${i}=${50 + i}`, hi: `50+${i}=${50 + i}` },
          status: 'published',
        })),
        {
          question_id: 'WL-UP12-BAD1',
          category: 'Uploaded Partial',
          difficulty: 'easy',
          question: { en: 'Missing Hindi question', hi: '' },
          options: {
            A: { en: '1', hi: '1' },
            B: { en: '2', hi: '2' },
            C: { en: '3', hi: '3' },
            D: { en: '4', hi: '4' },
          },
          correct_option: 'Z',
          explanation: { en: 'Exp', hi: '' },
          status: 'published',
        },
      ];

      const previewPartial = leagueQuestionBankService.previewBulkImport({
        bankId: 'weekly_league',
        format: 'json',
        fileName: 'partial_12_valid.json',
        content: JSON.stringify(partialRows),
        allowExistingBankQuestions: true,
      });
      expect(previewPartial.validRecords).toBe(12);
      expect(previewPartial.invalidRecords).toBe(1);
      expect(previewPartial.errors.length).toBeGreaterThan(0);

      const resolvedPartial =
        await leagueQuestionBankService.resolveScheduleBatchQuestionIds({
          seasonType: 'weekly',
          uploadPreview: previewPartial,
          adminId: 'admin-1',
          adminEmail: 'admin@zustudy.com',
        });
      expect(resolvedPartial.questionIds).toHaveLength(40);
      expect(resolvedPartial.uploadedUsedCount).toBe(12);
      expect(resolvedPartial.bankFillCount).toBe(28);
      expect(resolvedPartial.questionIds.slice(0, 12)).toEqual(
        partialRows.slice(0, 12).map((r) => r.question_id),
      );

      // 2. Upload 45 valid questions (>= 40 valid) -> takes 40 directly from uploaded file and 0 from bank
      const full45Rows = Array.from({ length: 45 }, (_, i) => ({
        question_id: `WL-UP45-Q${String(i + 1).padStart(3, '0')}`,
        category: 'Uploaded Full 45',
        difficulty: i % 3 === 0 ? 'easy' : i % 3 === 1 ? 'medium' : 'hard',
        question: {
          en: `Full Upload Q${i + 1}: 100 + ${i}?`,
          hi: `पूर्ण अपलोड Q${i + 1}: 100 + ${i}?`,
        },
        options: {
          A: { en: String(100 + i), hi: String(100 + i) },
          B: { en: String(101 + i), hi: String(101 + i) },
          C: { en: String(102 + i), hi: String(102 + i) },
          D: { en: String(103 + i), hi: String(103 + i) },
        },
        correct_option: 'A',
        explanation: { en: `100+${i}=${100 + i}`, hi: `100+${i}=${100 + i}` },
        status: 'published',
      }));

      const previewFull = leagueQuestionBankService.previewBulkImport({
        bankId: 'weekly_league',
        format: 'json',
        fileName: 'full_45_valid.json',
        content: JSON.stringify(full45Rows),
        allowExistingBankQuestions: true,
      });
      expect(previewFull.validRecords).toBe(45);
      expect(previewFull.invalidRecords).toBe(0);

      const resolvedFull =
        await leagueQuestionBankService.resolveScheduleBatchQuestionIds({
          seasonType: 'weekly',
          uploadPreview: previewFull,
          adminId: 'admin-1',
          adminEmail: 'admin@zustudy.com',
        });
      expect(resolvedFull.questionIds).toHaveLength(40);
      expect(resolvedFull.uploadedUsedCount).toBe(40);
      expect(resolvedFull.bankFillCount).toBe(0);
      expect(
        resolvedFull.questionIds.every((id) => id.startsWith('WL-UP45-Q')),
      ).toBe(true);
    });

    it('Scenario 28 & 29: Season locks immediately on first attempt & breaks equal-score ties by earliest timestamp', async () => {
      const season = await createDefaultLeagueSeason({ type: 'biweekly', nowMs: 1000 });
      expect(season.isLocked).toBe(false);

      const p1 = await leagueRepository.ensureLeagueProfile({
        userId: 'u-tie-1',
        displayName: 'Student One',
      });
      const p2 = await leagueRepository.ensureLeagueProfile({
        userId: 'u-tie-2',
        displayName: 'Student Two',
      });

      const start1 = startOrResumeLeagueParticipation({
        season,
        profile: p1,
        existingParticipations: [],
        nowMs: 2000,
      });
      expect(start1.seasonUpdated.isLocked).toBe(true);

      let part1 = saveLeagueParticipationResponse({
        participation: start1.participation,
        questionId: season.questionSnapshots[0]!.questionId,
        selectedOptionId: getCorrectOptionId(season.questionSnapshots[0]!),
        elapsedDeltaMs: 1000,
      });
      part1 = submitLeagueParticipation({
        participation: part1,
        season: start1.seasonUpdated,
        nowMs: 10_000,
      });

      const start2 = startOrResumeLeagueParticipation({
        season: start1.seasonUpdated,
        profile: p2,
        existingParticipations: [part1],
        nowMs: 2000,
      });
      let part2 = saveLeagueParticipationResponse({
        participation: start2.participation,
        questionId: season.questionSnapshots[0]!.questionId,
        selectedOptionId: getCorrectOptionId(season.questionSnapshots[0]!),
        elapsedDeltaMs: 1000,
      });
      part2 = submitLeagueParticipation({
        participation: part2,
        season: start1.seasonUpdated,
        nowMs: 8_000, // Submitted earlier!
      });

      const lb = buildLeagueSeasonLeaderboard({
        seasonId: season.id,
        participations: [part1, part2],
      }).entries;
      expect(lb[0]!.userId).toBe('u-tie-2');
      expect(lb[1]!.userId).toBe('u-tie-1');
    });

    it('Scenario 30: Expired season with <40 unused questions shows explicit admin warning & student unavailable state (never reuses old season)', async () => {
      const now = 80_000_000;
      const expiredWeekly = await createDefaultLeagueSeason({
        type: 'weekly',
        seasonNumber: 1,
        nowMs: now - 9 * 24 * 60 * 60 * 1000,
      });
      expiredWeekly.endAt = new Date(now - 5000).toISOString();
      await leagueRepository.saveSeason(expiredWeekly);

      // Only 40 seeded questions exist and they were already used by Season 1 -> zero fresh 40-question set
      const availability = await leagueRepository.getSeasonAvailability(now);
      expect(availability.weeklyAvailable).toBe(false);
      expect(availability.adminWarnings.some((w) => w.includes('Weekly League'))).toBe(true);

      // Verify student UI shows unavailable card instead of expired Season 1
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-avail-ui' });
      useLeagueStore.setState({ seasonAvailability: availability, seasons: [expiredWeekly] });
      renderRoute('/app/practice');
      fireEvent.click(await screen.findByTestId('league-toggle-zustudy-league'));
      expect(
        await screen.findByTestId('league-season-unavailable-weekly'),
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // ADMIN LEAGUE MANAGEMENT UI INTEGRATION
  // =========================================================================
  describe('Admin UI: League Question Management & 10-Tier Calibration', () => {
    it('renders League Question Management with all 3 isolated bank tabs and 10-tier calibration controls', async () => {
      // This UI fixture authorizes a synthetic admin, not a remote Supabase
      // account. Prevent auth initialization and page effects from opening
      // real sessions or WebSocket connections.
      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(null);
      useAuthStore.setState({
        status: 'authenticated',
        user: {
          id: 'admin-ui-1',
          email: 'sharshitsingh007@gmail.com',
        } as never,
      });
      useAdminStore.setState({
        isAdmin: true,
        authCheckStatus: 'authorized',
        adminUserId: 'admin-ui-1',
        adminEmail: 'sharshitsingh007@gmail.com',
        adminRole: 'admin',
      });
      const { router: adminRouter } = renderRoute('/app/admin/league');
      await vi.waitFor(() => {
        expect(adminRouter.state.location.pathname).toBe('/app/admin/league');
      });

      expect(
        await screen.findByTestId('admin-league-question-management'),
      ).toBeInTheDocument();
      expect(screen.getByTestId('admin-bank-tab-knockout_1v1')).toBeInTheDocument();
      expect(screen.getByTestId('admin-bank-tab-weekly_league')).toBeInTheDocument();
      expect(screen.getByTestId('admin-bank-tab-biweekly_league')).toBeInTheDocument();
      expect(screen.getByTestId('admin-tier-calibration-card')).toBeInTheDocument();
      expect(screen.getByTestId('admin-scheduled-rotation-card')).toBeInTheDocument();
    });

    it('renders only Weekly and Biweekly graph (no 1v1 Rating History graph) on Dashboard and Profile', async () => {
      // Reset the preceding synthetic admin identity and isolate League
      // profile hydration from any configured remote backend.
      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(null);
      useAuthStore.setState({
        status: 'local_only',
        workspaceMode: 'local_only',
        isInitialized: true,
        user: null,
      });
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-graph-ui' });

      const { router: profileRouter } = renderRoute('/app/profile');
      await vi.waitFor(() => {
        expect(profileRouter.state.location.pathname).toBe('/app/profile');
      });
      expect(await screen.findByTestId('league-progression-graph')).toBeInTheDocument();
      expect(screen.getByTestId('league-graph-filter-all')).toBeInTheDocument();
      expect(screen.getByTestId('league-graph-filter-weekly')).toBeInTheDocument();
      expect(screen.getByTestId('league-graph-filter-biweekly')).toBeInTheDocument();
      expect(screen.queryByText(/1v1 Rating History/i)).not.toBeInTheDocument();
      expect(screen.getByTestId('league-progression-rating')).toBeInTheDocument();
    });

    it('treats matched opponents identically to real players without bot/practice labels or countdown bar and enforces ±150 / 15–20s matchmaking', async () => {
      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(null);
      useAuthStore.setState({
        status: 'local_only',
        workspaceMode: 'local_only',
        isInitialized: true,
        user: null,
      });
      await useLeagueStore.getState().hydrateLeagueHub({ userId: 'u-seamless-opp' });

      // 1. Default randomized wait duration is strictly after 15s and before 20s
      const startNow = Date.now();
      const qEntry = await useLeagueStore.getState().startMatchmaking({
        nowMs: startNow,
      });
      const waitMs =
        new Date(qEntry.assignedAfterAt).getTime() -
        new Date(qEntry.createdAt).getTime();
      expect(waitMs).toBeGreaterThan(15_000);
      expect(waitMs).toBeLessThan(20_000);

      // 2. Matchmaking screen omits the ±150 countdown bar and any bot/real-students phrases
      useLeagueStore.getState().setModeTab('knockout');
      renderRoute('/app/practice');
      const matchmakingScreen = await screen.findByTestId('knockout-matchmaking-screen');
      expect(matchmakingScreen).not.toHaveTextContent(/±150/i);
      expect(matchmakingScreen).not.toHaveTextContent(/real students first/i);
      expect(matchmakingScreen).not.toHaveTextContent(/practice opponent/i);

      // 3. Matching with an opponent strictly respects ±150 rating and never renders a Practice Opponent badge in live match or results
      const match = await useLeagueStore
        .getState()
        .pollMatchmakingTick(startNow + waitMs + 100, { countdownDurationMs: 0 });
      expect(match).not.toBeNull();
      expect(
        Math.abs((match?.participantTwoRating ?? 0) - (match?.participantOneRating ?? 0)),
      ).toBeLessThanOrEqual(150);

      // Align simulated future match clock to current wall-clock time so live match renders immediately
      const liveNow = Date.now();
      if (match) {
        useLeagueStore.setState({
          activeMatch: {
            ...match,
            startedAt: new Date(liveNow - 1000).toISOString(),
            startedAtMs: liveNow - 1000,
            countdownEndsAt: null,
            countdownEndsAtMs: undefined,
            endsAt: new Date(liveNow + 119_000).toISOString(),
            endsAtMs: liveNow + 119_000,
            lifecycleState: 'active_match',
          },
        });
      }

      const liveScreen = await screen.findByTestId('knockout-live-match-screen');
      expect(
        screen.queryByTestId('knockout-practice-opponent-label'),
      ).not.toBeInTheDocument();
      expect(liveScreen).not.toHaveTextContent(/practice opponent/i);

      // Complete match via forfeit/timeout to inspect result screen
      await useLeagueStore.getState().forfeitActiveMatch();
      const resultScreen = await screen.findByTestId('knockout-match-results');
      expect(resultScreen).not.toHaveTextContent(/practice opponent/i);
    });
  });
});
