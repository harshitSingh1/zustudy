import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gamepad2, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { usePracticeStore } from '@/store/usePracticeStore';
import type { SubjectRecord } from '@/types/domain';

interface SubjectWorkspacePracticeSectionProps {
  subject: SubjectRecord;
}

export function SubjectWorkspacePracticeSection({
  subject,
}: SubjectWorkspacePracticeSectionProps) {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const attempts = usePracticeStore((s) => s.attempts);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void loadPracticeArena();
  }, [loadPracticeArena]);

  const mappedTaxonomySubject = useMemo(() => {
    const keyLower = subject.subjectKey.toLowerCase();
    const nameLower = subject.name.toLowerCase();
    return (
      subjectDiscovery.find(
        (ts) =>
          ts.mappedStudentSubjectKeys.some(
            (k) => k.toLowerCase() === keyLower,
          ) ||
          ts.name.toLowerCase() === nameLower ||
          ts.slug.toLowerCase() === keyLower,
      ) ?? null
    );
  }, [subject.subjectKey, subject.name, subjectDiscovery]);

  const recentSubjectAttempts = useMemo(() => {
    if (!mappedTaxonomySubject) return [];
    return attempts
      .filter(
        (a) =>
          (a.status === 'completed' || a.status === 'expired') &&
          a.questionSnapshots.some(
            (s) => s.subjectId === mappedTaxonomySubject.subjectId,
          ),
      )
      .slice(0, 3);
  }, [attempts, mappedTaxonomySubject]);

  return (
    <Card
      data-testid="subject-workspace-practice-section"
      className="border-primary/25 bg-surface/95"
    >
      <CardContent className="flex flex-col gap-3.5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Gamepad2 className="size-3.5" />
              {t('practice.workspace.sectionTitle')}
            </h3>
            <p className="text-xs text-foreground-soft">
              {t('practice.workspace.sectionSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mappedTaxonomySubject &&
            mappedTaxonomySubject.publishedQuestionCount > 0 ? (
              <Button
                type="button"
                size="xs"
                data-testid="workspace-start-subject-practice-button"
                leadingIcon={<Play className="size-3.5" />}
                onClick={() =>
                  navigate(
                    `/app/practice/subject/${encodeURIComponent(
                      mappedTaxonomySubject.subjectId,
                    )}`,
                  )
                }
              >
                {t('practice.discovery.startSubjectPractice')} (
                {mappedTaxonomySubject.publishedQuestionCount})
              </Button>
            ) : null}

            <Link
              to={ROUTES.practice}
              className={buttonVariants({ variant: 'ghost', size: 'xs' })}
            >
              {t('practice.dashboard.openArenaCta')}
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {mappedTaxonomySubject &&
        mappedTaxonomySubject.publishedQuestionCount > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/60 p-3 text-xs">
                <span className="text-foreground-subtle">
                  {t('practice.stats.availableQuestions')}
                </span>
                <span
                  data-testid="workspace-practice-question-count"
                  className="font-heading text-base font-extrabold text-foreground numeric-tabular"
                >
                  {mappedTaxonomySubject.publishedQuestionCount}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/60 p-3 text-xs">
                <span className="text-foreground-subtle">
                  {t('practice.stats.questionsAttempted')}
                </span>
                <span className="font-heading text-base font-extrabold text-foreground numeric-tabular">
                  {mappedTaxonomySubject.attemptedQuestionCount}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/60 p-3 text-xs">
                <span className="text-foreground-subtle">
                  {t('practice.stats.overallAccuracy')}
                </span>
                <span className="font-heading text-base font-extrabold text-foreground numeric-tabular">
                  {mappedTaxonomySubject.accuracyPercentage !== null
                    ? `${mappedTaxonomySubject.accuracyPercentage}%`
                    : '—'}
                </span>
              </div>

              <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/60 p-3 text-xs">
                <span className="text-foreground-subtle">
                  {t('practice.discovery.topicsCount').replace(
                    '{count}',
                    String(mappedTaxonomySubject.topicCount),
                  )}
                </span>
                <span className="font-heading text-base font-extrabold text-foreground numeric-tabular">
                  {mappedTaxonomySubject.topicCount}
                </span>
              </div>
            </div>

            {/* Topic-Wise Practice Quick Drills */}
            {mappedTaxonomySubject.topics.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {mappedTaxonomySubject.topics
                  .filter((top) => top.publishedQuestionCount > 0)
                  .map((top) => (
                    <button
                      key={top.topicId}
                      type="button"
                      data-testid={`workspace-practice-topic-${top.topicId}`}
                      onClick={() =>
                        navigate(
                          `/app/practice/subject/${encodeURIComponent(
                            mappedTaxonomySubject.subjectId,
                          )}/topic/${encodeURIComponent(top.topicId)}`,
                        )
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                    >
                      <span>
                        {language === 'hi' && top.nameHi
                          ? top.nameHi
                          : top.name}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {top.publishedQuestionCount}
                      </Badge>
                    </button>
                  ))}
              </div>
            ) : null}

            {/* Recent Subject Quiz Attempts */}
            {recentSubjectAttempts.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs">
                {recentSubjectAttempts.map((att) => (
                  <Link
                    key={att.id}
                    to={`/app/practice/results/${att.id}`}
                    className="flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 py-1 text-foreground hover:border-primary"
                  >
                    <CheckCircle2 className="size-3.5 text-success" />
                    <span className="font-semibold">{att.config.title}</span>
                    {att.scoreSummary ? (
                      <span className="text-foreground-soft numeric-tabular">
                        ({att.scoreSummary.accuracyPercentage}%)
                      </span>
                    ) : null}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-foreground-soft">
            {t('practice.discovery.emptySubjectDesc')}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
