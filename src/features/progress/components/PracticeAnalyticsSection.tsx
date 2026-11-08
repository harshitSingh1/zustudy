import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Gamepad2, History, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { usePracticeStore } from '@/store/usePracticeStore';

export function PracticeAnalyticsSection() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const overview = usePracticeStore((s) => s.overview);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const attempts = usePracticeStore((s) => s.attempts);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void loadPracticeArena();
  }, [loadPracticeArena]);

  const completedAttempts = attempts.filter(
    (a) =>
      (a.status === 'completed' || a.status === 'expired') && a.scoreSummary,
  );

  const attemptedSubjects = subjectDiscovery.filter(
    (s) => s.attemptedQuestionCount > 0,
  );

  return (
    <section
      aria-label={t('practice.progress.sectionTitle')}
      data-testid="progress-practice-analytics-section"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeading
          title={t('practice.progress.sectionTitle')}
          description={t('practice.progress.sectionSubtitle')}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="xs"
            leadingIcon={<Play className="size-3.5" />}
            onClick={() => navigate(ROUTES.practice)}
          >
            {t('practice.arena.startPracticing')}
          </Button>
          <Link
            to="/app/practice/history"
            className={buttonVariants({ variant: 'ghost', size: 'xs' })}
          >
            <History className="size-3.5" />
            {t('practice.arena.historyButton')}
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          {/* Practice KPIs (Distinct from Focus Study Time) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.questionsAttempted')}
              </span>
              <span
                data-testid="progress-practice-questions-attempted"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.uniqueQuestionsAttempted}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.completedQuizzes')}
              </span>
              <span
                data-testid="progress-practice-completed-quizzes"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.completedAttemptsCount}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.overallAccuracy')}
              </span>
              <span
                data-testid="progress-practice-accuracy"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.overallAccuracyPercentage !== null
                  ? `${overview.overallAccuracyPercentage}%`
                  : '—'}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3.5">
              <span className="text-xs text-foreground-subtle">
                Practice Quiz Duration
              </span>
              <span
                data-testid="progress-practice-duration"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.totalPracticeTimeMs > 0
                  ? formatDuration(overview.totalPracticeTimeMs)
                  : '0m'}
              </span>
            </div>
          </div>

          {/* Subject-Wise Practice Performance */}
          {attemptedSubjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {attemptedSubjects.map((subj) => (
                <div
                  key={subj.subjectId}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-background/50 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-foreground">
                      {language === 'hi' && subj.nameHi
                        ? subj.nameHi
                        : subj.name}
                    </span>
                    <Badge variant="outline">
                      {subj.attemptedQuestionCount} attempted
                    </Badge>
                  </div>
                  <ProgressBar
                    label={subj.name}
                    value={subj.accuracyPercentage ?? 0}
                    max={100}
                    size="sm"
                    tone={
                      (subj.accuracyPercentage ?? 0) >= 70
                        ? 'success'
                        : 'primary'
                    }
                    valueText={`${subj.accuracyPercentage ?? 0}% accuracy`}
                  />
                </div>
              ))}
            </div>
          ) : completedAttempts.length === 0 ? (
            <div className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-4 py-3 text-xs text-foreground-soft">
              <span className="flex items-center gap-2">
                <Gamepad2 className="size-4 text-primary" />
                {t('practice.history.emptyDesc')}
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
