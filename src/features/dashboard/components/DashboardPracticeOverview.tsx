import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gamepad2, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { usePracticeStore } from '@/store/usePracticeStore';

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
      className="border-primary/25 bg-surface/95"
    >
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Gamepad2 className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('practice.dashboard.cardTitle')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('practice.dashboard.cardSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="xs"
              data-testid="dashboard-quick-start-practice"
              leadingIcon={<Play className="size-3.5" />}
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
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
            <span className="text-foreground-subtle">
              {t('practice.dashboard.attemptedToday')}
            </span>
            <span
              data-testid="dashboard-practice-attempted-today"
              className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
            >
              {overview.questionsAttemptedToday}
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
            <span className="text-foreground-subtle">
              {t('practice.dashboard.recentAccuracy')}
            </span>
            <span
              data-testid="dashboard-practice-accuracy"
              className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
            >
              {overview.overallAccuracyPercentage !== null
                ? `${overview.overallAccuracyPercentage}%`
                : '—'}
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
            <span className="text-foreground-subtle">
              {t('practice.dashboard.availableQuestions')}
            </span>
            <span
              data-testid="dashboard-practice-published-count"
              className="font-heading text-lg font-extrabold text-foreground numeric-tabular"
            >
              {overview.totalPublishedQuestions}
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 text-xs">
            <span className="text-foreground-subtle">
              {t('practice.dashboard.recentQuizLabel')}
            </span>
            {latestCompleted && latestCompleted.scoreSummary ? (
              <div className="flex items-center justify-between gap-1">
                <Link
                  to={`/app/practice/results/${latestCompleted.id}`}
                  className="truncate font-heading font-bold text-primary hover:underline"
                >
                  {latestCompleted.config.title}
                </Link>
                <Badge variant="success" className="text-[10px]">
                  <CheckCircle2 className="mr-0.5 size-2.5" />
                  {latestCompleted.scoreSummary.accuracyPercentage}%
                </Badge>
              </div>
            ) : (
              <span className="text-foreground-soft">
                {t('practice.dashboard.noRecentQuiz')}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
