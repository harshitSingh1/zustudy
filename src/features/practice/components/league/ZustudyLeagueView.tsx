import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Medal,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { resolveEducationalContentLanguage } from '@/services/questionBank/approvedCurriculum';
import { useLeagueStore } from '@/store/useLeagueStore';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { isSecureLeagueAvailable } from '@/services/league/leagueExamSecurity';
import { LeagueExamGuard } from './LeagueExamGuard';
import type { ZustudyLeagueSeasonRecord, ZustudyLeagueType } from '@/types/league';
import { LeagueChampionshipTrophy3D, LeagueTierCrest3D } from './LeagueArtwork3D';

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

  const profile = useLeagueStore((s) => s.profile);
  const authenticatedUser = useAuthStore((s) => s.user);
  const leaderboardProfiles = useLeagueStore((s) => s.leaderboardProfiles);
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
    ZustudyLeagueType | 'knockout'
  >('weekly');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [examError, setExamError] = useState('');
  const [isStartingExam, setIsStartingExam] = useState(false);
  const secureLeagueRequired = isSecureLeagueAvailable(authenticatedUser?.id ?? profile?.userId ?? '') && import.meta.env.MODE !== 'test';

  const startRankedExam = async (seasonId: string) => {
    if (isStartingExam) return;
    setExamError('');
    setIsStartingExam(true);
    let enteredFullscreen = false;
    try {
      if (secureLeagueRequired) {
        if (!document.documentElement.requestFullscreen) {
          throw new Error('This browser does not support fullscreen ranked exams.');
        }
        await document.documentElement.requestFullscreen();
        enteredFullscreen = true;
      }
      await startOrResumeSeasonAttempt(seasonId);
    } catch (err) {
      setExamError(err instanceof Error ? err.message : 'Unable to start ranked exam');
      if (enteredFullscreen && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen().catch(() => undefined);
      }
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
      if (unansweredCount > 0) {
        setConfirmSubmitOpen(true);
      } else {
        setConfirmSubmitOpen(false);
        void submitSeasonAttempt(activeLeagueSeason.id);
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
            {secureLeagueRequired ? (
              <span className="rounded-lg border border-amber-500/50 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                Exit forfeits your entry
              </span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={closeActiveLeagueExam}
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
            onClick={handleRequestSubmit}
            className="gap-2 font-bold"
            data-testid="league-quiz-header-submit-btn"
          >
            <Send className="h-4 w-4" />
            Submit League Quiz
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
                  onClick={handleRequestSubmit}
                  className="gap-2 font-bold"
                  data-testid="league-quiz-final-submit-btn"
                >
                  <Send className="h-4 w-4" />
                  Submit League Quiz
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
                onClick={handleRequestSubmit}
                data-testid="league-palette-submit-btn"
              >
                <Send className="h-4 w-4" />
                Submit League Quiz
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
                    void submitSeasonAttempt(activeLeagueSeason.id);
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
        seasonId={activeLeagueSeason.id}
        deadlineAt={deadlineAt}
        onForfeit={() => {
          closeActiveLeagueExam();
          setExamError('Ranked attempt forfeited: leaving fullscreen, switching apps or repeated restricted actions ends the exam permanently.');
        }}
        onDeadline={() => { void submitSeasonAttempt(activeLeagueSeason.id); }}
      >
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
            Waiting for Administrator to publish or schedule the next 40-MCQ batch.
          </div>
        </Card>
      );
    }

    const countdownLabel = formatSeasonCountdown(season.endAt, nowMs);
    const isSubmitted = participation?.attemptStatus === 'submitted';
    const isInProgress = participation?.attemptStatus === 'in_progress';
    const questionCount = season.questionSnapshots.length || 40;

    return (
      <Card
        key={season.id}
        className={`relative flex flex-col justify-between overflow-hidden border-2 p-6 shadow-lg transition-all ${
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
                {questionCount} MCQ questions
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
              disabled={season.status !== 'active' || isStartingExam || (secureLeagueRequired && isInProgress)}
              onClick={() => {
                setSelectedLeaderboardTab(type);
                void startRankedExam(season.id);
              }}
              data-testid={`league-start-btn-${type}`}
            >
              <Sparkles className="h-4 w-4" />
              {isInProgress && secureLeagueRequired
                ? 'Attempt locked — no re-entry'
                : isInProgress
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
  const knockoutRatingsLeaderboard = [...leaderboardProfiles]
    .filter((p) => Boolean(p.studentId))
    .sort((a, b) => {
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.studentId.localeCompare(b.studentId);
    })
    .map((p, idx) => ({
      ...p,
      rank: idx + 1,
      isCurrentUser: Boolean(profile?.userId && p.userId === profile.userId),
    }));

  const activeLeaderboard =
    selectedLeaderboardTab === 'weekly'
      ? weeklyLeaderboard
      : selectedLeaderboardTab === 'biweekly'
        ? biweeklyLeaderboard
        : [];
  const activeLeaderboardSeason =
    selectedLeaderboardTab === 'weekly' ? weeklySeason : biweeklySeason;
  const myRankEntry = activeLeaderboard.find((e) => e.isCurrentUser);

  const handleSelectLeaderboardTab = (tab: ZustudyLeagueType | 'knockout') => {
    setSelectedLeaderboardTab(tab);
    void refreshSharedLeaderboards();
  };

  return (
    <div className="space-y-6" data-testid="zustudy-league-view">
      {examError && <div role="alert" data-testid="league-exam-error" className="rounded-xl border border-red-500/50 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{examError}</div>}
      {secureLeagueRequired && <p className="text-sm text-amber-700 dark:text-amber-300">Ranked leagues: 30 minutes, fullscreen only, one attempt. Leaving fullscreen, changing tabs or closing the exam forfeits your entry. Clipboard/right-click attempts are recorded; three warnings end the exam. No re-entry.</p>}
      {/* Two Competition Cards: Weekly League & Biweekly League */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {renderCompetitionCard(weeklySeason, 'weekly', weeklyParticipation)}
        {renderCompetitionCard(
          biweeklySeason,
          'biweekly',
          biweeklyParticipation,
        )}
      </div>

      {/* Live Season & 1v1 Ratings Leaderboard */}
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
                Weekly League ({weeklyLeaderboard.length})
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
                Biweekly League ({biweeklyLeaderboard.length})
              </button>
              <button
                type="button"
                onClick={() => handleSelectLeaderboardTab('knockout')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedLeaderboardTab === 'knockout'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
                data-testid="leaderboard-tab-knockout"
              >
                <Swords className="h-3.5 w-3.5" />
                1v1 Ratings ({knockoutRatingsLeaderboard.length})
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

        {/* 1v1 Knockout Global Ratings Leaderboard */}
        {selectedLeaderboardTab === 'knockout' ? (
          knockoutRatingsLeaderboard.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed border-border bg-surface-muted/30 p-8 text-center space-y-2"
              data-testid="leaderboard-knockout-empty-state"
            >
              <Swords className="mx-auto h-10 w-10 text-text-muted" />
              <h4 className="text-base font-bold text-text-primary">
                No 1v1 Knockout Ratings Recorded Yet
              </h4>
              <p className="mx-auto max-w-md text-xs text-text-secondary">
                Complete a 1v1 Knockout battle to appear on the live ratings leaderboard.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-muted/60 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Student ID</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3 text-right">Rating</th>
                    <th className="px-4 py-3 text-right">W / L / D</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {knockoutRatingsLeaderboard.map((entry) => (
                    <tr
                      key={entry.userId}
                      className={
                        entry.isCurrentUser
                          ? 'bg-primary/10 font-semibold'
                          : 'hover:bg-surface-muted/40'
                      }
                      data-testid={`knockout-leaderboard-row-${entry.studentId}`}
                    >
                      <td className="px-4 py-3 font-mono font-black text-text-primary">
                        #{entry.rank}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-text-primary">
                        {entry.studentId}
                        {entry.isCurrentUser && (
                          <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5">
                          <LeagueTierCrest3D tier={entry.tier} size={20} />
                          <span>{entry.tier}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-primary">
                        {entry.rating}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-text-secondary">
                        {entry.wins}W / {entry.losses}L / {entry.draws}D
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
        <>
        {/* Highlight Current Student Standing if submitted */}
        {myRankEntry && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-primary/40 bg-primary/10 px-5 py-3.5"
            data-testid="leaderboard-current-user-banner"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-mono text-sm font-black text-white">
                #{myRankEntry.rank}
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Your Current Season Rank
                </p>
                <p className="font-mono text-sm font-black text-text-primary">
                  {myRankEntry.studentId} • {myRankEntry.leagueTier}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-xl font-black text-primary">
                {myRankEntry.score} pts
              </p>
              <p className="text-[11px] text-text-secondary">
                {myRankEntry.correctCount}/40 correct
              </p>
            </div>
          </div>
        )}

        {/* Leaderboard Table or Honest Empty State */}
        {activeLeaderboard.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed border-border bg-surface-muted/30 p-8 text-center space-y-2"
            data-testid="leaderboard-empty-state"
          >
            <Medal className="mx-auto h-10 w-10 text-text-muted" />
            <h4 className="text-base font-bold text-text-primary">
              No Submissions Recorded Yet for{' '}
              {activeLeaderboardSeason?.title ?? 'This Season'}
            </h4>
            <p className="mx-auto max-w-md text-xs text-text-secondary">
              Complete the 40-question{' '}
              {selectedLeaderboardTab === 'weekly' ? 'Weekly' : 'Biweekly'}{' '}
              League quiz above to claim Rank #1 on the official season
              leaderboard!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Top 3 Podium */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {activeLeaderboard.slice(0, 3).map((entry) => (
                <div
                  key={entry.userId}
                  className={`flex items-center justify-between rounded-2xl border p-4 ${
                    entry.rank === 1
                      ? 'border-amber-500/50 bg-amber-500/10'
                      : entry.rank === 2
                        ? 'border-slate-400/50 bg-slate-400/10'
                        : 'border-orange-500/40 bg-orange-500/10'
                  }`}
                  data-testid={`leaderboard-podium-rank-${entry.rank}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface font-mono text-sm font-black text-text-primary shadow-sm">
                      {entry.rank === 1 ? (
                        <Crown className="h-5 w-5 text-amber-500" />
                      ) : (
                        `#${entry.rank}`
                      )}
                    </div>
                    <div>
                      <p className="font-mono text-sm font-black text-text-primary">
                        {entry.studentId}
                      </p>
                      <span className="text-[11px] font-semibold text-text-secondary">
                        {entry.leagueTier}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-black text-text-primary">
                      {entry.score}
                    </p>
                    <p className="text-[10px] text-text-muted">pts</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Compact Ranked List */}
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-muted/60 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Student ID</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-4 py-3 text-right">Submitted At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeLeaderboard.map((entry) => (
                    <tr
                      key={entry.userId}
                      className={
                        entry.isCurrentUser
                          ? 'bg-primary/10 font-semibold'
                          : 'hover:bg-surface-muted/40'
                      }
                      data-testid={`leaderboard-row-${entry.studentId}`}
                    >
                      <td className="px-4 py-3 font-mono font-black text-text-primary">
                        #{entry.rank}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-text-primary">
                        {entry.studentId}
                        {entry.isCurrentUser && (
                          <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5">
                          <LeagueTierCrest3D tier={entry.leagueTier} size={20} />
                          <span>{entry.leagueTier}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-primary">
                        {entry.score}
                      </td>
                      <td className="px-4 py-3 text-right text-text-secondary">
                        {entry.correctCount}/40
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11px] text-text-muted">
                        {new Date(entry.submittedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        </>
        )}
      </Card>
    </div>
  );
}
