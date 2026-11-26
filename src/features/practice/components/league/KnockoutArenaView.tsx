import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  SkipForward,
  Sparkles,
  Swords,
  Trophy,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  computeLiveMatchState,
  resolveMatchLifecyclePhase,
} from '@/services/league/knockoutMatchEngine';
import {
  getLeagueTierProgress,
  LEAGUE_TIER_DEFINITIONS,
} from '@/services/league/leagueRatingEngine';
import { resolveEducationalContentLanguage } from '@/services/questionBank/approvedCurriculum';
import { FriendKnockoutInvite } from './FriendKnockoutInvite';
import { useLeagueStore } from '@/store/useLeagueStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { DynamicKnockoutReview } from './DynamicKnockoutReview';
import { KnockoutVersusArtwork3D, LeagueTierCrest3D } from './LeagueArtwork3D';

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function getArenaStrings(lang: 'en' | 'hi' | 'hinglish') {
  if (lang === 'hi') {
    return {
      heading: '1v1 नॉकआउट',
      subtitle: 'दो मिनट की प्रतियोगी अभिक्षमता चुनौती में दूसरे छात्र से मुकाबला करें।',
      findOpponent: 'प्रतिद्वंद्वी खोजें',
      starting: 'शुरू हो रहा है...',
      searching: 'प्रतिद्वंद्वी खोजा जा रहा है...',
      cancelSearch: 'खोज रद्द करें',
      opponentFound: 'प्रतिद्वंद्वी मिल गया • मैच तैयार',
      matchStartsIn: 'मैच शुरू होने में',
      questionsRevealedSoon: 'दोनों खिलाड़ियों को एक साथ समान 15 प्रश्न मिलेंगे।',
      processingTitle: 'मैच परिणाम और रेटिंग अपडेट की जा रही है...',
      processingDesc: 'कृपया प्रतीक्षा करें जब तक सर्वर दोनों स्कोर की पुष्टि करता है।',
      playAgain: 'फिर से खेलें',
      backToArena: 'एरीना पर लौटें',
      victory: 'जीत',
      draw: 'ड्रॉ',
      defeat: 'हार',
      leaveMatch: 'मैच छोड़ें',
      skipQuestion: 'प्रश्न छोड़ें (0 अंक)',
      updatedStanding: 'अपडेटेड लीग रैंकिंग',
    };
  }
  if (lang === 'hinglish') {
    return {
      heading: '1v1 KNOCKOUT',
      subtitle: 'Do minute ke aptitude battle mein doosre student se compete karein.',
      findOpponent: 'FIND OPPONENT',
      starting: 'Starting Queue...',
      searching: 'Opponent dhoonda ja raha hai...',
      cancelSearch: 'Cancel Matchmaking',
      opponentFound: 'Opponent Found • Match Ready',
      matchStartsIn: 'Match shuru hoga',
      questionsRevealedSoon: 'Dono players ko ek saath same 15 questions milenge.',
      processingTitle: 'Finalizing Match & Updating Rating...',
      processingDesc: 'Server authoritative scores confirm kar raha hai.',
      playAgain: 'Play Again',
      backToArena: 'Back to Arena',
      victory: 'VICTORY',
      draw: 'DRAW',
      defeat: 'DEFEAT',
      leaveMatch: 'Leave / Forfeit Match',
      skipQuestion: 'Skip Question (0 pts)',
      updatedStanding: 'Updated League Standing',
    };
  }
  return {
    heading: '1v1 KNOCKOUT',
    subtitle: 'Compete against another student in a two-minute competitive aptitude battle.',
    findOpponent: 'FIND OPPONENT',
    starting: 'Starting Queue...',
    searching: 'Matchmaking Queue Active',
    cancelSearch: 'Cancel Matchmaking',
    opponentFound: 'Opponent Found • Match Ready',
    matchStartsIn: 'Match Starts In',
    questionsRevealedSoon: 'Both players receive the exact same 15 questions simultaneously.',
    processingTitle: 'Finalizing Match & Updating League Rating...',
    processingDesc: 'Please wait while the server verifies both scores and standings.',
    playAgain: 'Play Again',
    backToArena: 'Back to Arena',
    victory: 'VICTORY',
    draw: 'DRAW',
    defeat: 'DEFEAT',
    leaveMatch: 'Leave / Forfeit Match',
    skipQuestion: 'Skip Question (0 pts)',
    updatedStanding: 'Updated League Standing',
  };
}

export function KnockoutArenaView() {
  const interfaceLanguage = usePreferenceStore(
    (s) => s.preference.interfaceLanguage,
  );
  const contentLang = resolveEducationalContentLanguage(interfaceLanguage);
  const isHindiContent = contentLang === 'hi';
  const ui = getArenaStrings(interfaceLanguage);

  const profile = useLeagueStore((s) => s.profile);
  const activeQueueEntry = useLeagueStore((s) => s.activeQueueEntry);
  const activeMatch = useLeagueStore((s) => s.activeMatch);
  const completedMatchForResult = useLeagueStore(
    (s) => s.completedMatchForResult,
  );
  const isStartingMatchmaking = useLeagueStore((s) => s.isStartingMatchmaking);
  const isSubmittingAnswer = useLeagueStore((s) => s.isSubmittingAnswer);
  const isProcessingResult = useLeagueStore((s) => s.isProcessingResult);
  const matchSyncError = useLeagueStore((s) => s.error);

  const startMatchmaking = useLeagueStore((s) => s.startMatchmaking);
  const cancelMatchmaking = useLeagueStore((s) => s.cancelMatchmaking);
  const pollMatchmakingTick = useLeagueStore((s) => s.pollMatchmakingTick);
  const submitKnockoutAnswer = useLeagueStore((s) => s.submitKnockoutAnswer);
  const tickActiveMatch = useLeagueStore((s) => s.tickActiveMatch);
  const forfeitActiveMatch = useLeagueStore((s) => s.forfeitActiveMatch);
  const playAgain = useLeagueStore((s) => s.playAgain);
  const dismissMatchResult = useLeagueStore((s) => s.dismissMatchResult);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showTierScale, setShowTierScale] = useState(false);
  const [friendWaiting,setFriendWaiting]=useState(false);
  const questionDisplayedAtRef = useRef<number>(Date.now());
  const [antiCheatNotice, setAntiCheatNotice] = useState('');

  // Lightweight protection only: 1v1 matches do not force fullscreen.
  useEffect(() => {
    if (!activeMatch || activeMatch.status !== 'in_progress') return;
    const prevent = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      setAntiCheatNotice('Right-click, copying and pasting are disabled during 1v1 matches.');
    };
    const shortcuts = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 's', 'u'].includes(e.key.toLowerCase())) {
        prevent(e);
      }
    };
    for (const name of ['contextmenu', 'copy', 'cut', 'paste', 'dragstart']) {
      document.addEventListener(name, prevent, true);
    }
    document.addEventListener('keydown', shortcuts, true);
    return () => {
      for (const name of ['contextmenu', 'copy', 'cut', 'paste', 'dragstart']) {
        document.removeEventListener(name, prevent, true);
      }
      document.removeEventListener('keydown', shortcuts, true);
    };
  }, [activeMatch?.id, activeMatch?.status]);

  const currentQuestionIndex = activeMatch
    ? activeMatch.participantOneAnswers.length
    : 0;

  useEffect(() => {
    const baseMs = activeMatch?.startedAtMs
      ? Math.max(Date.now(), activeMatch.startedAtMs)
      : Date.now();
    questionDisplayedAtRef.current = baseMs;
  }, [activeMatch?.id, activeMatch?.startedAtMs, currentQuestionIndex]);

  // Tick timer while matchmaking or in an active match (including pre-match countdown)
  useEffect(() => {
    if (
      !activeQueueEntry &&
      (!activeMatch || activeMatch.status !== 'in_progress')
    ) {
      return;
    }
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (activeQueueEntry && activeQueueEntry.status === 'searching') {
        void pollMatchmakingTick(current);
      }
      if (activeMatch && activeMatch.status === 'in_progress') {
        void tickActiveMatch(current);
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [activeQueueEntry, activeMatch, pollMatchmakingTick, tickActiveMatch]);

  const phaseInfo = useMemo(() => {
    if (!activeMatch) return null;
    return resolveMatchLifecyclePhase(activeMatch, nowMs);
  }, [activeMatch, nowMs]);

  const liveMatchState = useMemo(() => {
    if (!activeMatch || activeMatch.status !== 'in_progress') return null;
    if (phaseInfo && phaseInfo.phase !== 'active_match') return null;
    return computeLiveMatchState(activeMatch, nowMs);
  }, [activeMatch, phaseInfo, nowMs]);

  if (!profile) {
    return null;
  }

  const tierProgress = getLeagueTierProgress(profile.rating);

  // 0. RESULT PROCESSING STATE (Never render 0-score flicker before server confirmation)
  if (isProcessingResult) {
    return (
      <Card
        className="overflow-hidden border-2 border-indigo-500/40 bg-surface p-8 sm:p-12 text-center shadow-xl"
        data-testid="knockout-result-processing"
      >
        <div className="mx-auto max-w-md space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/10 border border-indigo-500/30">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          </div>
          <h2 className="text-xl font-black text-text-primary">
            {ui.processingTitle}
          </h2>
          <p className="text-sm text-text-secondary">{ui.processingDesc}</p>
        </div>
      </Card>
    );
  }

  // 1. POST-MATCH RESULTS SCREEN
  if (completedMatchForResult && !activeMatch) {
    const summary = completedMatchForResult.finalSummary;
    if (!summary) {
      return (
        <Card
          className="overflow-hidden border-2 border-indigo-500/40 bg-surface p-8 text-center shadow-xl"
          data-testid="knockout-result-processing"
        >
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-500" />
          <p className="mt-3 text-sm font-semibold text-text-secondary">
            {ui.processingTitle}
          </p>
        </Card>
      );
    }

    const isWin = completedMatchForResult.outcomeForPlayerOne === 'win';
    const isDraw = completedMatchForResult.outcomeForPlayerOne === 'draw';
    const p1Summary = summary.playerOne;
    const p2Summary = summary.playerTwo;
    const ratingDelta = p1Summary.ratingDelta;
    const resultRatingAfter = p1Summary.ratingAfter;
    const resultTierAfter = p1Summary.tierAfter;

    return (
      <Card
        className="relative overflow-hidden border-2 border-primary/30 bg-surface p-6 sm:p-8 shadow-xl"
        data-testid="knockout-match-results"
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Outcome Header */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black uppercase tracking-widest ${
                isWin
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : isDraw
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
              }`}
              data-testid="knockout-result-outcome-badge"
            >
              <Trophy className="h-4 w-4" />
              {isWin ? ui.victory : isDraw ? ui.draw : ui.defeat}
            </div>

            {completedMatchForResult.endedReason === 'early_knockout' && (
              <Badge
                variant="warning"
                className="gap-1.5 text-xs font-bold"
                data-testid="knockout-early-victory-badge"
              >
                <Zap className="h-3.5 w-3.5" />
                Early Mathematical Knockout: Unbeatable Lead!
              </Badge>
            )}

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
              {isWin
                ? 'Outstanding Knockout Triumph!'
                : isDraw
                  ? 'Deadlock in the Arena!'
                  : 'Valiant Effort: Review & Strike Back!'}
            </h2>
            <p className="text-sm text-text-secondary">
              {completedMatchForResult.endedReason === 'early_knockout'
                ? 'Match concluded immediately once the score gap exceeded the maximum possible remaining points.'
                : '1v1 aptitude match completed.'}
            </p>
          </div>

          {/* Score Comparison Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Player 1 Card */}
            <div
              className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-5 space-y-3"
              data-testid="knockout-result-player1-card"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    YOU
                  </span>
                  <p
                    className="font-mono text-base font-black text-text-primary"
                    data-testid="knockout-result-player1-id"
                  >
                    {completedMatchForResult.participantOneStudentId}
                  </p>
                </div>
                <LeagueTierCrest3D tier={resultTierAfter} size={38} />
              </div>
              <div className="flex items-baseline justify-between border-t border-border/60 pt-3">
                <span className="text-xs font-semibold text-text-secondary">
                  Final Score
                </span>
                <span
                  className="text-3xl font-black text-primary"
                  data-testid="knockout-result-player1-score"
                >
                  {p1Summary.score}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-text-secondary pt-1">
                <div>
                  Correct:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {p1Summary.correctCount}
                  </strong>
                </div>
                <div>
                  Incorrect:{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {p1Summary.incorrectCount}
                  </strong>
                </div>
                <div>
                  Speed Bonus:{' '}
                  <strong className="text-amber-600 dark:text-amber-400">
                    +{p1Summary.speedBonusTotal}
                  </strong>
                </div>
                <div>
                  Time Taken:{' '}
                  <strong className="text-text-primary">
                    {Math.round(p1Summary.totalTimeTakenMs / 1000)}s
                  </strong>
                </div>
              </div>
            </div>

            {/* Opponent Card */}
            <div
              className="rounded-2xl border border-border bg-surface-elevated/60 p-5 space-y-3"
              data-testid="knockout-result-opponent-card"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      OPPONENT
                    </span>
                    {completedMatchForResult.isVirtualOpponent && (
                      <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-text-muted">
                        Practice Opponent
                      </span>
                    )}
                  </div>
                  <p
                    className="font-mono text-base font-black text-text-primary"
                    data-testid="knockout-result-opponent-id"
                  >
                    {completedMatchForResult.participantTwoStudentId}
                  </p>
                </div>
                <LeagueTierCrest3D
                  tier={completedMatchForResult.participantTwoTier}
                  size={38}
                />
              </div>
              <div className="flex items-baseline justify-between border-t border-border/60 pt-3">
                <span className="text-xs font-semibold text-text-secondary">
                  Final Score
                </span>
                <span
                  className="text-3xl font-black text-text-primary"
                  data-testid="knockout-result-opponent-score"
                >
                  {p2Summary.score}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-text-secondary pt-1">
                <div>
                  Correct:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {p2Summary.correctCount}
                  </strong>
                </div>
                <div>
                  Incorrect:{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {p2Summary.incorrectCount}
                  </strong>
                </div>
                <div>
                  Speed Bonus:{' '}
                  <strong className="text-amber-600 dark:text-amber-400">
                    +{p2Summary.speedBonusTotal}
                  </strong>
                </div>
                <div>
                  Tier:{' '}
                  <strong className="text-text-primary">
                    {completedMatchForResult.participantTwoTier}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {completedMatchForResult.questionIds.some(id => id.startsWith('kv2_')) && (
            <DynamicKnockoutReview match={completedMatchForResult} hindi={isHindiContent} />
          )}

          {/* Authoritative Match League Rating & Tier Update Banner */}
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-muted/40 px-5 py-4"
            data-testid="knockout-result-rating-summary"
          >
            <div className="flex items-center gap-3">
              <LeagueTierCrest3D tier={resultTierAfter} size={44} />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  {completedMatchForResult.isFriendly?'Friendly match · rating unchanged':ui.updatedStanding}
                </p>
                <div className="flex items-center gap-2">
                  <span
                    className="text-lg font-black text-text-primary"
                    data-testid="knockout-result-rating-after"
                  >
                    {resultRatingAfter} Rating
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-black ${
                      ratingDelta >= 0
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    }`}
                    data-testid="knockout-result-rating-delta"
                  >
                    {ratingDelta >= 0 ? `+${ratingDelta}` : ratingDelta}
                  </span>
                  <Badge variant="primary" data-testid="knockout-result-tier-after">
                    {resultTierAfter}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={dismissMatchResult}
                disabled={isStartingMatchmaking}
                data-testid="knockout-dismiss-result-btn"
              >
                {ui.backToArena}
              </Button>
              <Button
                onClick={() => void playAgain()}
                disabled={isStartingMatchmaking}
                className="gap-2 font-bold"
                data-testid="knockout-play-again-btn"
              >
                {isStartingMatchmaking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Swords className="h-4 w-4" />
                )}
                {isStartingMatchmaking ? ui.starting : ui.playAgain}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // 2A. PRE-MATCH COUNTDOWN SCREEN (Questions are strictly NOT rendered yet!)
  if (
    activeMatch &&
    activeMatch.status === 'in_progress' &&
    phaseInfo &&
    phaseInfo.phase === 'countdown'
  ) {
    const countdownSec = Math.max(
      1,
      Math.ceil(phaseInfo.countdownRemainingMs / 1000),
    );
    return (
      <Card
        className="overflow-hidden border-2 border-indigo-500/40 bg-surface p-6 sm:p-10 text-center shadow-2xl"
        data-testid="knockout-countdown-screen"
      >
        <div className="mx-auto max-w-2xl space-y-6">
          <Badge variant="primary" className="uppercase tracking-widest">
            {ui.opponentFound}
          </Badge>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-center">
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div className="mx-auto flex justify-center">
                <LeagueTierCrest3D tier={activeMatch.participantOneTier} size={44} />
              </div>
              <p className="mt-2 font-mono text-sm font-black text-text-primary">
                {activeMatch.participantOneStudentId}
              </p>
              <p className="text-xs text-text-secondary">
                {activeMatch.participantOneTier} • {activeMatch.participantOneRating}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center py-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                {ui.matchStartsIn}
              </span>
              <div
                className="mt-2 flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary bg-primary/10 font-mono text-4xl font-black text-primary"
                data-testid="knockout-countdown-number"
              >
                {countdownSec}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
              <div className="mx-auto flex justify-center">
                <LeagueTierCrest3D tier={activeMatch.participantTwoTier} size={44} />
              </div>
              <p className="mt-2 font-mono text-sm font-black text-text-primary">
                {activeMatch.participantTwoStudentId}
              </p>
              <p className="text-xs text-text-secondary">
                {activeMatch.participantTwoTier} • {activeMatch.participantTwoRating}
              </p>
            </div>
          </div>

          <p className="text-xs font-medium text-text-secondary">
            {ui.questionsRevealedSoon}
          </p>
        </div>
      </Card>
    );
  }

  // Server matchmaking may resolve before question details are hydrated.
  // Missing questions must never render as a completed quiz.
  if (
    activeMatch &&
    activeMatch.status === 'in_progress' &&
    phaseInfo?.phase === 'active_match' &&
    (activeMatch.questionSnapshots.length !== 15 ||
      activeMatch.questionSnapshots.some((q) => q.options.length !== 4))
  ) {
    return (
      <Card className="border-2 border-indigo-500/40 bg-surface p-8 text-center shadow-xl" data-testid="knockout-questions-loading">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-500" />
        <h2 className="mt-4 text-lg font-bold text-text-primary">Loading verified match questions…</h2>
        <p className="mt-2 text-sm text-text-secondary">
          Waiting for the server's exact 15-question set. Questions are not completed.
        </p>
        {matchSyncError && (
          <p role="alert" className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400">
            {matchSyncError}
          </p>
        )}
      </Card>
    );
  }

  // 2B. LIVE 1V1 MATCH SCREEN (Questions revealed only when active_match)
  if (activeMatch && activeMatch.status === 'in_progress' && liveMatchState) {
    const totalQuestions = liveMatchState.totalQuestions;
    const currentQuestion = activeMatch.questionSnapshots[currentQuestionIndex];
    const questionElapsedSec = Math.max(
      0,
      (nowMs - questionDisplayedAtRef.current) / 1000,
    );
    const activeBonusLabel =
      questionElapsedSec <= 3
        ? '+15 Very Fast Bonus (<=3s)'
        : questionElapsedSec <= 6
          ? '+10 Fast Bonus (<=6s)'
          : 'Standard Speed (+100 Correct)';

    return (
      <Card
        className="overflow-hidden border-2 border-indigo-500/40 bg-surface shadow-2xl"
        data-testid="knockout-live-match-screen"
      >
        {antiCheatNotice && (
          <div role="alert" className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            {antiCheatNotice}
          </div>
        )}
        {/* Top Live Scoreboard */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-4 py-4 sm:px-6 text-white">
          <div className="grid grid-cols-3 items-center gap-2 sm:gap-4">
            {/* Player 1 */}
            <div className="flex items-center gap-2.5">
              <LeagueTierCrest3D
                tier={activeMatch.participantOneTier}
                size={38}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                    YOU
                  </span>
                  <span className="hidden sm:inline-block rounded bg-sky-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-sky-300">
                    {activeMatch.participantOneTier}
                  </span>
                </div>
                <p
                  className="truncate font-mono text-xs sm:text-sm font-bold text-white"
                  data-testid="knockout-live-player1-id"
                >
                  {activeMatch.participantOneStudentId}
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span
                    className="text-xl sm:text-2xl font-black text-sky-300"
                    data-testid="knockout-live-player1-score"
                  >
                    {liveMatchState.playerOne.score}
                  </span>
                  <span className="text-[11px] text-slate-300">
                    ({liveMatchState.playerOne.answeredCount}/{totalQuestions})
                  </span>
                </div>
              </div>
            </div>

            {/* Center Timer & Progress (calm steady typography, no animate-pulse stress) */}
            <div className="flex flex-col items-center justify-center text-center">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 font-mono text-base sm:text-lg font-black ${
                  liveMatchState.remainingTimeMs <= 20_000
                    ? 'border-rose-400/70 bg-rose-950/90 text-rose-200'
                    : 'border-indigo-400/40 bg-indigo-950/80 text-indigo-200'
                }`}
                data-testid="knockout-match-timer"
              >
                <Clock className="h-4 w-4" />
                {formatCountdown(liveMatchState.remainingTimeMs)}
              </div>
              <span className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Question {Math.min(currentQuestionIndex + 1, totalQuestions)} of{' '}
                {totalQuestions}
              </span>
            </div>

            {/* Opponent */}
            <div className="flex items-center justify-end gap-2.5 text-right">
              <div className="min-w-0">
                <div className="flex items-center justify-end gap-1.5">
                  {activeMatch.isVirtualOpponent && (
                    <span
                      className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200"
                      data-testid="knockout-practice-opponent-label"
                    >
                      Practice Opponent
                    </span>
                  )}
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    RIVAL
                  </span>
                </div>
                <p
                  className="truncate font-mono text-xs sm:text-sm font-bold text-white"
                  data-testid="knockout-live-opponent-id"
                >
                  {activeMatch.participantTwoStudentId}
                </p>
                <div className="mt-0.5 flex items-baseline justify-end gap-2">
                  <span className="text-[11px] text-slate-300">
                    ({liveMatchState.playerTwo.answeredCount}/{totalQuestions})
                  </span>
                  <span
                    className="text-xl sm:text-2xl font-black text-amber-300"
                    data-testid="knockout-live-opponent-score"
                  >
                    {liveMatchState.playerTwo.score}
                  </span>
                </div>
              </div>
              <LeagueTierCrest3D
                tier={activeMatch.participantTwoTier}
                size={38}
              />
            </div>
          </div>
        </div>

        {matchSyncError && (
          <div role="alert" className="mx-4 mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400">
            Unable to save answer: {matchSyncError}
          </div>
        )}

        {/* Question Area (One question at a time) */}
        {currentQuestion ? (
          <div className="p-5 sm:p-7 space-y-6">
            {/* Speed Bonus Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/40 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-400">
                <Zap className="h-4 w-4" />
                <span data-testid="knockout-speed-bonus-indicator">
                  {activeBonusLabel}
                </span>
              </div>
              <div className="flex items-center gap-3 text-text-muted font-medium">
                <span>Correct: +100</span>
                <span>•</span>
                <span>Wrong: -25</span>
                <span>•</span>
                <span>Skip: 0</span>
              </div>
            </div>

            {/* Question Stem */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="default" className="text-[11px] uppercase">
                  {currentQuestion.topicName.startsWith('QA ·') ? (isHindiContent ? 'गणित' : 'Quantitative Aptitude') : currentQuestion.topicName.startsWith('VR ·') ? (isHindiContent ? 'तर्कशक्ति' : 'Reasoning') : (isHindiContent ? 'स्पीड मैथ्स' : 'Speed Maths')} • {currentQuestion.difficulty}
                </Badge>
              </div>
              <h3
                className="text-lg sm:text-xl font-bold leading-relaxed text-text-primary"
                data-testid="knockout-question-stem"
              >
                {isHindiContent && currentQuestion.statementHi
                  ? currentQuestion.statementHi
                  : currentQuestion.statement}
              </h3>
            </div>

            {/* 4 Options */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((opt, oIdx) => {
                const label = String.fromCharCode(65 + oIdx);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isSubmittingAnswer}
                    onClick={() =>
                      void submitKnockoutAnswer({
                        questionIndex: currentQuestionIndex,
                        selectedOptionId: opt.id,
                        responseTimeMs: Math.max(
                          250,
                          Date.now() - questionDisplayedAtRef.current,
                        ),
                      })
                    }
                    className="group flex items-center gap-3.5 rounded-xl border-2 border-border bg-surface p-4 text-left transition-all hover:border-primary hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                    data-testid={`knockout-option-${label}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted font-mono text-sm font-black text-text-primary group-hover:border-primary group-hover:bg-primary group-hover:text-white">
                      {label}
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-text-primary">
                      {isHindiContent && opt.textHi ? opt.textHi : opt.text}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                variant="ghost"
                size="sm"
                disabled={isSubmittingAnswer}
                onClick={() => void forfeitActiveMatch()}
                className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                data-testid="knockout-forfeit-btn"
              >
                {ui.leaveMatch}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmittingAnswer}
                onClick={() =>
                  void submitKnockoutAnswer({
                    questionIndex: currentQuestionIndex,
                    selectedOptionId: null,
                    responseTimeMs: Math.max(
                      250,
                      Date.now() - questionDisplayedAtRef.current,
                    ),
                  })
                }
                className="gap-1.5"
                data-testid="knockout-skip-question-btn"
              >
                <SkipForward className="h-4 w-4" />
                {ui.skipQuestion}
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="text-lg font-bold text-text-primary">
              All 15 Questions Completed!
            </h3>
            <p className="text-sm text-text-secondary">
              Waiting for opponent or timer completion...
            </p>
          </div>
        )}
      </Card>
    );
  }

  // 3. MATCHMAKING QUEUE SCREEN
  if (activeQueueEntry && activeQueueEntry.status === 'searching') {
    const elapsedSec = Math.max(
      0,
      Math.floor(
        (nowMs - new Date(activeQueueEntry.createdAt).getTime()) / 1000,
      ),
    );

    return (
      <Card
        className="overflow-hidden border-2 border-indigo-500/40 bg-surface p-6 sm:p-10 text-center shadow-xl"
        data-testid="knockout-matchmaking-screen"
      >
        <div className="mx-auto max-w-lg space-y-6">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-indigo-500/10 border-2 border-indigo-500/30">
            <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
            <Swords className="absolute h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          </div>

          <div className="space-y-2">
            <Badge variant="primary" className="uppercase tracking-widest">
              {elapsedSec < 15
                ? `${ui.searching} • Real Students First`
                : 'Expanding Matchmaking Pool'}
            </Badge>
            <h2 className="text-2xl font-black text-text-primary">
              {elapsedSec < 15
                ? `Searching for a Live ${profile.tier} Student...`
                : `Finalizing ${profile.tier} Opponent...`}
            </h2>
            <p className="text-sm text-text-secondary">
              {elapsedSec < 15 ? (
                <>
                  Searching real available students within{' '}
                  <strong>±150</strong> of rating <strong>{profile.rating}</strong>{' '}
                  before fallback ({Math.max(0, 15 - elapsedSec)}s remaining in live window).
                </>
              ) : (
                <>
                  Continuing to check live players and preparing a calibrated{' '}
                  <strong>{profile.tier}</strong> opponent so your match starts right away.
                </>
              )}
            </p>
          </div>

          <div className="flex items-center justify-center gap-6 rounded-2xl border border-border bg-surface-muted/50 p-4 text-left">
            <div className="flex items-center gap-3">
              <LeagueTierCrest3D tier={profile.tier} size={42} />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Your Challenger ID
                </p>
                <p className="font-mono text-sm font-black text-text-primary">
                  {profile.studentId}
                </p>
                <p className="text-xs text-text-secondary">
                  {profile.tier} • {profile.rating} Rating
                </p>
              </div>
            </div>
            <div className="border-l border-border pl-6 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Search Time
              </p>
              <p
                className="font-mono text-xl font-black text-indigo-600 dark:text-indigo-400"
                data-testid="knockout-matchmaking-elapsed"
              >
                0:{String(elapsedSec).padStart(2, '0')}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => void cancelMatchmaking()}
            className="gap-2"
            data-testid="knockout-cancel-matchmaking-btn"
          >
            <XCircle className="h-4 w-4" />
            {ui.cancelSearch}
          </Button>
        </div>
      </Card>
    );
  }

  // 4. DEFAULT 1V1 KNOCKOUT ARENA LANDING SCREEN
  return (
    <Card
      className="overflow-hidden border border-border bg-surface shadow-lg"
      data-testid="knockout-arena-landing"
    >
      <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
        {/* Left: 3D-inspired Versus Illustration */}
        <div className="lg:col-span-5">
          <KnockoutVersusArtwork3D />
        </div>

        {/* Right: Arena Heading, Student Standing & CTA */}
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="primary"
                className="gap-1.5 font-bold uppercase tracking-wider"
              >
                <Swords className="h-3.5 w-3.5" />
                Live Competitive Arena
              </Badge>
              <button
                type="button"
                onClick={() => setShowTierScale((prev) => !prev)}
                className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                data-testid="knockout-toggle-tier-scale-btn"
              >
                {showTierScale
                  ? 'Hide Tier Scale'
                  : 'View All 10 League Tiers'}
              </button>
            </div>

            <h1
              className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary"
              data-testid="knockout-heading"
            >
              {ui.heading}
            </h1>
            <p
              className="text-sm sm:text-base text-text-secondary"
              data-testid="knockout-subtitle"
            >
              {ui.subtitle}
            </p>
          </div>

          {/* Student ID, Rating & Tier Progress Card */}
          <div className="rounded-2xl border border-border bg-surface-muted/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <LeagueTierCrest3D tier={profile.tier} size={46} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      Student ID:
                    </span>
                    <span
                      className="font-mono text-sm font-black text-text-primary"
                      data-testid="knockout-student-id"
                    >
                      {profile.studentId}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span
                      className="text-lg font-black text-primary"
                      data-testid="knockout-league-rating"
                    >
                      {profile.rating}
                    </span>
                    <span className="text-xs font-semibold text-text-secondary">
                      Rating
                    </span>
                    <span className="text-text-muted">•</span>
                    <Badge
                      variant="primary"
                      className="font-bold"
                      data-testid="knockout-league-tier"
                    >
                      {profile.tier}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="text-right text-xs text-text-secondary">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {profile.wins}W
                </span>{' '}
                /{' '}
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  {profile.losses}L
                </span>{' '}
                /{' '}
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {profile.draws}D
                </span>
              </div>
            </div>

            {/* Compact Progress Bar to Next Tier */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-text-secondary">
                <span>Tier Progress ({tierProgress.currentTier.tier})</span>
                <span>
                  {tierProgress.nextTier
                    ? `${tierProgress.pointsNeededForNextTier} pts to ${tierProgress.nextTier.tier} (${tierProgress.nextTier.minRating})`
                    : 'Max Tier Reached (Elite 2,100+)'}
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-border/60"
                data-testid="knockout-tier-progress-bar"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-amber-500 transition-all duration-500"
                  style={{ width: `${tierProgress.progressPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Optional Collapsible 10-Tier Reference */}
          {showTierScale && (
            <div
              className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface-muted/30 p-3 sm:grid-cols-5 text-xs"
              data-testid="knockout-tier-scale-grid"
            >
              {LEAGUE_TIER_DEFINITIONS.map((t) => {
                const isCurrent = t.tier === profile.tier;
                return (
                  <div
                    key={t.tier}
                    className={`rounded-lg border p-2 ${
                      isCurrent
                        ? 'border-primary bg-primary/10 font-bold text-primary'
                        : 'border-border/60 bg-surface text-text-secondary'
                    }`}
                  >
                    <p className="truncate font-bold">{t.tier}</p>
                    <p className="font-mono text-[10px] text-text-muted">
                      {t.maxRating
                        ? `${t.minRating}–${t.maxRating}`
                        : `${t.minRating}+`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Compact Match Info + Primary CTA */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="flex flex-wrap items-center gap-2 text-xs font-semibold text-text-secondary"
              data-testid="knockout-match-info-pills"
            >
              <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-500" />2 minutes
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Maximum 15 questions
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1.5">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                {isHindiContent ? 'प्रतियोगी अभिक्षमता' : 'Competitive Aptitude'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-500" />
                One opponent
              </span>
            </div>

            <Button
              size="lg"
              disabled={isStartingMatchmaking||friendWaiting}
              onClick={() => void startMatchmaking()}
              className="gap-2.5 px-7 font-black tracking-wide shadow-lg"
              data-testid="knockout-find-opponent-btn"
            >
              {isStartingMatchmaking ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Swords className="h-5 w-5" />
              )}
              {isStartingMatchmaking ? ui.starting : ui.findOpponent}
            </Button>
          </div>
          <FriendKnockoutInvite disabled={isStartingMatchmaking} onWaitingChange={setFriendWaiting}/>
        </div>
      </div>
    </Card>
  );
}
