import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  SkipForward,
  Swords,
  Trophy,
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
import { KnockoutLobbyArtwork } from './KnockoutLobbyArtwork';
import './knockoutLobby.css';
import { useLeagueStore } from '@/store/useLeagueStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { DynamicKnockoutReview } from './DynamicKnockoutReview';
import { LeagueTierCrest3D } from './LeagueArtwork3D';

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

    const resultCopy = interfaceLanguage==='hi' ? {
      win:'शानदार जीत!',draw:'बराबरी का मुकाबला!',loss:'अगली बार फिर जीत की कोशिश करें!',done:'1v1 मुकाबला पूरा हुआ।',early:'अजेय बढ़त · समय से पहले जीत',earlyDesc:'बाकी प्रश्नों से स्कोर का अंतर पूरा नहीं हो सकता था।',you:'आप',opponent:'प्रतिद्वंद्वी',practice:'अभ्यास प्रतिद्वंद्वी',score:'अंतिम स्कोर',correct:'सही',incorrect:'गलत',bonus:'स्पीड बोनस',time:'समय',tier:'लीग स्तर',friendly:'मैत्री मैच · रेटिंग अपरिवर्तित',rating:'रेटिंग'
    } : interfaceLanguage==='hinglish' ? {
      win:'Jeet unlocked!',draw:'Barabari ka battle!',loss:'Comeback ke liye ready?',done:'1v1 battle complete.',early:'Unbeatable lead · early knockout',earlyDesc:'Bache hue questions se score gap cover nahi ho sakta tha.',you:'YOU',opponent:'OPPONENT',practice:'Practice opponent',score:'Final score',correct:'Sahi',incorrect:'Galat',bonus:'Speed bonus',time:'Time taken',tier:'Tier',friendly:'Friendly match · rating same hai',rating:'Rating'
    } : {
      win:'Victory unlocked!',draw:'Battle ends in a draw!',loss:'Rise again. Strike back!',done:'1v1 aptitude battle completed.',early:'Unbeatable lead · early knockout',earlyDesc:'The score gap exceeded the maximum possible remaining points.',you:'YOU',opponent:'OPPONENT',practice:'Practice opponent',score:'Final score',correct:'Correct',incorrect:'Incorrect',bonus:'Speed bonus',time:'Time taken',tier:'Tier',friendly:'Friendly match · rating unchanged',rating:'Rating'
    };
    const outcome = isWin?'win':isDraw?'draw':'loss';
    const early = completedMatchForResult.endedReason==='early_knockout';
    const resultPlayers = [
      {key:'player1',label:resultCopy.you,id:completedMatchForResult.participantOneStudentId,tier:resultTierAfter,summary:p1Summary,winner:isWin,own:true},
      {key:'opponent',label:resultCopy.opponent,id:completedMatchForResult.participantTwoStudentId,tier:completedMatchForResult.participantTwoTier,summary:p2Summary,winner:!isWin&&!isDraw,own:false}
    ];
    return (
      <Card className="ko-lobby ko-result-compact overflow-hidden border border-border bg-surface p-2.5 shadow-lg sm:p-3" data-testid="knockout-match-results">
        <div className="mx-auto max-w-6xl space-y-2.5">
          <section className="ko-result-hero ko-stage rounded-2xl border border-white/10 px-3 py-3 sm:px-5" data-outcome={outcome}>
            <div className="ko-result-orbits" aria-hidden="true"/>
            <div className="relative z-10 flex items-center gap-3 sm:gap-4">
              <div className="ko-result-medallion shrink-0" aria-hidden="true">{isWin?<Trophy className="size-7"/>:isDraw?<Swords className="size-7"/>:<Zap className="size-7"/>}</div>
              <div className="min-w-0 flex-1">
                <h2 className="ko-result-title text-3xl font-black uppercase leading-tight tracking-tight sm:text-4xl" data-testid="knockout-result-outcome-badge">{isWin?ui.victory:isDraw?ui.draw:ui.defeat}</h2>
                {early&&<span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200" data-testid="knockout-early-victory-badge"><Zap className="size-3"/>{resultCopy.early}</span>}
              </div>
            </div>
          </section>
          <div className="relative grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4">
            {resultPlayers.map(player=><section key={player.key} className={`ko-result-player min-w-0 rounded-2xl border p-3 ${player.own?'border-primary/30 bg-primary/5':'border-border bg-surface-elevated'} ${player.winner?'ko-result-winner':''}`} data-testid={`knockout-result-${player.key}-card`}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0"><p className="text-[11px] font-black uppercase tracking-widest text-text-secondary">{player.label}</p><p className="break-all font-mono text-sm font-bold text-text-primary" data-testid={`knockout-result-${player.key}-id`}>{player.id}</p>{!player.own&&completedMatchForResult.isVirtualOpponent&&<p className="text-[10px] text-text-secondary">{resultCopy.practice}</p>}</div>
                <span className="ko-tier-medal !size-10 !rounded-xl"><LeagueTierCrest3D tier={player.tier} size={32}/></span>
              </div>
              <div className="my-2 flex items-baseline justify-between gap-2 border-y border-border/70 py-2"><span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{resultCopy.score}</span><span className={`text-3xl font-black leading-none tabular-nums tracking-tight ${player.own?'text-primary':'text-text-primary'}`} data-testid={`knockout-result-${player.key}-score`}>{player.summary.score}</span></div>
              <div className="grid grid-cols-2 gap-1.5 md:grid-cols-4">
                {[
                  {label:resultCopy.correct,value:player.summary.correctCount,color:'text-emerald-600 dark:text-emerald-400',bg:'bg-emerald-500/5 border-emerald-500/15'},
                  {label:resultCopy.incorrect,value:player.summary.incorrectCount,color:'text-rose-600 dark:text-rose-400',bg:'bg-rose-500/5 border-rose-500/15'},
                  {label:resultCopy.bonus,value:'+'+player.summary.speedBonusTotal,color:'text-amber-600 dark:text-amber-400',bg:'bg-amber-500/5 border-amber-500/15'},
                  {label:player.own?resultCopy.time:resultCopy.tier,value:player.own?Math.round(player.summary.totalTimeTakenMs/1000)+'s':player.tier,color:'text-text-primary',bg:'bg-background border-border'}
                ].map(stat=><div key={stat.label} className={`min-w-0 rounded-lg border px-2 py-1.5 ${stat.bg}`}><p className="text-[11px] font-medium text-text-secondary">{stat.label}</p><p className={`break-words text-sm font-black tabular-nums ${stat.color}`}>{stat.value}</p></div>)}
              </div>
            </section>)}
            <span aria-hidden="true" className="ko-result-vs absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 sm:grid">VS</span>
          </div>
          <section className="flex flex-col gap-2.5 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-surface-elevated p-3 sm:flex-row sm:items-center sm:justify-between" data-testid="knockout-result-rating-summary">
            <div className="flex min-w-0 items-center gap-3">
              <span className="ko-tier-medal !size-14 !rounded-2xl"><LeagueTierCrest3D tier={resultTierAfter} size={32}/></span>
              <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wide text-text-secondary">{completedMatchForResult.isFriendly?resultCopy.friendly:ui.updatedStanding}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2"><span className="text-xl font-black tabular-nums text-text-primary" data-testid="knockout-result-rating-after">{resultRatingAfter} {resultCopy.rating}</span><span className={`rounded-lg px-2 py-1 text-xs font-black ${ratingDelta===0?'bg-surface-muted text-text-secondary':ratingDelta>0?'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400':'bg-rose-500/15 text-rose-600 dark:text-rose-400'}`} data-testid="knockout-result-rating-delta">{ratingDelta>=0?'+':''}{ratingDelta}</span><Badge variant="primary" data-testid="knockout-result-tier-after">{resultTierAfter}</Badge></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <Button variant="outline" className="min-h-10 rounded-xl font-bold" onClick={dismissMatchResult} disabled={isStartingMatchmaking} data-testid="knockout-dismiss-result-btn">{ui.backToArena}</Button>
              <Button className="ko-primary min-h-10 gap-2 rounded-xl border-0 font-black" onClick={()=>void playAgain()} disabled={isStartingMatchmaking} data-testid="knockout-play-again-btn">{isStartingMatchmaking?<Loader2 className="size-4 animate-spin"/>:<Swords className="size-4"/>}{isStartingMatchmaking?ui.starting:ui.playAgain}</Button>
            </div>
          </section>
          {completedMatchForResult.questionIds.some(id=>id.startsWith('kv2_'))&&<DynamicKnockoutReview match={completedMatchForResult} hindi={isHindiContent}/>}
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

    const liveWindow=elapsedSec<15;
    const copy=interfaceLanguage==='hi'?{
      title:'प्रतिद्वंद्वी खोज रहे हैं…',expand:'मुकाबला तैयार हो रहा है…',live:'पहले वास्तविक छात्र',more:'खोज का दायरा बढ़ रहा है',desc:'आपकी रेटिंग के आसपास के छात्रों को खोज रहे हैं।',later:'छात्रों की खोज जारी है। अभ्यास प्रतिद्वंद्वी भी तैयार हो रहा है।',id:'आपकी छात्र ID',time:'खोज का समय',rating:'रेटिंग',remaining:'सेकंड शेष'
    }:interfaceLanguage==='hinglish'?{
      title:'Opponent dhoond rahe hain…',expand:'Match ready ho raha hai…',live:'Real students first',more:'Search range badh rahi hai',desc:'Aapki rating ke aas-paas students dhoond rahe hain.',later:'Students ki search jaari hai. Practice opponent bhi ready ho raha hai.',id:'Your student ID',time:'Search time',rating:'Rating',remaining:'sec baaki'
    }:{
      title:'Finding your opponent…',expand:'Preparing your battle…',live:'Real students first',more:'Expanding search',desc:'Looking for available students near your rating.',later:'Still checking live players while preparing a practice opponent.',id:'Your student ID',time:'Search time',rating:'Rating',remaining:'sec remaining'
    };
    return (
      <Card className="ko-lobby overflow-hidden border border-border bg-surface p-3 shadow-lg sm:p-4" data-testid="knockout-matchmaking-screen">
        <section className="ko-stage ko-search-stage grid items-center gap-4 rounded-[24px] border border-indigo-400/20 p-4 sm:grid-cols-[.85fr_1.15fr] sm:p-6">
          <div className="ko-search-art relative grid min-h-[220px] place-items-center sm:min-h-[280px]" aria-hidden="true">
            <div className="ko-search-radar">
              <div className="ko-search-grid"/>
              <div className="ko-search-sweep"/>
              <div className="ko-search-ring"/>
              <div className="ko-search-ring ko-search-ring-inner"/>
              <div className="ko-search-blip ko-search-blip-one"/><div className="ko-search-blip ko-search-blip-two"/>
              <div className="ko-search-core"><Swords className="size-10"/></div>
            </div>
          </div>
          <div className="relative z-10 min-w-0 space-y-4 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-indigo-100"><span className="size-2 rounded-full bg-emerald-400"/>{liveWindow?copy.live:copy.more}</div>
            <div><h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{liveWindow?copy.title:copy.expand}</h2><p className="mt-2 text-sm leading-relaxed text-indigo-100/85">{liveWindow?copy.desc:copy.later}</p></div>
            <div className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 text-left">
              <div className="flex min-w-0 items-center gap-2"><LeagueTierCrest3D tier={profile.tier} size={42}/><div className="min-w-0"><p className="text-[10px] font-semibold text-indigo-200">{copy.id}</p><p className="break-all font-mono text-xs font-bold text-white">{profile.studentId}</p><p className="text-xs text-indigo-200">{profile.tier} · {profile.rating} {copy.rating}</p></div></div>
              <div className="border-l border-white/15 pl-3 text-center"><p className="text-[10px] font-semibold text-indigo-200">{copy.time}</p><p className="font-mono text-2xl font-black tabular-nums text-white" data-testid="knockout-matchmaking-elapsed">{formatCountdown(elapsedSec*1000)}</p></div>
            </div>
            {liveWindow&&<div><div className="mb-1 flex justify-between text-[10px] font-semibold text-indigo-200"><span>±150</span><span>{Math.max(0,15-elapsedSec)} {copy.remaining}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all motion-reduce:transition-none" style={{width:Math.min(100,elapsedSec/15*100)+'%'}}/></div></div>}
            <Button variant="outline" onClick={()=>void cancelMatchmaking()} className="min-h-10 gap-2 rounded-xl border-white/25 bg-white/10 font-bold text-white hover:bg-white/20 hover:text-white" data-testid="knockout-cancel-matchmaking-btn"><XCircle className="size-4"/>{ui.cancelSearch}</Button>
          </div>
        </section>
      </Card>
    );
  }

  // 4. DEFAULT 1V1 KNOCKOUT ARENA LANDING SCREEN
  const lobbyCopy = interfaceLanguage === 'hi' ? {
    arena:'प्रतियोगिता एरीना',ranked:'रैंक मैच',student:'छात्र ID',rating:'रेटिंग',wins:'जीत',losses:'हार',draws:'ड्रॉ',progress:'अगली लीग',tiers:'सभी 10 लीग स्तर देखें',hide:'लीग स्तर छिपाएँ',max:'अधिकतम स्तर प्राप्त',points:'अंक बाकी'
  } : interfaceLanguage === 'hinglish' ? {
    arena:'Battle Arena',ranked:'Ranked match',student:'Student ID',rating:'Rating',wins:'Wins',losses:'Losses',draws:'Draws',progress:'Next tier',tiers:'Saare 10 League Tiers dekhein',hide:'Tier list band karein',max:'Max tier reached',points:'points baaki'
  } : {
    arena:'Battle Arena',ranked:'Ranked match',student:'Student ID',rating:'Rating',wins:'Wins',losses:'Losses',draws:'Draws',progress:'Next tier',tiers:'View All 10 League Tiers',hide:'Hide Tier Scale',max:'Max tier reached',points:'points to go'
  };
  return (
    <Card className="ko-lobby overflow-hidden border border-border bg-surface shadow-lg" data-testid="knockout-arena-landing">
      <div className="grid gap-5 p-3 sm:p-5 lg:grid-cols-12 lg:gap-6 lg:p-6">
        <section className="ko-stage flex min-w-0 flex-col justify-between rounded-[24px] border border-indigo-400/20 p-5 sm:p-6 lg:col-span-5">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-200"><span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_9px_#34d399]"/>{lobbyCopy.arena}</span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-white">{lobbyCopy.ranked}</span>
          </div>
          <div className="relative z-10 mt-5">
            <h1 className="text-3xl font-black leading-none tracking-tight text-white sm:text-4xl xl:text-5xl" data-testid="knockout-heading">{ui.heading}</h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-indigo-100/85" data-testid="knockout-subtitle">{ui.subtitle}</p>
          </div>
          <div className="my-2" data-testid="knockout-versus-artwork-3d"><KnockoutLobbyArtwork hindi={interfaceLanguage==='hi'}/></div>
          <div className="relative z-10 flex items-center justify-center" data-testid="knockout-match-info-pills">
            <span className="inline-flex items-center gap-2 rounded-xl border border-indigo-300/25 bg-white/10 px-5 py-2.5 text-base font-black tracking-wide text-white"><Zap className="size-4 fill-amber-300 text-amber-300"/>15mcq / 2min</span>
          </div>
        </section>
        <div className="flex min-w-0 flex-col justify-center gap-4 lg:col-span-7">
          <section className="rounded-[22px] border border-border bg-surface-elevated p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="ko-tier-medal"><LeagueTierCrest3D tier={profile.tier} size={58}/></span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">{lobbyCopy.student}</p>
                  <p className="break-all font-mono text-xs font-semibold text-text-primary" data-testid="knockout-student-id">{profile.studentId}</p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2"><span className="text-3xl font-black tabular-nums tracking-tight text-primary" data-testid="knockout-league-rating">{profile.rating}</span><span className="text-xs font-semibold text-text-secondary">{lobbyCopy.rating}</span><Badge variant="primary" className="font-bold" data-testid="knockout-league-tier">{profile.tier}</Badge></div>
                </div>
              </div>
              <button type="button" onClick={()=>setShowTierScale(prev=>!prev)} aria-expanded={showTierScale} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5" data-testid="knockout-toggle-tier-scale-btn">{showTierScale?lobbyCopy.hide:lobbyCopy.tiers}</button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {([{label:lobbyCopy.wins,value:profile.wins,style:'border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'},{label:lobbyCopy.losses,value:profile.losses,style:'border-rose-500/20 bg-rose-500/5 text-rose-600 dark:text-rose-400'},{label:lobbyCopy.draws,value:profile.draws,style:'border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400'}]).map(stat=><div key={stat.label} className={`rounded-xl border px-2 py-2 text-center ${stat.style}`}><p className="text-xl font-black tabular-nums">{stat.value}</p><p className="text-[11px] font-semibold text-text-secondary">{stat.label}</p></div>)}
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-text-secondary"><span>{lobbyCopy.progress}{tierProgress.nextTier?' · '+tierProgress.nextTier.tier:''}</span><span>{tierProgress.nextTier?`${tierProgress.pointsNeededForNextTier} ${lobbyCopy.points}`:lobbyCopy.max}</span></div>
              <div className="ko-progress h-3 overflow-hidden rounded-full bg-background" data-testid="knockout-tier-progress-bar"><div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 transition-all duration-500 motion-reduce:transition-none" style={{width:`${tierProgress.progressPercentage}%`}}/></div>
            </div>
            {showTierScale&&<div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5" data-testid="knockout-tier-scale-grid">{LEAGUE_TIER_DEFINITIONS.map(t=><div key={t.tier} className={`flex min-w-0 flex-col items-center rounded-xl border p-2 text-center ${t.tier===profile.tier?'border-primary bg-primary/10 text-primary':'border-border bg-background text-text-secondary'}`}><LeagueTierCrest3D tier={t.tier} size={30}/><p className="break-words text-[10px] font-bold">{t.tier}</p><p className="font-mono text-[9px]">{t.maxRating?`${t.minRating}–${t.maxRating}`:`${t.minRating}+`}</p></div>)}</div>}
          </section>
          <Button size="lg" disabled={isStartingMatchmaking||friendWaiting} onClick={()=>void startMatchmaking()} className="ko-primary min-h-14 w-full gap-3 rounded-2xl border-0 px-5 py-4 text-base font-black tracking-wide sm:text-lg" data-testid="knockout-find-opponent-btn">
            {isStartingMatchmaking?<Loader2 className="size-6 animate-spin"/>:<Swords className="size-6"/>}{isStartingMatchmaking?ui.starting:ui.findOpponent}
          </Button>
          <FriendKnockoutInvite disabled={isStartingMatchmaking} onWaitingChange={setFriendWaiting}/>
        </div>
      </div>
    </Card>
  );
}
