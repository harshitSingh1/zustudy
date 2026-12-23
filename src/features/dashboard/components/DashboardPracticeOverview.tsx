import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gamepad2, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { usePracticeStore } from '@/store/usePracticeStore';

function PracticeArenaIllustration() {
  return (
    <svg
      viewBox="0 0 84 64"
      fill="none"
      aria-hidden="true"
      className="hidden h-14 w-20 shrink-0 select-none sm:block"
    >
      <rect
        x="6"
        y="10"
        width="54"
        height="42"
        rx="10"
        fill="#6366F1"
        fillOpacity="0.18"
      />
      <rect
        x="14"
        y="18"
        width="54"
        height="36"
        rx="9"
        fill="#4F46E5"
      />
      <circle cx="28" cy="31" r="5" fill="#38BDF8" />
      <path
        d="M26 31 L27.5 32.5 L30.5 29.5"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="38"
        y1="31"
        x2="58"
        y2="31"
        stroke="#E0E7FF"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line
        x1="24"
        y1="42"
        x2="52"
        y2="42"
        stroke="#A5B4FC"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DashboardPracticeOverview() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const overview = usePracticeStore((s) => s.overview);
  const attempts = usePracticeStore((s) => s.attempts);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void loadPracticeArena();
  }, [loadPracticeArena]);

  const latestCompleted =
    attempts.find(
      (a) => a.status === 'completed' || a.status === 'expired',
    ) ?? null;

  return (
    <Card
      data-testid="dashboard-practice-overview"
      className="h-full border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-surface to-cyan-500/5 shadow-card"
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shadow-sm">
              <Gamepad2 className="size-5" />
            </span>
            <div>
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('practice.dashboard.cardTitle')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('practice.dashboard.cardSubtitle')}
              </p>
            </div>
          </div>

          <PracticeArenaIllustration />
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border bg-background/70 p-2.5 text-xs">
            <span className="truncate text-foreground-subtle">
              {t('practice.dashboard.attemptedToday')}
            </span>
            <span
              data-testid="dashboard-practice-attempted-today"
              className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
            >
              {overview.questionsAttemptedToday}
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border bg-background/70 p-2.5 text-xs">
            <span className="truncate text-foreground-subtle">
              {t('practice.dashboard.recentAccuracy')}
            </span>
            <span
              data-testid="dashboard-practice-accuracy"
              className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
            >
              {overview.overallAccuracyPercentage !== null
                ? `${overview.overallAccuracyPercentage}%`
                : '–'}
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border bg-background/70 p-2.5 text-xs">
            <span className="truncate text-foreground-subtle">
              {t('practice.dashboard.availableQuestions')}
            </span>
            <span
              data-testid="dashboard-practice-published-count"
              className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
            >
              {overview.totalPublishedQuestions}
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border bg-background/70 p-2.5 text-xs">
            <span className="truncate text-foreground-subtle">
              {t('practice.dashboard.recentQuizLabel')}
            </span>
            {latestCompleted && latestCompleted.scoreSummary ? (
              <div className="flex min-w-0 items-center justify-between gap-1">
                <Link
                  to={`${ROUTES.league}/results/${latestCompleted.id}`}
                  className="min-w-0 truncate font-heading font-bold text-primary hover:underline"
                >
                  {latestCompleted.config.title}
                </Link>
                <Badge variant="success" className="shrink-0 text-[10px]">
                  <CheckCircle2 className="mr-0.5 size-2.5" />
                  {latestCompleted.scoreSummary.accuracyPercentage}%
                </Badge>
              </div>
            ) : (
              <span className="truncate text-foreground-soft">
                {t('practice.dashboard.noRecentQuiz')}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
          <Button
            type="button"
            size="sm"
            data-testid="dashboard-quick-start-practice"
            leadingIcon={<Play className="size-3.5 fill-current" />}
            onClick={() => navigate(ROUTES.practice)}
          >
            {t('practice.arena.startPracticing')}
          </Button>
          <Link
            to={ROUTES.practice}
            className={buttonVariants({ variant: 'ghost', size: 'xs' })}
          >
            {t('practice.dashboard.openArenaCta')}
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
