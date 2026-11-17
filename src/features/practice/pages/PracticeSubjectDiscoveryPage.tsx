import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  History,
  Layers,
  Play,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import {
  resolveCanonicalSubjectIdentity,
  SUBJECT_COLORS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { resolveTaxonomySubjectIdForStudentSubject } from '@/features/subjects/utils/subjectTaxonomyResolver';
import { flushActiveEngagementNow } from '@/hooks/useStudyEngagementTracker';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { CURATED_SUBJECT_TO_PUBLISHED_TOPIC_IDS } from '@/services/subjects/dailySubjectStoryService';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useSubjectStore } from '@/store/useSubjectStore';

export function PracticeSubjectDiscoveryPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{
    subjectId?: string;
    subject?: string;
    topicId?: string;
    topic?: string;
  }>();

  const resolvedSubjectParam = params.subjectId ?? params.subject ?? '';
  const resolvedTopicParam = params.topicId ?? params.topic ?? '';
  const isSubjectsFlow = location.pathname.startsWith('/app/subjects');

  const isLoading = usePracticeStore((s) => s.isLoading);
  const isHydrated = usePracticeStore((s) => s.isHydrated);
  const error = usePracticeStore((s) => s.error);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);
  const startOrResumeTopicQuiz = usePracticeStore((s) => s.startOrResumeTopicQuiz);

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const studentSubjects = useMemo(
    () => subjectsWithMetrics.map((m) => m.subject),
    [subjectsWithMetrics],
  );
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const autoLaunchedTopicRef = useRef<string | null>(null);

  useEffect(() => {
    void loadPracticeArena();
    void loadSubjects();
  }, [loadPracticeArena, loadSubjects]);

  // Match either by taxonomy subjectId, slug, curated subject, or mapped student workspace subject
  const currentSubject = useMemo(() => {
    if (!resolvedSubjectParam) return null;
    const direct = subjectDiscovery.find(
      (s) =>
        s.subjectId === resolvedSubjectParam ||
        s.slug === resolvedSubjectParam ||
        s.mappedStudentSubjectKeys.includes(resolvedSubjectParam.toLowerCase()),
    );
    if (direct) return direct;

    const gaSubject = subjectDiscovery.find(
      (s) => s.subjectId === 'tax_subj_general_awareness',
    );

    if (resolvedSubjectParam.startsWith('curated_') && gaSubject) {
      const curatedKey = resolvedSubjectParam.slice('curated_'.length);
      const mappedTopicIds = CURATED_SUBJECT_TO_PUBLISHED_TOPIC_IDS[curatedKey];
      const identity = resolveCanonicalSubjectIdentity({
        subjectKey: curatedKey,
      });
      if (
        mappedTopicIds &&
        mappedTopicIds.length > 0 &&
        identity.kind === 'curated' &&
        identity.curatedOption
      ) {
        const matchedTopics = gaSubject.topics.filter((top) =>
          mappedTopicIds.includes(top.topicId),
        );
        if (matchedTopics.length > 0) {
          const totalQs = matchedTopics.reduce(
            (acc, top) => acc + (top.publishedQuestionCount || 50),
            0,
          );
          return {
            ...gaSubject,
            slug: curatedKey,
            name: identity.curatedOption.name,
            nameHi: identity.curatedOption.nameHi,
            description: identity.curatedOption.description,
            colorKey: identity.curatedOption.colorKey,
            iconKey: identity.curatedOption.iconKey,
            publishedQuestionCount: totalQs,
            topicCount: matchedTopics.length,
            topics: matchedTopics,
          };
        }
      }
    }

    // Check if resolvedSubjectParam is a student workspace SubjectRecord.id
    const studentSubj = studentSubjects.find(
      (s) => s.id === resolvedSubjectParam,
    );
    if (studentSubj) {
      const identity = resolveCanonicalSubjectIdentity(studentSubj);
      if (identity.kind === 'curated' && identity.curatedOption && gaSubject) {
        const curatedKey = identity.curatedOption.subjectKey;
        const mappedTopicIds = CURATED_SUBJECT_TO_PUBLISHED_TOPIC_IDS[curatedKey];
        if (mappedTopicIds && mappedTopicIds.length > 0) {
          const matchedTopics = gaSubject.topics.filter((top) =>
            mappedTopicIds.includes(top.topicId),
          );
          if (matchedTopics.length > 0) {
            const totalQs = matchedTopics.reduce(
              (acc, top) => acc + (top.publishedQuestionCount || 50),
              0,
            );
            return {
              ...gaSubject,
              slug: curatedKey,
              name: identity.curatedOption.name,
              nameHi: identity.curatedOption.nameHi,
              description: identity.curatedOption.description,
              colorKey: identity.curatedOption.colorKey,
              iconKey: identity.curatedOption.iconKey,
              publishedQuestionCount: totalQs,
              topicCount: matchedTopics.length,
              topics: matchedTopics,
            };
          }
        }
      }

      const resolvedTaxId = resolveTaxonomySubjectIdForStudentSubject(studentSubj);
      return (
        subjectDiscovery.find(
          (s) =>
            (resolvedTaxId && s.subjectId === resolvedTaxId) ||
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
    const byParam = studentSubjects.find(
      (ws) => ws.id === resolvedSubjectParam,
    );
    if (byParam) return byParam;
    if (!currentSubject) return null;
    return (
      studentSubjects.find(
        (ws) =>
          currentSubject.mappedStudentSubjectKeys.includes(
            ws.subjectKey.toLowerCase(),
          ) ||
          ws.name.toLowerCase() === currentSubject.name.toLowerCase() ||
          resolveTaxonomySubjectIdForStudentSubject(ws) ===
            currentSubject.subjectId,
      ) ?? null
    );
  }, [currentSubject, resolvedSubjectParam, studentSubjects]);

  const subjectsScopedParam =
    resolvedSubjectParam || linkedWorkspaceSubject?.id || '';
  const backUrl = isSubjectsFlow
    ? linkedWorkspaceSubject
      ? `/app/subjects/${encodeURIComponent(linkedWorkspaceSubject.id)}`
      : resolvedSubjectParam
        ? `/app/subjects/${encodeURIComponent(resolvedSubjectParam)}`
        : ROUTES.subjects
    : ROUTES.practice;
  const backLabel = isSubjectsFlow
    ? t('practice.discovery.backToSubject')
    : t('practice.discovery.backToArena');
  const sessionBaseUrl =
    isSubjectsFlow && subjectsScopedParam
      ? `/app/subjects/${encodeURIComponent(subjectsScopedParam)}/practice/session`
      : '/app/practice/session';
  const historyUrl = '/app/revision?tab=knockout';

  const handleStartTopicQuizImmediate = useCallback(
    async (topicId: string, subtopicId?: string) => {
      if (!currentSubject) return;
      try {
        const attempt = await startOrResumeTopicQuiz({
          topicId,
          subjectId: currentSubject.subjectId,
          subtopicId: subtopicId ?? 'all',
        });
        navigate(`${sessionBaseUrl}/${attempt.id}`);
      } catch (err) {
        notify.error(
          err instanceof Error ? err.message : t('errors.validation'),
        );
      }
    },
    [currentSubject, navigate, sessionBaseUrl, startOrResumeTopicQuiz, t],
  );

  // If a topic parameter was provided in the URL, immediately start or resume its 50-question quiz without opening Configure Practice Session
  useEffect(() => {
    if (
      currentSubject &&
      resolvedTopicParam &&
      autoLaunchedTopicRef.current !== resolvedTopicParam
    ) {
      const matchedTopic = currentSubject.topics.find(
        (top) => top.topicId === resolvedTopicParam,
      );
      if (matchedTopic) {
        autoLaunchedTopicRef.current = resolvedTopicParam;
        void handleStartTopicQuizImmediate(matchedTopic.topicId);
      }
    }
  }, [currentSubject, resolvedTopicParam, handleStartTopicQuizImmediate]);

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    setEngagementContext({
      route: location.pathname,
      sourceType: 'subject_engagement',
      subjectId: linkedWorkspaceSubject?.id ?? (resolvedSubjectParam && !resolvedSubjectParam.startsWith('sub_') ? resolvedSubjectParam : null),
      taxonomySubjectId: currentSubject?.subjectId ?? null,
      topicId: resolvedTopicParam || null,
      questionId: null,
      isLoading: isLoading && !isHydrated,
      isPostSubmitSummary: false,
    });
  }, [
    location.pathname,
    linkedWorkspaceSubject?.id,
    resolvedSubjectParam,
    currentSubject?.subjectId,
    resolvedTopicParam,
    isLoading,
    isHydrated,
    setEngagementContext,
  ]);

  useEffect(() => {
    return () => {
      flushActiveEngagementNow();
      clearEngagementContext('/app/subjects');
    };
  }, [clearEngagementContext]);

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
            to={backUrl}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft className="size-4" />
            {backLabel}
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
              onClick={() => navigate(backUrl)}
            >
              {backLabel}
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === currentSubject.colorKey) ??
    SUBJECT_COLORS[0];

  const canonicalSubjectQuestionCount =
    currentSubject.publishedQuestionCount > 0
      ? currentSubject.publishedQuestionCount
      : currentSubject.topics.length * 50;

  return (
    <PageContainer
      data-testid="practice-subject-discovery-page"
      className="flex flex-col gap-8"
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-border p-4 text-destructive"
        >
          <p>{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadPracticeArena()}
          >
            {language === 'hi' ? 'फिर प्रयास करें' : 'Retry'}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={backUrl}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>

        {isSubjectsFlow ? (
          <Link
            to={historyUrl}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <History className="size-4" />
            {t('practice.arena.historyButton')}
          </Link>
        ) : linkedWorkspaceSubject ? (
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
                    String(canonicalSubjectQuestionCount),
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
                  Easy:{' '}
                  {currentSubject.byDifficulty.easy ||
                    currentSubject.topics.length * 15}
                </Badge>
                <Badge variant="outline">
                  Medium:{' '}
                  {currentSubject.byDifficulty.medium ||
                    currentSubject.topics.length * 25}
                </Badge>
                <Badge variant="outline">
                  Hard:{' '}
                  {currentSubject.byDifficulty.hard ||
                    currentSubject.topics.length * 10}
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
            {currentSubject.topics[0] ? (
              <Button
                type="button"
                size="default"
                data-testid="practice-full-subject-button"
                leadingIcon={<Play className="size-4" />}
                onClick={() =>
                  void handleStartTopicQuizImmediate(
                    currentSubject.topics[0]!.topicId,
                  )
                }
              >
                {t('practice.discovery.startSubjectPractice')}
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Topics Hierarchy - Clicking any topic immediately starts/resumes its 50-question quiz */}
      <section className="flex flex-col gap-4">
        <SectionHeading
          title={t('practice.mode.topic_practice.title')}
          description="Select any topic below to immediately start or resume its full 50-question quiz."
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
                onClick={() => navigate(backUrl)}
              >
                {backLabel}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {currentSubject.topics.map((top) => {
              const topicQuestionCount =
                top.publishedQuestionCount > 0
                  ? top.publishedQuestionCount
                  : top.topicId.startsWith('tax_topic_') ||
                      top.topicId.startsWith('tax_top_')
                    ? 50
                    : 0;
              const hasTopQuestions = topicQuestionCount > 0;
              const easyCount =
                top.byDifficulty.easy || (hasTopQuestions ? 15 : 0);
              const medCount =
                top.byDifficulty.medium || (hasTopQuestions ? 25 : 0);
              const hardCount =
                top.byDifficulty.hard || (hasTopQuestions ? 10 : 0);

              return (
                <Card
                  key={top.topicId}
                  data-testid={`topic-discovery-card-${top.topicId}`}
                  className="flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-md"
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
                            String(topicQuestionCount),
                          )}
                        </Badge>
                      </div>

                      {hasTopQuestions ? (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <Badge variant="outline">Easy: {easyCount}</Badge>
                          <Badge variant="outline">Med: {medCount}</Badge>
                          <Badge variant="outline">Hard: {hardCount}</Badge>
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
                                  void handleStartTopicQuizImmediate(
                                    top.topicId,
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

                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                        <Sparkles className="size-3.5" />
                        50-Question Full Topic Quiz
                      </span>
                      <Button
                        type="button"
                        size="xs"
                        disabled={!hasTopQuestions}
                        data-testid={`practice-topic-btn-${top.topicId}`}
                        leadingIcon={<Play className="size-3.5" />}
                        onClick={() =>
                          void handleStartTopicQuizImmediate(top.topicId)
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
    </PageContainer>
  );
}
