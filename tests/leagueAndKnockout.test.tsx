import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculateKnockoutQuestionScore,
  checkMathematicalEarlyKnockout,
  getLeagueTierName,
  getLeagueTierProgress,
  LEAGUE_TIER_DEFINITIONS,
} from '@/services/league/leagueRatingEngine';
import {
  buildDefaultVirtualOpponentsPool,
  generatePermanentStudentId,
  generateVirtualOpponentMatchSchedule,
  selectCalibratedVirtualOpponent,
  VIRTUAL_OPPONENT_FIRST_NAMES,
  VIRTUAL_OPPONENT_SURNAMES,
} from '@/services/league/virtualOpponentEngine';
import {
  createKnockoutMatchRecord,
  finalizeKnockoutMatch,
  getVisibleOpponentAnswersAtTime,
  submitPlayerKnockoutAnswer,
  summarizeParticipantAnswers,
} from '@/services/league/knockoutMatchEngine';
import {
  buildLeagueSeasonLeaderboard,
  createDefaultLeagueSeason,
  saveLeagueParticipationResponse,
  startOrResumeLeagueParticipation,
  submitLeagueParticipation,
} from '@/services/league/zustudyLeagueEngine';
import {
  loadBalancedLeagueQuestionSet,
  loadSpeedMathsQuestionsForKnockout,
} from '@/services/league/leagueQuestionPool';
import { hydrateServerKnockoutAnswers, leagueRepository } from '@/services/league/leagueRepository';
import { useLeagueStore } from '@/store/useLeagueStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { createDemoSession } from '@/features/auth/services/session';
import { renderRoute } from './renderRoute';

describe('ZUSTUDY LEAGUE, 1v1 Knockout, Weekly/Biweekly Leagues & Immediate 50-MCQ Topic Quiz', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await useLeagueStore.getState().resetStoreForTests();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  it('counts privacy-masked bot answers rather than falsely marking all scoring answers skipped', () => {
    // The prior broken result displayed score 975 and speed bonus +100 but
    // zero correct and zero incorrect because selected_option_id was masked.
    const maskedRows = Array.from({ length: 15 }, (_, i) => ({
      id: 'bot-' + i,
      question_id: 'q-' + i,
      question_index: i,
      is_virtual: true,
      did_answer: true,
      selected_option_id: null,
      is_correct: i < 10,
      response_time_ms: 4000,
      base_points: i < 10 ? 100 : -25,
      speed_bonus: i < 10 ? 10 : 0,
      points_awarded: i < 10 ? 110 : -25,
      submitted_at: '2026-11-21T12:00:00.000Z',
    }));
    const answers = hydrateServerKnockoutAnswers('test-match', maskedRows, 'bot-learner');
    expect(answers).toHaveLength(15);
    expect(answers.every((a) => a.isVirtual)).toBe(true);
    expect(answers.every((a) => a.selectedOptionId === '__hidden_opponent_choice__')).toBe(true);
    const summary = summarizeParticipantAnswers(answers, 15);
    expect(summary.score).toBe(975);
    expect(summary.correctCount).toBe(10);
    expect(summary.incorrectCount).toBe(5);
    expect(summary.speedBonusTotal).toBe(100);
    expect(summary.unansweredCount).toBe(0);

    const skipped = hydrateServerKnockoutAnswers('test-match', [{
      ...maskedRows[0],
      id: 'skipped-bot-answer',
      did_answer: false,
      is_correct: false,
      base_points: 0,
      speed_bonus: 0,
      points_awarded: 0,
    }], 'bot-learner');
    expect(skipped[0].selectedOptionId).toBeNull();
    const skippedSummary = summarizeParticipantAnswers(skipped, 15);
    expect(skippedSummary.correctCount).toBe(0);
    expect(skippedSummary.incorrectCount).toBe(0);
    expect(skippedSummary.skippedCount).toBe(1);

    // Human opponents are also privacy-masked in the live RPC. They must be
    // counted as correct/incorrect, not recorded as skipped.
    const hiddenHuman = hydrateServerKnockoutAnswers('test-match', [{
      ...maskedRows[0],
      id: 'hidden-human-answer',
      is_virtual: false,
      did_answer: true,
      is_correct: true,
    }], 'other-student');
    expect(hiddenHuman[0].isVirtual).toBe(false);
    expect(hiddenHuman[0].selectedOptionId).toBe('__hidden_opponent_choice__');
    expect(summarizeParticipantAnswers(hiddenHuman, 15).correctCount).toBe(1);
  });

  describe('1. League Rating, 10 League Tiers & Permanent Student ID', () => {
    it('correctly maps ratings across all 10 official League Tiers and starts new students at 400 (Learner)', () => {
      expect(LEAGUE_TIER_DEFINITIONS).toHaveLength(10);
      expect(getLeagueTierName(0)).toBe('Beginner');
      expect(getLeagueTierName(200)).toBe('Beginner');
      expect(getLeagueTierName(201)).toBe('Novice');
      expect(getLeagueTierName(399)).toBe('Novice');
      expect(getLeagueTierName(400)).toBe('Learner');
      expect(getLeagueTierName(599)).toBe('Learner');
      expect(getLeagueTierName(600)).toBe('Intermediate');
      expect(getLeagueTierName(800)).toBe('Advanced');
      expect(getLeagueTierName(1000)).toBe('Skilled');
      expect(getLeagueTierName(1250)).toBe('Expert');
      expect(getLeagueTierName(1500)).toBe('Professional');
      expect(getLeagueTierName(1800)).toBe('Master');
      expect(getLeagueTierName(2099)).toBe('Master');
      expect(getLeagueTierName(2100)).toBe('Elite');
      expect(getLeagueTierName(2500)).toBe('Elite');

      const progress = getLeagueTierProgress(400);
      expect(progress.currentTier.tier).toBe('Learner');
      expect(progress.nextTier?.tier).toBe('Intermediate');
      expect(progress.pointsNeededForNextTier).toBe(200);
    });

    it('generates a permanent normalized Student ID and never regenerates it on subsequent profile calls', async () => {
      const existing = new Set<string>(['harshitsingh145']);
      const id = generatePermanentStudentId({
        displayName: 'Harshit Singh!',
        existingStudentIds: existing,
        seed: 'test-seed-1',
      });
      expect(id).toMatch(/^harshitsingh\d+$/);
      expect(id).not.toBe('harshitsingh145');

      const profile1 = await leagueRepository.ensureLeagueProfile({
        userId: 'user-test-1',
        displayName: 'Aarav Sharma',
      });
      expect(profile1.rating).toBe(400);
      expect(profile1.tier).toBe('Learner');
      expect(profile1.studentId).toMatch(/^aaravsharma\d+$/);

      // Calling ensureLeagueProfile again with a different displayName must preserve the permanent Student ID
      const profile2 = await leagueRepository.ensureLeagueProfile({
        userId: 'user-test-1',
        displayName: 'Completely Different Name',
      });
      expect(profile2.studentId).toBe(profile1.studentId);
    });
  });

  describe('2. 1v1 Knockout Scoring, Speed Bonuses & Mathematical Early Victory', () => {
    it('awards mutually exclusive speed bonuses (+15 for <=3s, +10 for <=6s), +100 correct, -25 wrong, and 0 skipped', () => {
      // Very fast correct (<= 3000ms) -> 100 + 15 = 115
      const veryFast = calculateKnockoutQuestionScore({
        isCorrect: true,
        isSkipped: false,
        responseTimeMs: 2400,
      });
      expect(veryFast.basePoints).toBe(100);
      expect(veryFast.speedBonus).toBe(15);
      expect(veryFast.pointsAwarded).toBe(115);

      // Fast correct (> 3000ms and <= 6000ms) -> 100 + 10 = 110
      const fast = calculateKnockoutQuestionScore({
        isCorrect: true,
        isSkipped: false,
        responseTimeMs: 4800,
      });
      expect(fast.basePoints).toBe(100);
      expect(fast.speedBonus).toBe(10);
      expect(fast.pointsAwarded).toBe(110);

      // Normal correct (> 6000ms) -> 100 + 0 = 100
      const normal = calculateKnockoutQuestionScore({
        isCorrect: true,
        isSkipped: false,
        responseTimeMs: 8500,
      });
      expect(normal.pointsAwarded).toBe(100);

      // Incorrect -> -25
      const wrong = calculateKnockoutQuestionScore({
        isCorrect: false,
        isSkipped: false,
        responseTimeMs: 2000,
      });
      expect(wrong.pointsAwarded).toBe(-25);

      // Unanswered / Skipped -> 0
      const skipped = calculateKnockoutQuestionScore({
        isCorrect: false,
        isSkipped: true,
        responseTimeMs: 5000,
      });
      expect(skipped.pointsAwarded).toBe(0);
    });

    it('triggers early mathematical knockout only when the trailing player cannot even tie with max +115 per remaining question', () => {
      // Player 1 has 1000 pts (finished all 15 Qs), Opponent has 600 pts with 3 Qs remaining (max possible = 600 + 3*115 = 945 < 1000)
      const unbeatable = checkMathematicalEarlyKnockout({
        playerOneScore: 1000,
        playerOneAnsweredCount: 15,
        playerTwoScore: 600,
        playerTwoAnsweredCount: 12,
        totalQuestions: 15,
      });
      expect(unbeatable.isEarlyKnockout).toBe(true);
      expect(unbeatable.winnerSlot).toBe('playerOne');

      // If Opponent has 4 Qs remaining (600 + 4*115 = 1060 >= 1000), comeback is still possible!
      const comebackPossible = checkMathematicalEarlyKnockout({
        playerOneScore: 1000,
        playerOneAnsweredCount: 15,
        playerTwoScore: 600,
        playerTwoAnsweredCount: 11,
        totalQuestions: 15,
      });
      expect(comebackPossible.isEarlyKnockout).toBe(false);
      expect(comebackPossible.winnerSlot).toBeNull();
    });
  });

  describe('3. Virtual Opponent Pool, Timestamp-Gated Scoreboard & Idempotent Rating Updates', () => {
    it('generates diverse four-digit identities strictly within the rating band, including tier boundaries', () => {
      const pool = buildDefaultVirtualOpponentsPool();
      for (const rating of [0, 200, 400, 600, 1250, 2100, 5000]) {
        const generated = Array.from({length: 40}, (_, i) => selectCalibratedVirtualOpponent({playerRating:rating,playerTier:getLeagueTierName(rating),pool,seed:`generated-${rating}-${i}`}));
        expect(new Set(generated.map(b=>b.studentId)).size).toBeGreaterThan(35);
        expect(generated.every(b=>Math.abs(b.rating-rating)<=150 && b.rating>=0 && b.tier===getLeagueTierName(b.rating) && /[a-z]\\d{4}$/.test(b.studentId))).toBe(true);
      }
    });
    it('maintains 100 unique first names and 100 unique surnames and reveals virtual opponent scores strictly as answers are submitted', async () => {
      expect(new Set(VIRTUAL_OPPONENT_FIRST_NAMES).size).toBe(100);
      expect(new Set(VIRTUAL_OPPONENT_SURNAMES).size).toBe(100);

      const pool = buildDefaultVirtualOpponentsPool();
      expect(pool).toHaveLength(60);
      expect(new Set(pool.map((v) => v.studentId)).size).toBe(60);
      expect(pool.every((v) => /\d{3,4}$/.test(v.studentId))).toBe(true);

      const bot = selectCalibratedVirtualOpponent({
        playerRating: 400,
        playerTier: 'Learner',
        pool,
      });
      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15 });
      expect(questions).toHaveLength(15);

      const startMs = 1_000_000;
      const schedule = generateVirtualOpponentMatchSchedule({
        matchId: 'match_test_1',
        opponent: bot,
        questions,
        startedAtMs: startMs,
        matchDurationMs: 120_000,
      });
      expect(schedule.length).toBeGreaterThan(0);

      const profile = await leagueRepository.ensureLeagueProfile({
        userId: 'user-sched',
        displayName: 'Aarav',
      });
      const match = createKnockoutMatchRecord({
        playerOne: profile,
        opponent: { kind: 'virtual', record: bot },
        questionSnapshots: questions,
        nowMs: startMs,
      });

      // At t = startMs, 0 virtual opponent answers have been submitted yet
      expect(getVisibleOpponentAnswersAtTime(match, startMs)).toHaveLength(0);

      // At t = first answer's submittedAtMs, at least 1 answer is visible
      const firstSubmitMs =
        match.participantTwoScheduledAnswers[0]!.submittedAtMs;
      expect(
        getVisibleOpponentAnswersAtTime(match, firstSubmitMs).length,
      ).toBeGreaterThanOrEqual(1);
    });

    it('applies Elo rating and W/L/D updates idempotently once per match', async () => {
      const profile = await leagueRepository.ensureLeagueProfile({
        userId: 'user-idem',
        displayName: 'Rohan Gupta',
      });
      const vPool = await leagueRepository.getVirtualOpponents();
      const bot = vPool[0]!;
      const questions = await loadSpeedMathsQuestionsForKnockout({ count: 15 });

      let match = createKnockoutMatchRecord({
        playerOne: profile,
        opponent: { kind: 'virtual', record: bot },
        questionSnapshots: questions,
        nowMs: 1_000_000,
      });

      // Player 1 answers all 15 correctly in 2 seconds each
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i]!;
        const correctOptId =
          q.answerSnapshot.kind === 'single_choice'
            ? q.answerSnapshot.correctOptionId
            : q.options[0]!.id;
        match = submitPlayerKnockoutAnswer({
          match,
          questionIndex: i,
          selectedOptionId: correctOptId,
          responseTimeMs: 2000,
          nowMs: 1_000_000 + (i + 1) * 2000,
        });
        if (match.status === 'completed') break;
      }

      if (match.status !== 'completed') {
        match = finalizeKnockoutMatch({
          match,
          endedReason: 'all_answered',
          nowMs: 1_035_000,
        });
      }

      const applied1 = await leagueRepository.applyCompletedMatchRatingOnce(
        match,
      );
      const ratingAfterFirstApply = applied1.profile.rating;
      expect(ratingAfterFirstApply).toBeGreaterThan(400);

      // Applying the same completed match a second time must be a no-op
      const applied2 = await leagueRepository.applyCompletedMatchRatingOnce(
        applied1.match,
      );
      expect(applied2.profile.rating).toBe(ratingAfterFirstApply);
      expect(applied2.profile.wins).toBe(1);
    });
  });

  describe('4. ZUSTUDY League (Weekly & Biweekly Seasons, Single Attempt & Tie-Broken Leaderboard)', () => {
    it('enforces one valid submission per student per season and breaks leaderboard ties by earliest submitted_at timestamp', async () => {
      const { snapshots } = await loadBalancedLeagueQuestionSet({
        count: 40,
        seed: 'test-season-seed',
      });
      expect(snapshots).toHaveLength(40);

      const season = await createDefaultLeagueSeason({
        type: 'weekly',
        nowMs: 1000,
      });

      const profileA = await leagueRepository.ensureLeagueProfile({
        userId: 'user-a',
        displayName: 'Aarav Mehta',
      });
      const profileB = await leagueRepository.ensureLeagueProfile({
        userId: 'user-b',
        displayName: 'Priya Sharma',
      });

      // Student A starts and submits
      let { participation: partA } = startOrResumeLeagueParticipation({
        season,
        profile: profileA,
        existingParticipations: [],
        nowMs: 1000,
      });

      // Answering first 5 questions correctly
      for (let i = 0; i < 5; i++) {
        const q = season.questionSnapshots[i]!;
        const correctOptId =
          q.answerSnapshot.kind === 'single_choice'
            ? q.answerSnapshot.correctOptionId
            : q.options[0]!.id;
        partA = saveLeagueParticipationResponse({
          participation: partA,
          questionId: q.questionId,
          selectedOptionId: correctOptId,
          elapsedDeltaMs: 3000,
        });
      }

      partA = submitLeagueParticipation({
        participation: partA,
        season,
        nowMs: 20_000, // Submitted at t = 20s
      });
      expect(partA.attemptStatus).toBe('submitted');
      expect(partA.score).toBe(12.5);

      // Calling startOrResumeLeagueParticipation again for Student A returns the locked submitted entry
      const { participation: resumedA } = startOrResumeLeagueParticipation({
        season,
        profile: profileA,
        existingParticipations: [partA],
        nowMs: 25_000,
      });
      expect(resumedA.id).toBe(partA.id);
      expect(resumedA.attemptStatus).toBe('submitted');

      // Student B achieves the exact same score (12.5) but submitted earlier at t = 15s
      let { participation: partB } = startOrResumeLeagueParticipation({
        season,
        profile: profileB,
        existingParticipations: [partA],
        nowMs: 1000,
      });
      for (let i = 0; i < 5; i++) {
        const q = season.questionSnapshots[i]!;
        const correctOptId =
          q.answerSnapshot.kind === 'single_choice'
            ? q.answerSnapshot.correctOptionId
            : q.options[0]!.id;
        partB = saveLeagueParticipationResponse({
          participation: partB,
          questionId: q.questionId,
          selectedOptionId: correctOptId,
          elapsedDeltaMs: 2500,
        });
      }
      partB = submitLeagueParticipation({
        participation: partB,
        season,
        nowMs: 15_000, // Earlier submission!
      });

      const { entries: leaderboard } = buildLeagueSeasonLeaderboard({
        seasonId: season.id,
        participations: [partA, partB],
        currentUserId: 'user-a',
      });

      expect(leaderboard).toHaveLength(2);
      expect(leaderboard[0]!.studentId).toBe(profileB.studentId);
      expect(leaderboard[0]!.rank).toBe(1);
      expect(leaderboard[1]!.studentId).toBe(profileA.studentId);
      expect(leaderboard[1]!.rank).toBe(2);
      expect(leaderboard[1]!.isCurrentUser).toBe(true);
    });
  });

  describe('5. UI Integration: LEAGUE Hub (Row 1, Row 2) & Immediate 50-MCQ Topic Quiz', () => {
    it('renders the LEAGUE hub with 1v1 Knockout selected by default, switches to ZUSTUDY League, and excludes Subject & Topic Discovery and active attempt banner', async () => {
      createDemoSession(); // Establish the same local workspace session used by real guests.
      await usePracticeStore.getState().seedStarterPracticeQuestions();
      await usePracticeStore.getState().startOrResumeTopicQuiz({
        topicId: 'tax_topic_speed_approx',
        subjectId: 'tax_subj_speed_maths',
      });
      renderRoute('/app/practice');

      expect(
        await screen.findByTestId('practice-arena-page'),
      ).toBeInTheDocument();

      // Row 1 toggles
      const knockoutToggle = screen.getByTestId('league-toggle-knockout');
      const zustudyLeagueToggle = screen.getByTestId(
        'league-toggle-zustudy-league',
      );
      expect(knockoutToggle).toHaveAttribute('aria-selected', 'true');
      expect(zustudyLeagueToggle).toHaveAttribute('aria-selected', 'false');

      // Row 2 defaults to 1v1 Knockout Arena Landing
      expect(screen.getByTestId('knockout-arena-landing')).toBeInTheDocument();
      expect(screen.getByTestId('knockout-heading')).toHaveTextContent(
        '1v1 KNOCKOUT',
      );
      expect(
        screen.getByTestId('knockout-find-opponent-btn'),
      ).toBeInTheDocument();

      // Switch Row 1 toggle to ZUSTUDY League
      fireEvent.click(zustudyLeagueToggle);
      expect(
        await screen.findByTestId('zustudy-league-view'),
      ).toBeInTheDocument();
      expect(
        await screen.findByTestId('zustudy-league-card-weekly'),
      ).toBeInTheDocument();
      expect(
        await screen.findByTestId('zustudy-league-card-biweekly'),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Knowledge Knockout/i)).not.toBeInTheDocument();

      // Subject & Topic Discovery and In-Progress Practice Session Found banner are removed from LEAGUE page
      expect(
        screen.queryByTestId('practice-subject-discovery-section'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('practice-active-attempt-banner'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('subject-discovery-card-tax_subj_mathematics'),
      ).not.toBeInTheDocument();

      // The competitive arena now exposes History here; Quick Practice
      // was intentionally removed from this utility bar.
      expect(screen.getByTestId('league-utility-actions')).toBeInTheDocument();
      expect(screen.getByTestId('league-practice-history-link')).toBeInTheDocument();
    });

    it('immediately starts a tier-entitled topic quiz without the configuration dialog', async () => {
      createDemoSession(); // This is an authenticated-route UI test, not a login test.
      await usePracticeStore.getState().seedStarterPracticeQuestions();
      renderRoute('/app/practice/subject/tax_subj_speed_maths');

      expect(
        await screen.findByTestId('practice-subject-discovery-page'),
      ).toBeInTheDocument();

      const topicBtn = await screen.findByTestId(
        'practice-topic-btn-tax_topic_speed_approx',
      );
      fireEvent.click(topicBtn);

      // The free membership policy allows 25 topic questions; Pro has 50.
      // Do not accidentally bypass entitlements in an integration test.
      expect(
        await screen.findByTestId('quiz-session-page', {}, { timeout: 4000 }),
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId('practice-setup-dialog'),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId('quiz-question-navigator')).toBeInTheDocument();
      expect(screen.getByTestId('navigator-q-1')).toBeInTheDocument();
      expect(screen.getByTestId('navigator-q-25')).toBeInTheDocument();
      expect(screen.queryByTestId('navigator-q-50')).not.toBeInTheDocument();
      expect(
        screen.getByTestId('navigator-submit-quiz-button'),
      ).toBeInTheDocument();
    });
  });
});
