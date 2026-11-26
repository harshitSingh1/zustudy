import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { resolveEducationalContentLanguage } from '@/services/questionBank/approvedCurriculum';
import { useLeagueStore } from '@/store/useLeagueStore';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { buildLeaguePracticeCompetitors } from '@/services/league/leaguePracticeCompetitors';
import { fetchLeagueExamStates, fetchLeagueDisplayNames, type LeagueExamState, isSecureLeagueAvailable } from '@/services/league/leagueExamSecurity';
import { LeagueExamGuard } from './LeagueExamGuard';
import { leagueExamCopy } from './leagueExamCopy';
import './leagueExamPremium.css';
import type { ZustudyLeagueSeasonRecord, ZustudyLeagueType } from '@/types/league';
import { LeagueChampionshipTrophy3D } from './LeagueArtwork3D';

function formatSeasonDateRange(startsAt: string, endsAt: string): string {
  const s = new Date(startsAt);
  const e = new Date(endsAt);
  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  };
  return `${s.toLocaleDateString('en-US', opts)} – ${e.toLocaleDateString('en-US', opts)}`;
}

function formatSeasonCountdown(endAt: string, nowMs: number): string {
  const remainingMs = Math.max(0, new Date(endAt).getTime() - nowMs);
  if (remainingMs <= 0) return 'Season Ended';
  const totalMinutes = Math.floor(remainingMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  return `${hours}h ${minutes}m`;
}

function getLeagueStrings(lang: 'en' | 'hi' | 'hinglish') {
  if (lang === 'hi') {
    return {
      weeklyTitle: 'साप्ताहिक लीग',
      biweeklyTitle: 'पाक्षिक लीग',
      unavailableTitle: 'अगला सीज़न जल्द आ रहा है',
      unavailableDesc:
        'इस चक्र के लिए नया 40-प्रश्न सेट अभी तक निर्धारित नहीं किया गया है। पुराने प्रश्न दोबारा नहीं चलाए जाते।',
      liveLeaderboard: 'लाइव सीज़न लीडरबोर्ड',
      rankDesc:
        'उच्चतम स्कोर के आधार पर रैंक, बराबरी होने पर पहले सबमिट समय को प्राथमिकता।',
    };
  }
  if (lang === 'hinglish') {
    return {
      weeklyTitle: 'WEEKLY LEAGUE',
      biweeklyTitle: 'BIWEEKLY LEAGUE',
      unavailableTitle: 'Season Currently Unavailable',
      unavailableDesc:
        'Is cycle ke liye naya 40-question set abhi schedule hona baaki hai. Purane questions reuse nahi kiye jaate.',
      liveLeaderboard: 'LIVE SEASON LEADERBOARD',
      rankDesc:
        'Highest score pehle, tie hone par earliest server submission time se rank तय hoti hai.',
    };
  }
  return {
    weeklyTitle: 'WEEKLY LEAGUE',
    biweeklyTitle: 'BIWEEKLY LEAGUE',
    unavailableTitle: 'Season Currently Unavailable',
    unavailableDesc:
      'A new 40-question competition batch has not been scheduled for this cycle yet. Expired questions are never silently reused.',
    liveLeaderboard: 'LIVE SEASON LEADERBOARD',
    rankDesc:
      'Ranked by highest score first, with ties broken by earliest server submission timestamp.',
  };
}

export function ZustudyLeagueView() {
  const interfaceLanguage = usePreferenceStore(
    (s) => s.preference.interfaceLanguage,
  );
  const contentLang = resolveEducationalContentLanguage(interfaceLanguage);
  const ui = getLeagueStrings(interfaceLanguage);
  const examCopy = leagueExamCopy[interfaceLanguage];

  const profile = useLeagueStore((s) => s.profile);
  const authenticatedUser = useAuthStore((s) => s.user);
  const seasons = useLeagueStore((s) => s.seasons);
  const seasonAvailability = useLeagueStore((s) => s.seasonAvailability);
  const participations = useLeagueStore((s) => s.participations);
  const isRefreshingLeaderboard = useLeagueStore(
    (s) => s.isRefreshingLeaderboard,
  );
  const syncError = useLeagueStore((s) => s.syncError);
  const activeLeagueParticipation = useLeagueStore(
    (s) => s.activeLeagueParticipation,
  );
  const activeLeagueSeason = useLeagueStore((s) => s.activeLeagueSeason);

  const startOrResumeSeasonAttempt = useLeagueStore(
    (s) => s.startOrResumeSeasonAttempt,
  );
  const saveSeasonQuestionResponse = useLeagueStore(
    (s) => s.saveSeasonQuestionResponse,
  );
  const navigateSeasonQuestion = useLeagueStore(
    (s) => s.navigateSeasonQuestion,
  );
  const submitSeasonAttempt = useLeagueStore((s) => s.submitSeasonAttempt);
  const closeActiveLeagueExam = useLeagueStore((s) => s.closeActiveLeagueExam);
  const getSeasonLeaderboard = useLeagueStore((s) => s.getSeasonLeaderboard);
  const refreshSharedLeaderboards = useLeagueStore(
    (s) => s.refreshSharedLeaderboards,
  );

  const [selectedLeaderboardTab, setSelectedLeaderboardTab] = useState<
    ZustudyLeagueType
  >('weekly');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [examError, setExamError] = useState('');
  const [isStartingExam, setIsStartingExam] = useState(false);
  const secureLeagueRequired = isSecureLeagueAvailable(authenticatedUser?.id ?? profile?.userId ?? '') && import.meta.env.MODE !== 'test';

  const [examStates, setExamStates] = useState<Record<string, LeagueExamState> | null>(null);
  const [displayNames, setDisplayNames] = useState<Record<string,string>>({});
  const [stateError, setStateError] = useState('');
  const [agreement, setAgreement] = useState<{seasonId:string; owner:string}|null>(null);
  const [agreed, setAgreed] = useState(false);
  const latestParticipationRef = useRef(participations);
  latestParticipationRef.current = participations;
  const lastRefreshRef = useRef('');
  const examOwner = authenticatedUser?.id ?? profile?.userId ?? '';
  const [verifiedOwner, setVerifiedOwner] = useState('');
  useEffect(() => {
    setExamStates(null); setDisplayNames({}); setStateError(''); setVerifiedOwner(''); lastRefreshRef.current='';
    if (!secureLeagueRequired) return;
    let alive = true;
    let inFlight = false;
    const refresh = async () => {
      if(inFlight) return;
      inFlight = true;
      try {
        const states = await fetchLeagueExamStates();
        if (!alive) return;
        setExamStates(old=>old && JSON.stringify(old)===JSON.stringify(states)?old:states);
        setVerifiedOwner(examOwner);setStateError('');
        const missing = Object.entries(states).filter(([id,state])=>state==='submitted'&&!latestParticipationRef.current.some(p=>p.seasonId===id&&p.userId===examOwner&&p.attemptStatus==='submitted')).map(([id])=>id).sort().join('|');
        if(missing && missing!==lastRefreshRef.current){lastRefreshRef.current=missing;void refreshSharedLeaderboards();}
        if(!missing)lastRefreshRef.current='';
      } catch {
        if(alive)setStateError('Unable to refresh entry status. Last verified status is retained; retrying.');
      } finally {inFlight=false;}
      void fetchLeagueDisplayNames().then(names=>{if(alive)setDisplayNames(names);}).catch(()=>undefined);
    };
    void refresh();
    const timer = window.setInterval(()=>void refresh(), 10000);
    return () => { alive=false; window.clearInterval(timer); };
  }, [secureLeagueRequired, examOwner, refreshSharedLeaderboards]);
  const submitSafely = async (seasonId: string) => {
    try { await submitSeasonAttempt(seasonId); if(document.fullscreenElement) await document.exitFullscreen().catch(()=>undefined); }
    catch (err) { setExamError(err instanceof Error ? err.message : 'Submission failed.'); throw err; }
  };
  const startRankedExam = async (seasonId: string) => {
    if (isStartingExam) return;
    setExamError('');
    setIsStartingExam(true);
    let enteredFullscreen = false;
    try {
      if (secureLeagueRequired) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(()=>undefined);
          enteredFullscreen = Boolean(document.fullscreenElement);
        }
      }
      await startOrResumeSeasonAttempt(seasonId);
    } catch (err) {
      setExamError(err instanceof Error ? err.message : 'Unable to start ranked exam');
      if (enteredFullscreen && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen().catch(() => undefined);
      }
      void refreshSharedLeaderboards();
    } finally {
      setIsStartingExam(false);
    }
  };
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    void refreshSharedLeaderboards();
  }, [refreshSharedLeaderboards]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10_000);
    return () => window.clearInterval(interval);
  }, []);

  const weeklySeason = useMemo(
    () =>
      seasons.find((s) => s.type === 'weekly' && s.status === 'active') ??
      seasons.find((s) => s.type === 'weekly' && s.status !== 'archived') ??
      null,
    [seasons],
  );

  const biweeklySeason = useMemo(
    () =>
      seasons.find((s) => s.type === 'biweekly' && s.status === 'active') ??
      seasons.find((s) => s.type === 'biweekly' && s.status !== 'archived') ??
      null,
    [seasons],
  );

  const weeklyParticipation = useMemo(() => {
    if (!weeklySeason || !profile) return null;
    return (
      participations.find(
        (p) => p.seasonId === weeklySeason.id && p.userId === profile.userId,
      ) ?? null
    );
  }, [participations, weeklySeason, profile]);

  const biweeklyParticipation = useMemo(() => {
    if (!biweeklySeason || !profile) return null;
    return (
      participations.find(
        (p) => p.seasonId === biweeklySeason.id && p.userId === profile.userId,
      ) ?? null
    );
  }, [participations, biweeklySeason, profile]);

  // If the student is actively taking a Weekly or Biweekly League 40-MCQ Quiz, render the Unstop-style 2-column Quiz Arena
  if (
    activeLeagueParticipation &&
    activeLeagueParticipation.attemptStatus === 'in_progress' &&
    activeLeagueSeason &&
    activeLeagueSeason.questionSnapshots.length > 0
  ) {
    const questions = activeLeagueSeason.questionSnapshots;
    const currentIndex = Math.max(
      0,
      Math.min(
        questions.length - 1,
        activeLeagueParticipation.currentQuestionIndex || 0,
      ),
    );
    const currentQ = questions[currentIndex] ?? questions[0]!;
    const currentResponse =
      activeLeagueParticipation.responses[currentQ.questionId];
    const answeredCount = Object.values(
      activeLeagueParticipation.responses,
    ).filter((r) => r.selectedOptionId !== null).length;
    const unansweredCount = questions.length - answeredCount;

    const handleRequestSubmit = () => {
      if (secureLeagueRequired && unansweredCount > 0) return;
      if (unansweredCount > 0) {
        setConfirmSubmitOpen(true);
      } else {
        setConfirmSubmitOpen(false);
        void submitSafely(activeLeagueSeason.id).catch(()=>undefined);
      }
    };

    const statementText =
      contentLang === 'hi' && currentQ.statementHi
        ? currentQ.statementHi
        : currentQ.statement;

    const quizContent = (
      <Card
        className="overflow-hidden border-2 border-primary/40 bg-surface shadow-2xl"
        data-testid="zustudy-league-active-quiz"
      >
        {/* Top Competition Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted/50 px-5 py-4">
          <div className="flex items-center gap-3">
            {(
              <Button
                variant="outline"
                size="sm"
                onClick={() => {closeActiveLeagueExam(); if(document.fullscreenElement) void document.exitFullscreen().catch(()=>undefined);}}
                className="gap-1.5"
                data-testid="league-quiz-save-exit-btn"
              >
                <ArrowLeft className="h-4 w-4" />
                Save & Exit
              </Button>
            )}
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="primary" className="uppercase">
                  {activeLeagueSeason.title}
                </Badge>
                <span className="font-mono text-xs font-semibold text-text-muted">
                  Season #{activeLeagueSeason.seasonNumber}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Progress saved automatically • {answeredCount} of{' '}
                {questions.length} answered
              </p>
            </div>
          </div>

          <Button
            disabled={secureLeagueRequired && unansweredCount > 0} onClick={handleRequestSubmit}
            className="gap-2 font-bold"
            data-testid="league-quiz-header-submit-btn"
          >
            <Send className="h-4 w-4" />
            {secureLeagueRequired && unansweredCount > 0 ? 'Answer all questions to submit' : 'Submit League Quiz'}
          </Button>
        </div>

        {/* Unstop-inspired Two-Column Layout */}
        <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12">
          {/* Left Column: Question Stem, 4 Options & Prev/Next */}
          <div className="space-y-6 lg:col-span-8">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-sm font-black uppercase tracking-wider text-primary">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <Badge variant="default" className="uppercase text-xs">
                {currentQ.difficulty} • +2.5 Correct / -0.5 Wrong
              </Badge>
            </div>

            <h3
              className="text-lg sm:text-xl font-bold leading-relaxed text-text-primary"
              data-testid="league-quiz-question-stem"
            >
              {statementText}
            </h3>

            <div className="space-y-3">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = currentResponse?.selectedOptionId === opt.id;
                const optionLabel = String.fromCharCode(65 + optIdx);
                const optText =
                  contentLang === 'hi' && opt.textHi ? opt.textHi : opt.text;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      void saveSeasonQuestionResponse({
                        questionId: currentQ.questionId,
                        selectedOptionId: isSelected ? null : opt.id,
                        elapsedDeltaMs: 1200,
                        currentQuestionIndex: currentIndex,
                      })
                    }
                    className={`flex w-full items-center gap-3.5 rounded-xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-sm'
                        : 'border-border bg-surface hover:border-primary/50 hover:bg-surface-muted/40'
                    }`}
                    data-testid={`league-quiz-option-${optionLabel}`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-black ${
                        isSelected
                          ? 'bg-primary text-white'
                          : 'border border-border bg-surface-muted text-text-primary'
                      }`}
                    >
                      {optionLabel}
                    </span>
                    <span className="text-sm sm:text-base font-medium text-text-primary">
                      {optText}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() =>
                  void navigateSeasonQuestion(Math.max(0, currentIndex - 1))
                }
                className="gap-1.5"
                data-testid="league-quiz-prev-btn"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </Button>

              {currentIndex < questions.length - 1 ? (
                <Button
                  onClick={() =>
                    void navigateSeasonQuestion(
                      Math.min(questions.length - 1, currentIndex + 1),
                    )
                  }
                  className="gap-1.5"
                  data-testid="league-quiz-next-btn"
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  disabled={secureLeagueRequired && unansweredCount > 0} onClick={handleRequestSubmit}
                  className="gap-2 font-bold"
                  data-testid="league-quiz-final-submit-btn"
                >
                  <Send className="h-4 w-4" />
                  {secureLeagueRequired && unansweredCount > 0 ? 'Answer all questions to submit' : 'Submit League Quiz'}
                </Button>
              )}
            </div>
          </div>

          {/* Right Column: Compact 40-Question Palette */}
          <div className="rounded-2xl border border-border bg-surface-muted/30 p-4 space-y-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-text-primary">
                Question Palette (1–{questions.length})
              </h4>
              <span className="text-xs font-semibold text-text-secondary">
                {answeredCount}/{questions.length} Answered
              </span>
            </div>

            <div
              className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-2"
              data-testid="league-quiz-question-palette"
            >
              {questions.map((q, idx) => {
                const resp = activeLeagueParticipation.responses[q.questionId];
                const isAnswered = Boolean(resp?.selectedOptionId);
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => void navigateSeasonQuestion(idx)}
                    className={`flex h-9 w-full items-center justify-center rounded-lg border font-mono text-xs font-bold transition-all ${
                      isCurrent
                        ? 'ring-2 ring-primary border-primary bg-primary text-white'
                        : isAnswered
                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-border bg-surface text-text-secondary hover:border-primary/40'
                    }`}
                    data-testid={`league-palette-btn-${idx + 1}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-border pt-4">
              <Button
                className="w-full gap-2 font-bold"
                disabled={secureLeagueRequired && unansweredCount > 0} onClick={handleRequestSubmit}
                data-testid="league-palette-submit-btn"
              >
                <Send className="h-4 w-4" />
                {secureLeagueRequired && unansweredCount > 0 ? 'Answer all questions to submit' : 'Submit League Quiz'}
              </Button>
            </div>
          </div>
        </div>

        {/* Unanswered Questions Confirmation Modal */}
        {confirmSubmitOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
            data-testid="league-submit-confirm-dialog"
          >
            <Card className="w-full max-w-md border border-border bg-surface p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-6 w-6 shrink-0" />
                <h3 className="text-lg font-bold text-text-primary">
                  Confirm League Submission
                </h3>
              </div>
              <p className="text-sm text-text-secondary">
                You still have <strong>{unansweredCount}</strong> unanswered{' '}
                {unansweredCount === 1 ? 'question' : 'questions'} out of{' '}
                {questions.length}. Only one submission is allowed per League
                season.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setConfirmSubmitOpen(false)}
                  data-testid="league-submit-cancel-btn"
                >
                  Continue Answering
                </Button>
                <Button
                  onClick={() => {
                    setConfirmSubmitOpen(false);
                    void submitSafely(activeLeagueSeason.id).catch(()=>undefined);
                  }}
                  data-testid="league-submit-confirm-btn"
                >
                  Submit Final Entry
                </Button>
              </div>
            </Card>
          </div>
        )}
      </Card>
    );
    if (!secureLeagueRequired) return quizContent;
    const deadlineAt = new Date(Math.min(
      Date.parse(activeLeagueParticipation.startedAt) + 30 * 60_000,
      Date.parse(activeLeagueSeason.endAt),
    )).toISOString();
    return (
      <LeagueExamGuard
        language={interfaceLanguage}
        seasonId={activeLeagueSeason.id}
        deadlineAt={deadlineAt}
        onExit={() => {closeActiveLeagueExam(); if(document.fullscreenElement) void document.exitFullscreen().catch(()=>undefined); void refreshSharedLeaderboards();}}
        onForfeit={() => {
          closeActiveLeagueExam();
          void refreshSharedLeaderboards();
          setExamError('Attempt ended or was reset. Refresh standings for the latest result.');
        }}
        onDeadline={() => submitSafely(activeLeagueSeason.id)}
      >
        {examError && <p role="alert" className="rounded-lg border border-danger p-3 text-sm text-danger">{examError}</p>}
        {quizContent}
      </LeagueExamGuard>
    );
  }

  const renderCompetitionCard = (
    season: ZustudyLeagueSeasonRecord | null,
    type: ZustudyLeagueType,
    participation: typeof weeklyParticipation,
  ) => {
    const isWeekly = type === 'weekly';
    const isTypeAvailable = isWeekly
      ? seasonAvailability.weeklyAvailable
      : seasonAvailability.biweeklyAvailable;
    const unavailableReason = isWeekly
      ? seasonAvailability.weeklyReason
      : seasonAvailability.biweeklyReason;

    if (!season || (!isTypeAvailable && season.status !== 'active')) {
      return (
        <Card
          key={`unavailable-${type}`}
          className="relative flex flex-col justify-between overflow-hidden border-2 border-dashed border-amber-500/40 bg-amber-500/5 p-6 shadow-sm"
          data-testid={`league-season-unavailable-${type}`}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <LeagueChampionshipTrophy3D variant={type} />
              <div>
                <Badge variant="warning" className="uppercase tracking-wider">
                  {ui.unavailableTitle}
                </Badge>
                <h2 className="mt-1 text-xl font-black tracking-tight text-text-primary">
                  {isWeekly ? ui.weeklyTitle : ui.biweeklyTitle}
                </h2>
              </div>
            </div>
            <p className="text-sm text-text-secondary">
              {unavailableReason || ui.unavailableDesc}
            </p>
          </div>
          <div className="mt-5 border-t border-border pt-4 text-xs font-semibold text-text-muted">
            Waiting for Administrator to publish a current, valid 40-MCQ batch on the server.
          </div>
        </Card>
      );
    }

    const countdownLabel = formatSeasonCountdown(season.endAt, nowMs);
    const serverState = verifiedOwner===examOwner ? examStates?.[season.id] : undefined;
    const isSubmitted = secureLeagueRequired ? serverState === 'submitted' : participation?.attemptStatus === 'submitted';
    const isInProgress = participation?.attemptStatus === 'in_progress';
    const isForfeited = secureLeagueRequired && serverState === 'forfeited';
    const isStarted = secureLeagueRequired && serverState === 'active';
    const statusPending = secureLeagueRequired && (examStates === null || verifiedOwner!==examOwner);
    const tooLateToStart = secureLeagueRequired && !isStarted && Date.parse(season.endAt)-nowMs < 30*60_000;
    const questionCount = season.questionSnapshots.length || 40;

    return (
      <Card
        key={season.id}
        className={`relative flex flex-col justify-between overflow-hidden border-2 p-6 shadow-lg transition-colors ${
          isWeekly
            ? 'border-emerald-500/35 bg-gradient-to-br from-emerald-500/5 via-surface to-surface'
            : 'border-violet-500/35 bg-gradient-to-br from-violet-500/5 via-surface to-surface'
        }`}
        data-testid={`zustudy-league-card-${type}`}
      >
        <div className="space-y-4">
          {/* Top Row: Trophy + Title + Status Badge */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <LeagueChampionshipTrophy3D variant={type} />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={season.status === 'active' ? 'success' : 'default'}
                    className="uppercase tracking-wider font-bold"
                    data-testid={`league-status-badge-${type}`}
                  >
                    {season.status}
                  </Badge>
                  <span className="font-mono text-xs font-bold text-text-muted">
                    Season #{season.seasonNumber}
                  </span>
                </div>
                <h2
                  className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-text-primary"
                  data-testid={`league-card-title-${type}`}
                >
                  {isWeekly ? ui.weeklyTitle : ui.biweeklyTitle}
                </h2>
                <p className="text-xs font-medium text-text-secondary">
                  {formatSeasonDateRange(season.startAt, season.endAt)}
                </p>
              </div>
            </div>
          </div>

          {/* Competition Specs */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-surface-muted/50 p-3 text-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Duration
              </p>
              <p className="text-sm font-black text-text-primary">
                {isWeekly ? '7 days' : '14 days'}
              </p>
            </div>
            <div className="border-x border-border">
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Format
              </p>
              <p className="text-sm font-black text-text-primary">
                {questionCount} MCQ/30 min
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Standing
              </p>
              <p className="text-sm font-black text-text-primary">
                Ranked leaderboard
              </p>
            </div>
          </div>

          {/* Countdown & Participation Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Ends in:{' '}
              <strong
                className="font-mono text-text-primary"
                data-testid={`league-countdown-${type}`}
              >
                {countdownLabel}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />1 Entry /
              Season
            </span>
          </div>

          {isForfeited && <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">Earlier attempt ended without a valid submission. Contact an administrator for a reset.</p>}
          {isStarted && <p className="rounded-xl border border-border p-3 text-xs">Resume your existing attempt. The original server timer continues.</p>}
          {isSubmitted && participation && (
            <div
              className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs"
              data-testid={`league-submitted-summary-${type}`}
            >
              <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Entry Submitted</span>
              </div>
              <div className="font-mono font-black text-text-primary">
                Score: {participation.score} pts ({participation.correctCount}/
                {questionCount} correct)
              </div>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
          {isSubmitted ? (
            <Button
              variant="outline"
              className="w-full gap-2 font-bold"
              onClick={() => setSelectedLeaderboardTab(type)}
              data-testid={`league-view-leaderboard-btn-${type}`}
            >
              <Trophy className="h-4 w-4 text-amber-500" />
              Entry Locked · View Leaderboard Rank
            </Button>
          ) : (
            <Button
              className="w-full gap-2 font-black tracking-wide"
              disabled={season.status !== 'active' || isStartingExam || statusPending || Boolean(secureLeagueRequired && stateError) || isForfeited || tooLateToStart}
              onClick={() => {
                setSelectedLeaderboardTab(type);
                if (isStarted || (!secureLeagueRequired && isInProgress)) void startRankedExam(season.id);
                else {setAgreed(false);setAgreement({seasonId:season.id,owner:examOwner});}
              }}
              data-testid={`league-start-btn-${type}`}
            >
              <Sparkles className="h-4 w-4" />
              {statusPending ? 'Checking entry status…' : tooLateToStart && !isForfeited ? 'Less than 30 minutes remain' : isForfeited ? 'Attempt forfeited — not ranked' : isStarted
                ? 'Resume timed attempt'
                : isInProgress && !secureLeagueRequired
                ? `Resume ${isWeekly ? 'Weekly' : 'Biweekly'} League (${
                    Object.values(participation?.responses ?? {}).filter(
                      (r) => r.selectedOptionId !== null,
                    ).length
                  }/${questionCount})`
                : `Enter ${isWeekly ? 'Weekly' : 'Biweekly'} League (40 MCQs)`}
            </Button>
          )}
        </div>
      </Card>
    );
  };

  const weeklyLeaderboard = weeklySeason
    ? getSeasonLeaderboard(weeklySeason.id).entries
    : [];
  const biweeklyLeaderboard = biweeklySeason
    ? getSeasonLeaderboard(biweeklySeason.id).entries
    : [];
  const activeLeaderboard = selectedLeaderboardTab === 'weekly' ? weeklyLeaderboard : biweeklyLeaderboard;
  const weeklyPractice = weeklySeason?.status === 'active' ? buildLeaguePracticeCompetitors(weeklySeason) : [];
  const biweeklyPractice = biweeklySeason?.status === 'active' ? buildLeaguePracticeCompetitors(biweeklySeason) : [];
  const practiceEntries = selectedLeaderboardTab==='weekly' ? weeklyPractice : biweeklyPractice;
  const rows = [...activeLeaderboard.map(e=>({...e,name:displayNames[e.userId]||(e.isCurrentUser?authenticatedUser?.fullName:null)||'Student',practice:false})), ...practiceEntries.map(e=>({userId:'practice:'+e.studentId,studentId:e.studentId,name:e.displayName,score:e.score,rank:0,isCurrentUser:false,practice:true}))];

  const handleSelectLeaderboardTab = (tab: ZustudyLeagueType) => {
    setSelectedLeaderboardTab(tab);
    void refreshSharedLeaderboards();
  };

  return (
    <div className="space-y-6" data-testid="zustudy-league-view">
      {examError && <div role="alert" data-testid="league-exam-error" className="rounded-xl border border-red-500/50 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{examError}</div>}
      {/* Two Competition Cards: Weekly League & Biweekly League */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {renderCompetitionCard(weeklySeason, 'weekly', weeklyParticipation)}
        {renderCompetitionCard(
          biweeklySeason,
          'biweekly',
          biweeklyParticipation,
        )}
      </div>

      {/* Live Season Leaderboard */}
      <Card
        className="overflow-hidden border border-border bg-surface p-6 shadow-md space-y-5"
        data-testid="zustudy-league-leaderboard-card"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h3 className="text-lg font-black tracking-tight text-text-primary">
                {ui.liveLeaderboard}
              </h3>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">{ui.rankDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-border bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => handleSelectLeaderboardTab('weekly')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedLeaderboardTab === 'weekly'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
                data-testid="leaderboard-tab-weekly"
              >
                Weekly League ({weeklyLeaderboard.length + weeklyPractice.length})
              </button>
              <button
                type="button"
                onClick={() => handleSelectLeaderboardTab('biweekly')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedLeaderboardTab === 'biweekly'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
                data-testid="leaderboard-tab-biweekly"
              >
                Biweekly League ({biweeklyLeaderboard.length + biweeklyPractice.length})
              </button>

            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refreshSharedLeaderboards()}
              disabled={isRefreshingLeaderboard}
              className="gap-1.5"
              data-testid="leaderboard-refresh-btn"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingLeaderboard ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>
          </div>
        </div>

        {syncError && (
          <div
            className="flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300"
            data-testid="league-sync-warning"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Live leaderboard sync is temporarily unavailable. Showing cached standings.
            </span>
          </div>
        )}

        {stateError && <p role="alert" className="text-xs text-amber-600">{stateError}</p>}
        {rows.length===0 ? <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm" data-testid="leaderboard-empty-state">Season standings will appear here.</p> : <div className="max-h-[620px] overflow-auto rounded-2xl border border-border">
          <table className="w-full min-w-[430px] text-left text-sm"><thead className="sticky top-0 z-10 bg-background text-xs uppercase tracking-wide text-text-secondary shadow-sm"><tr><th className="bg-background px-4 py-4">Rank</th><th className="bg-background px-4 py-4">Avatar name</th><th className="bg-background px-4 py-4">Student ID</th><th className="bg-background px-4 py-4 text-right">Score</th></tr></thead>
          <tbody className="divide-y divide-border">{rows.map((entry,i)=><tr key={entry.userId} data-testid={`leaderboard-row-${entry.studentId}`} className={`transition-colors duration-200 hover:bg-primary/5 ${entry.isCurrentUser?'bg-primary/10':i%2?'bg-surface-muted/20':''}`}>
          <td className="px-4 py-3 font-black tabular-nums"><span className={`inline-flex min-w-9 justify-center rounded-lg px-2 py-1 ${i===0?'bg-amber-500/15 text-amber-600':i===1?'bg-slate-400/15':i===2?'bg-orange-500/15 text-orange-600':''}`}>{entry.practice?'—':`#${entry.rank}`}</span></td>
          <td className="px-4 py-3"><div className="flex items-center gap-3"><span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br ${['from-indigo-500 to-violet-500','from-cyan-500 to-blue-500','from-emerald-500 to-teal-500','from-orange-400 to-pink-500'][i%4]} font-bold text-white shadow-sm`}>{entry.name.split(' ').slice(0,2).map(n=>n[0]).join('')}</span><div><p className="font-semibold text-text-primary">{entry.name}</p>{entry.practice&&i===activeLeaderboard.length&&<span className="text-[10px] font-medium text-text-secondary">Practice benchmarks below · generated opponents</span>}{entry.isCurrentUser && <span className="text-[10px] font-medium text-primary">YOU</span>}</div></div></td>
          <td className="px-4 py-3 font-mono text-xs text-text-secondary">{entry.studentId}</td><td className="px-4 py-3 text-right text-base font-black tabular-nums text-primary">{entry.score}</td></tr>)}</tbody></table>
        </div>}
      </Card>
      <Dialog open={agreement!==null && agreement.owner===examOwner} onOpenChange={open=>{if(!open){setAgreement(null);setAgreed(false);}}}>
        <DialogContent size="lg" className="max-h-[92dvh] gap-4 overflow-y-auto border-primary/20 sm:max-w-[min(94vw,920px)] sm:p-6 lg:max-w-[1040px] lg:p-8">
          <div className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/15 via-surface to-violet-500/10 p-4 sm:p-6">
            <div className="league-exam-orb" aria-hidden="true"><ShieldCheck className="size-10"/></div>
            <DialogHeader className="min-w-0 pr-4"><DialogTitle className="text-xl font-black tracking-tight sm:text-2xl lg:text-3xl">{examCopy.title}</DialogTitle><DialogDescription>{examCopy.intro}</DialogDescription></DialogHeader>
          </div>
          <div className="grid gap-4 text-sm text-foreground md:grid-cols-[1.45fr_1fr]">
            <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <h3 className="text-base font-black">{examCopy.rulesTitle}</h3>
              {examCopy.rules.map((rule,i)=><div key={i} className="flex items-start gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-black text-primary">{i+1}</span><p className="leading-relaxed">{rule}</p></div>)}
            </section>
            <section className="space-y-3 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-surface p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-base font-black"><Trophy className="size-5 text-amber-500"/>{examCopy.reward}</h3>
              <div className="grid grid-cols-3 gap-2">{[700,300,100].map((coins,i)=><div key={i} className="league-premium-reward rounded-xl border border-border bg-surface p-3 text-center"><Trophy className={`mx-auto mb-2 size-7 ${['text-amber-500','text-slate-400','text-orange-600'][i]}`}/><p className="text-xs font-semibold">{examCopy.ranks[i]}</p><p className="text-xl font-black tabular-nums text-primary">{coins}</p><p className="text-[10px] text-foreground-muted">Z-Coins</p></div>)}</div>
              <p className="text-xs leading-relaxed text-foreground-muted">{examCopy.rewardNote}</p>
              <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3"><Clock className="size-7 shrink-0 text-primary"/><strong className="font-mono text-2xl text-primary">30:00</strong></div>
            </section>
          </div>
          <label className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm font-medium"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} className="mt-1 size-4 accent-primary"/><span>{examCopy.agree}</span></label>
          <DialogFooter><Button variant="outline" onClick={()=>{setAgreement(null);setAgreed(false);}}>{examCopy.cancel}</Button><Button className="gap-2 px-6 font-bold" disabled={!agreed||isStartingExam||!agreement||agreement.owner!==examOwner} onClick={()=>{if(!agreement||!agreed||agreement.owner!==examOwner)return;const id=agreement.seasonId;setAgreement(null);setAgreed(false);void startRankedExam(id);}}><ShieldCheck className="size-4"/>{examCopy.continue}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
