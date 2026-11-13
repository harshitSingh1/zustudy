import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Layers,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { PracticeSetupDialog } from '@/features/practice/components/PracticeSetupDialog';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useSubjectStore } from '@/store/useSubjectStore';

export function PracticeSubjectDiscoveryPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const params = useParams<{
    subjectId?: string;
    subject?: string;
    topicId?: string;
    topic?: string;
  }>();

  const resolvedSubjectParam = params.subjectId ?? params.subject ?? '';
  const resolvedTopicParam = params.topicId ?? params.topic ?? '';

  const isLoading = usePracticeStore((s) => s.isLoading);
  const isHydrated = usePracticeStore((s) => s.isHydrated);
  const error = usePracticeStore((s) => s.error);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);
  const resetSetupConfig = usePracticeStore((s) => s.resetSetupConfig);

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const studentSubjects = useMemo(
    () => subjectsWithMetrics.map((m) => m.subject),
    [subjectsWithMetrics],
  );
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    void loadPracticeArena();
    void loadSubjects();
  }, [loadPracticeArena, loadSubjects]);

  // Match either by taxonomy subjectId, slug, or mapped student workspace subject
  const currentSubject = useMemo(() => {
    if (!resolvedSubjectParam) return null;
    const direct = subjectDiscovery.find(
      (s) =>
        s.subjectId === resolvedSubjectParam ||
        s.slug === resolvedSubjectParam ||
        s.mappedStudentSubjectKeys.includes(resolvedSubjectParam.toLowerCase()),
    );
    if (direct) return direct;

    // Check if resolvedSubjectParam is a student workspace SubjectRecord.id
    const studentSubj = studentSubjects.find(
      (s) => s.id === resolvedSubjectParam,
    );
    if (studentSubj) {
      return (
        subjectDiscovery.find(
          (s) =>
            s.mappedStudentSubjectKeys.includes(
              studentSubj.subjectKey.toLowerCase(),
            ) ||
            s.name.toLowerCase() === studentSubj.name.toLowerCase(),
        ) ?? null
      );
    }
    return null;
  }, [resolvedSubjectParam, subjectDiscovery, studentSubjects]);

  const linkedWorkspaceSubject = useMemo(() => {
    if (!currentSubject) return null;
    return (
      studentSubjects.find(
        (ws) =>
          currentSubject.mappedStudentSubjectKeys.includes(
            ws.subjectKey.toLowerCase(),
          ) || ws.name.toLowerCase() === currentSubject.name.toLowerCase(),
      ) ?? null
    );
  }, [currentSubject, studentSubjects]);

  // If a topic parameter was provided in the URL, open setup pre-populated with that topic
  useEffect(() => {
    if (currentSubject && resolvedTopicParam) {
      const matchedTopic = currentSubject.topics.find(
        (top) => top.topicId === resolvedTopicParam,
      );
      if (matchedTopic && matchedTopic.publishedQuestionCount > 0) {
        resetSetupConfig({
          mode: 'topic_practice',
          subjectIds: [currentSubject.subjectId],
          topicId: matchedTopic.topicId,
          requestedQuestionCount: matchedTopic.publishedQuestionCount,
          title: `${currentSubject.name}: ${matchedTopic.name}`,
        });
        setSetupOpen(true);
      }
    }
  }, [currentSubject, resolvedTopicParam, resetSetupConfig]);

  if (isLoading && !isHydrated) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    );
  }

  if (!currentSubject) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <div>
          <Link
            to={ROUTES.practice}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft className="size-4" />
            {t('practice.discovery.backToArena')}
          </Link>
        </div>
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('subjects.workspace.notFoundTitle')}
          description={t('practice.discovery.emptySubjectDesc')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(ROUTES.practice)}
            >
              {t('practice.discovery.backToArena')}
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === currentSubject.colorKey) ??
    SUBJECT_COLORS[0];

  function handlePracticeTopic(
    topicId: string,
    topicName: string,
    subtopicId?: string,
  ) {
    if (!currentSubject) return;
    resetSetupConfig({
      mode: 'topic_practice',
      subjectIds: [currentSubject.subjectId],
      topicId,
      requestedQuestionCount: currentSubject.topics.find((t) => t.topicId === topicId)?.publishedQuestionCount ?? 0,
      subtopicId: subtopicId ?? 'all',
      title: `${currentSubject.name}: ${topicName}`,
    });
    setSetupOpen(true);
  }

  function handlePracticeFullSubject() {
    if (!currentSubject) return;
    resetSetupConfig({
      mode: 'quick_practice',
      subjectIds: [currentSubject.subjectId],
      topicId: 'all',
      title: `${currentSubject.name} Practice`,
    });
    setSetupOpen(true);
  }

  return (
    <PageContainer
      data-testid="practice-subject-discovery-page"
      className="flex flex-col gap-8"
    >
      {error && <div role="alert" className="rounded-xl border border-border p-4 text-destructive">
        <p>{error}</p><Button variant="outline" size="sm" onClick={() => void loadPracticeArena()}>{language === 'hi' ? 'फिर प्रयास करें' : 'Retry'}</Button>
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={ROUTES.practice}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft className="size-4" />
          {t('practice.discovery.backToArena')}
        </Link>

        {linkedWorkspaceSubject ? (
          <Link
            to={`/app/subjects/${linkedWorkspaceSubject.id}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <BookOpen className="size-4" />
            {t('practice.discovery.openWorkspace')}
          </Link>
        ) : null}
      </div>

      {/* Subject Hero Header */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-6 p-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <span
              className={cn(
                'flex size-14 shrink-0 items-center justify-center rounded-2xl border shadow-sm',
                colorMeta.badgeClass,
              )}
            >
              <OnboardingIcon
                iconKey={currentSubject.iconKey}
                className="size-7"
              />
            </span>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
                  {language === 'hi' && currentSubject.nameHi
                    ? currentSubject.nameHi
                    : currentSubject.name}
                </h1>
                <Badge variant="primary">
                  {t('practice.discovery.questionsCount').replace(
                    '{count}',
                    String(currentSubject.publishedQuestionCount),
                  )}
                </Badge>
                {currentSubject.accuracyPercentage !== null ? (
                  <Badge variant="success">
                    {t('practice.discovery.accuracyLabel').replace(
                      '{pct}',
                      String(currentSubject.accuracyPercentage),
                    )}
                  </Badge>
                ) : null}
              </div>

              {currentSubject.description ? (
                <p className="max-w-2xl text-sm text-foreground-soft">
                  {currentSubject.description}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <Badge variant="outline">
                  Easy: {currentSubject.byDifficulty.easy}
                </Badge>
                <Badge variant="outline">
                  Medium: {currentSubject.byDifficulty.medium}
                </Badge>
                <Badge variant="outline">
                  Hard: {currentSubject.byDifficulty.hard}
                </Badge>
                <Badge variant="outline">
                  {t('practice.discovery.attemptedLabel').replace(
                    '{count}',
                    String(currentSubject.attemptedQuestionCount),
                  )}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="default"
              disabled={currentSubject.publishedQuestionCount === 0}
              data-testid="practice-full-subject-button"
              leadingIcon={<Play className="size-4" />}
              onClick={handlePracticeFullSubject}
            >
              {t('practice.discovery.startSubjectPractice')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Topics & Subtopics Hierarchy */}
      <section className="flex flex-col gap-4">
        <SectionHeading
          title={t('practice.mode.topic_practice.title')}
          description={t('practice.mode.topic_practice.desc')}
        />

        {currentSubject.topics.length === 0 ? (
          <EmptyState
            icon={<Layers className="size-6" />}
            title={t('practice.discovery.noPublishedTitle')}
            description={t('practice.discovery.emptySubjectDesc')}
            primaryAction={
              <Button
                type="button"
                size="sm"
                onClick={() => navigate(ROUTES.practice)}
              >
                {t('practice.discovery.backToArena')}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {currentSubject.topics.map((top) => {
              const hasTopQuestions = top.publishedQuestionCount > 0;
              return (
                <Card
                  key={top.topicId}
                  data-testid={`topic-discovery-card-${top.topicId}`}
                  className="flex flex-col justify-between"
                >
                  <CardContent className="flex flex-col justify-between gap-4 p-5">
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading text-base font-bold text-foreground">
                            {language === 'hi' && top.nameHi
                              ? top.nameHi
                              : top.name}
                          </h3>
                          {top.description ? (
                            <p className="text-xs text-foreground-soft">
                              {top.description}
                            </p>
                          ) : null}
                        </div>
                        <Badge
                          variant={hasTopQuestions ? 'primary' : 'outline'}
                        >
                          {t('practice.discovery.questionsCount').replace(
                            '{count}',
                            String(top.publishedQuestionCount),
                          )}
                        </Badge>
                      </div>

                      {hasTopQuestions ? (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <Badge variant="outline">
                            Easy: {top.byDifficulty.easy}
                          </Badge>
                          <Badge variant="outline">
                            Med: {top.byDifficulty.medium}
                          </Badge>
                          <Badge variant="outline">
                            Hard: {top.byDifficulty.hard}
                          </Badge>
                          {top.attemptedQuestionCount > 0 ? (
                            <Badge variant="default">
                              {t('practice.discovery.attemptedLabel').replace(
                                '{count}',
                                String(top.attemptedQuestionCount),
                              )}
                            </Badge>
                          ) : null}
                          {top.accuracyPercentage !== null ? (
                            <Badge variant="success">
                              {t('practice.discovery.accuracyLabel').replace(
                                '{pct}',
                                String(top.accuracyPercentage),
                              )}
                            </Badge>
                          ) : null}
                        </div>
                      ) : (
                        <p className="text-xs text-foreground-subtle">
                          {t('practice.discovery.emptySubjectDesc')}
                        </p>
                      )}

                      {/* Subtopics */}
                      {top.subtopics.length > 0 ? (
                        <div className="mt-1 flex flex-col gap-1.5 rounded-xl border border-border bg-background/60 p-3">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                            {t('practice.discovery.subtopicsLabel')}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {top.subtopics.map((st) => (
                              <button
                                key={st.topicId}
                                type="button"
                                disabled={st.publishedQuestionCount === 0}
                                onClick={() =>
                                  handlePracticeTopic(
                                    top.topicId,
                                    `${top.name} – ${st.name}`,
                                    st.topicId,
                                  )
                                }
                                className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary disabled:opacity-50"
                              >
                                <span>
                                  {language === 'hi' && st.nameHi
                                    ? st.nameHi
                                    : st.name}
                                </span>
                                <Badge variant="outline" className="text-[10px]">
                                  {st.publishedQuestionCount}
                                </Badge>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-end border-t border-border pt-3">
                      <Button
                        type="button"
                        size="xs"
                        disabled={!hasTopQuestions}
                        data-testid={`practice-topic-btn-${top.topicId}`}
                        leadingIcon={<SlidersHorizontal className="size-3.5" />}
                        onClick={() =>
                          handlePracticeTopic(top.topicId, top.name)
                        }
                      >
                        {t('practice.discovery.practiceTopicCta')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <PracticeSetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        onLaunchSuccess={(attemptId) =>
          navigate(`/app/practice/session/${attemptId}`)
        }
      />
    </PageContainer>
  );
}
