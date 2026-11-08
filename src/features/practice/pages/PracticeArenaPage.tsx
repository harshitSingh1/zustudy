import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  Flame,
  Gamepad2,
  History,
  Layers,
  Play,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import {
  PracticeSetupDialog,
  PracticeSetupPanel,
} from '@/features/practice/components/PracticeSetupDialog';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { usePracticeStore } from '@/store/usePracticeStore';
import type {
  CompetitiveExamCategoryKey,
  PracticeMode,
} from '@/types/domain';

export function PracticeArenaPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isSetupRoute = location.pathname.endsWith('/setup');

  const isLoading = usePracticeStore((s) => s.isLoading);
  const isHydrated = usePracticeStore((s) => s.isHydrated);
  const overview = usePracticeStore((s) => s.overview);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const examDiscovery = usePracticeStore((s) => s.examDiscovery);
  const attempts = usePracticeStore((s) => s.attempts);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);
  const seedStarterPracticeQuestions = usePracticeStore(
    (s) => s.seedStarterPracticeQuestions,
  );
  const resetSetupConfig = usePracticeStore((s) => s.resetSetupConfig);
  const startPracticeSession = usePracticeStore((s) => s.startPracticeSession);
  const abandonAttempt = usePracticeStore((s) => s.abandonAttempt);

  const [setupDialogOpen, setSetupDialogOpen] = useState(false);
  const [selectedExamCategory, setSelectedExamCategory] = useState<
    CompetitiveExamCategoryKey | 'all'
  >('all');
  const [subjectSearchQuery, setSubjectSearchQuery] = useState('');

  useEffect(() => {
    void loadPracticeArena();
  }, [loadPracticeArena]);

  // Pre-populate setup config if query params are passed
  useEffect(() => {
    const modeParam = searchParams.get('mode') as PracticeMode | null;
    const subjectIdParam = searchParams.get('subjectId');
    const topicIdParam = searchParams.get('topicId');
    const examIdParam = searchParams.get('examId');

    if (modeParam || subjectIdParam || topicIdParam || examIdParam) {
      resetSetupConfig({
        mode: modeParam ?? 'quick_practice',
        subjectIds: subjectIdParam ? [subjectIdParam] : [],
        topicId: topicIdParam ?? 'all',
        examId: examIdParam ?? 'all',
      });
      if (!isSetupRoute && searchParams.get('openSetup') === '1') {
        setSetupDialogOpen(true);
      }
    }
  }, [searchParams, isSetupRoute, resetSetupConfig]);

  const inProgressAttempt = useMemo(
    () =>
      attempts.find(
        (a) => a.status === 'in_progress' || a.status === 'paused',
      ) ?? null,
    [attempts],
  );

  const availableExams = useMemo(
    () => examDiscovery.filter((e) => e.publishedQuestionCount > 0),
    [examDiscovery],
  );

  const availableExamCategories = useMemo(() => {
    const cats = new Set<CompetitiveExamCategoryKey>();
    for (const exam of availableExams) {
      cats.add(exam.category);
    }
    return Array.from(cats);
  }, [availableExams]);

  const filteredExams = useMemo(() => {
    if (selectedExamCategory === 'all') return availableExams;
    return availableExams.filter((e) => e.category === selectedExamCategory);
  }, [availableExams, selectedExamCategory]);

  const filteredSubjects = useMemo(() => {
    const q = subjectSearchQuery.trim().toLowerCase();
    return subjectDiscovery.filter((subj) => {
      if (!q) return true;
      const matchSubj =
        subj.name.toLowerCase().includes(q) ||
        (subj.nameHi && subj.nameHi.toLowerCase().includes(q));
      const matchTopic = subj.topics.some(
        (top) =>
          top.name.toLowerCase().includes(q) ||
          (top.nameHi && top.nameHi.toLowerCase().includes(q)),
      );
      return matchSubj || matchTopic;
    });
  }, [subjectDiscovery, subjectSearchQuery]);

  const recentAttempts = useMemo(() => attempts.slice(0, 5), [attempts]);

  async function handleSeedStarterQuestions() {
    try {
      const added = await seedStarterPracticeQuestions();
      notify.success(
        t('practice.arena.starterLoadedToast').replace(
          '{count}',
          String(added || 24),
        ),
      );
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  function handleOpenSetupWithMode(
    mode: PracticeMode,
    overrides?: {
      subjectIds?: string[];
      topicId?: string;
      examId?: string;
      title?: string;
    },
  ) {
    resetSetupConfig({
      mode,
      subjectIds: overrides?.subjectIds ?? [],
      topicId: overrides?.topicId ?? 'all',
      examId: overrides?.examId ?? 'all',
      title: overrides?.title,
    });
    setSetupDialogOpen(true);
  }

  async function handleQuickStartWeakArea(
    subjectId: string,
    topicId?: string,
    topicName?: string,
  ) {
    try {
      const attempt = await startPracticeSession({
        mode: 'weak_area_practice',
        title: topicName
          ? `Weak-Area Drill: ${topicName}`
          : 'Weak-Area Practice',
        subjectIds: [subjectId],
        topicId: topicId ?? 'all',
        difficulty: 'mixed',
        requestedQuestionCount: 5,
        timingMode: 'untimed',
        feedbackMode: 'immediate',
      });
      navigate(`/app/practice/session/${attempt.id}`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : t('errors.validation'),
      );
    }
  }

  if (isLoading && !isHydrated) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      </PageContainer>
    );
  }

  if (isSetupRoute) {
    return (
      <PageContainer
        data-testid="practice-setup-page"
        className="flex flex-col gap-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-foreground">
              {t('practice.setup.title')}
            </h1>
            <p className="text-sm text-foreground-soft">
              {t('practice.setup.subtitle')}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.practice)}
          >
            {t('practice.discovery.backToArena')}
          </Button>
        </div>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <PracticeSetupPanel
              onLaunchSuccess={(attemptId) =>
                navigate(`/app/practice/session/${attemptId}`)
              }
              onCancel={() => navigate(ROUTES.practice)}
            />
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      data-testid="practice-arena-page"
      className="flex flex-col gap-8"
    >
      {/* A. Hero Section */}
      <Card
        data-testid="practice-arena-hero"
        className="overflow-hidden border-primary/25 bg-gradient-to-br from-surface via-surface to-primary/5"
      >
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Gamepad2 className="size-5" />
                </span>
                <Badge variant="primary">ZUSTUDY Practice Engine</Badge>
              </div>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {t('practice.arena.title')}
              </h1>
              <p className="max-w-2xl text-sm text-foreground-soft">
                {t('practice.arena.subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                size="default"
                data-testid="hero-start-practicing-button"
                leadingIcon={<Play className="size-4" />}
                disabled={overview.totalPublishedQuestions === 0}
                onClick={() => handleOpenSetupWithMode('quick_practice')}
              >
                {t('practice.arena.startPracticing')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="default"
                data-testid="hero-configure-session-button"
                leadingIcon={<SlidersHorizontal className="size-4" />}
                onClick={() => navigate('/app/practice/setup')}
              >
                {t('practice.arena.configureSession')}
              </Button>
              <Link
                to="/app/practice/history"
                data-testid="hero-practice-history-link"
                className={buttonVariants({ variant: 'outline', size: 'default' })}
              >
                <History className="size-4" />
                {t('practice.arena.historyButton')}
              </Link>
              <Link
                to={ROUTES.adminQuestionBank}
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <Database className="size-4" />
                {t('practice.arena.openAdminBank')}
              </Link>
            </div>
          </div>

          {/* Real Repository KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/70 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.availableQuestions')}
              </span>
              <span
                data-testid="practice-stat-published-questions"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.totalPublishedQuestions}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/70 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.availableSubjects')}
              </span>
              <span
                data-testid="practice-stat-available-subjects"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.availableSubjectsCount}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/70 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.availableExams')}
              </span>
              <span
                data-testid="practice-stat-available-exams"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.availableExamsCount}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/70 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.questionsAttempted')}
              </span>
              <span
                data-testid="practice-stat-questions-attempted"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.uniqueQuestionsAttempted}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/70 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.overallAccuracy')}
              </span>
              <span
                data-testid="practice-stat-overall-accuracy"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.overallAccuracyPercentage !== null
                  ? `${overview.overallAccuracyPercentage}%`
                  : '—'}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/70 p-3.5">
              <span className="text-xs text-foreground-subtle">
                {t('practice.stats.completedQuizzes')}
              </span>
              <span
                data-testid="practice-stat-completed-quizzes"
                className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
              >
                {overview.completedAttemptsCount}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Unfinished Attempt Banner */}
      {inProgressAttempt ? (
        <Card
          data-testid="practice-active-attempt-banner"
          className="border-primary/40 bg-primary/5"
        >
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Clock className="size-5" />
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('practice.activeBanner.title')}
                </h2>
                <p className="text-xs text-foreground-soft">
                  {t('practice.activeBanner.subtitle')
                    .replace('{title}', inProgressAttempt.config.title)
                    .replace(
                      '{answered}',
                      String(
                        Object.values(inProgressAttempt.itemStates).filter(
                          (item) => item.response !== null,
                        ).length,
                      ),
                    )
                    .replace(
                      '{total}',
                      String(inProgressAttempt.questionSnapshots.length),
                    )
                    .replace('{status}', inProgressAttempt.status)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                data-testid="resume-active-attempt-button"
                onClick={() =>
                  navigate(`/app/practice/session/${inProgressAttempt.id}`)
                }
              >
                {t('practice.activeBanner.resume')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                data-testid="abandon-active-attempt-button"
                onClick={() => void abandonAttempt(inProgressAttempt.id)}
              >
                {t('practice.activeBanner.abandon')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Honest Empty State if Question Bank has 0 Published Questions */}
      {overview.totalPublishedQuestions === 0 ? (
        <div data-testid="practice-empty-no-published">
          <EmptyState
            icon={<BookOpen className="size-6" />}
            title={t('practice.discovery.noPublishedTitle')}
            description={t('practice.discovery.noPublishedDesc')}
            primaryAction={
              <Button
                type="button"
                size="sm"
                data-testid="practice-seed-starter-button"
                leadingIcon={<Sparkles className="size-4" />}
                onClick={() => void handleSeedStarterQuestions()}
              >
                {t('practice.arena.loadStarterQuestions')}
              </Button>
            }
            secondaryAction={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(ROUTES.adminQuestionBank)}
              >
                {t('practice.arena.openAdminBank')}
              </Button>
            }
          />
        </div>
      ) : null}

      {/* B. Practice Modes Section */}
      <section
        aria-label={t('practice.modes.sectionTitle')}
        data-testid="practice-modes-section"
        className="flex flex-col gap-4"
      >
        <SectionHeading
          title={t('practice.modes.sectionTitle')}
          description={t('practice.modes.sectionSubtitle')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Quick Practice */}
          <Card className="flex flex-col justify-between transition-colors hover:border-primary/40">
            <CardContent className="flex flex-col justify-between gap-4 p-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Flame className="size-5" />
                  </span>
                  <Badge variant="outline">5–15 Qs · Instant Feedback</Badge>
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('practice.mode.quick_practice.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('practice.mode.quick_practice.desc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={overview.totalPublishedQuestions === 0}
                data-testid="mode-card-quick-practice-btn"
                onClick={() => handleOpenSetupWithMode('quick_practice')}
              >
                {t('practice.mode.quick_practice.cta')}
              </Button>
            </CardContent>
          </Card>

          {/* 2. Topic-Wise Practice */}
          <Card className="flex flex-col justify-between transition-colors hover:border-primary/40">
            <CardContent className="flex flex-col justify-between gap-4 p-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary/15 text-secondary">
                    <Layers className="size-5" />
                  </span>
                  <Badge variant="outline">Syllabus Focused</Badge>
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('practice.mode.topic_practice.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('practice.mode.topic_practice.desc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={overview.totalPublishedQuestions === 0}
                data-testid="mode-card-topic-practice-btn"
                onClick={() => handleOpenSetupWithMode('topic_practice')}
              >
                {t('practice.mode.topic_practice.cta')}
              </Button>
            </CardContent>
          </Card>

          {/* 3. Exam-Wise Practice */}
          <Card className="flex flex-col justify-between transition-colors hover:border-primary/40">
            <CardContent className="flex flex-col justify-between gap-4 p-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-accent-mint/15 text-accent-mint">
                    <Award className="size-5" />
                  </span>
                  <Badge variant="outline">
                    {overview.availableExamsCount} Exams
                  </Badge>
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('practice.mode.exam_practice.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('practice.mode.exam_practice.desc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={overview.totalPublishedQuestions === 0}
                data-testid="mode-card-exam-practice-btn"
                onClick={() => handleOpenSetupWithMode('exam_practice')}
              >
                {t('practice.mode.exam_practice.cta')}
              </Button>
            </CardContent>
          </Card>

          {/* 4. Timed Quiz */}
          <Card className="flex flex-col justify-between transition-colors hover:border-primary/40">
            <CardContent className="flex flex-col justify-between gap-4 p-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-warning/15 text-warning">
                    <Timer className="size-5" />
                  </span>
                  <Badge variant="outline">Countdown · Exam Rules</Badge>
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('practice.mode.timed_quiz.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('practice.mode.timed_quiz.desc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={overview.totalPublishedQuestions === 0}
                data-testid="mode-card-timed-quiz-btn"
                onClick={() => handleOpenSetupWithMode('timed_quiz')}
              >
                {t('practice.mode.timed_quiz.cta')}
              </Button>
            </CardContent>
          </Card>

          {/* 5. Mixed Practice */}
          <Card className="flex flex-col justify-between transition-colors hover:border-primary/40">
            <CardContent className="flex flex-col justify-between gap-4 p-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Shuffle className="size-5" />
                  </span>
                  <Badge variant="outline">Multi-Subject Balance</Badge>
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('practice.mode.mixed_practice.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('practice.mode.mixed_practice.desc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={overview.totalPublishedQuestions === 0}
                data-testid="mode-card-mixed-practice-btn"
                onClick={() => handleOpenSetupWithMode('mixed_practice')}
              >
                {t('practice.mode.mixed_practice.cta')}
              </Button>
            </CardContent>
          </Card>

          {/* 6. Weak-Area Practice (Shown only when sufficient attempt history exists) */}
          {overview.hasSufficientHistoryForWeakAreas ? (
            <Card
              data-testid="weak-area-practice-card"
              className="flex flex-col justify-between border-warning/40 bg-warning/5"
            >
              <CardContent className="flex flex-col justify-between gap-4 p-5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-warning/20 text-warning">
                      <Target className="size-5" />
                    </span>
                    <Badge variant="warning">
                      {overview.weakAreas.length} Focus Topic(s)
                    </Badge>
                  </div>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    {t('practice.mode.weak_area_practice.title')}
                  </h3>
                  <p className="text-xs text-foreground-soft">
                    {t('practice.mode.weak_area_practice.desc')}
                  </p>
                  <div className="mt-1 flex flex-col gap-1.5">
                    {overview.weakAreas.slice(0, 2).map((wa) => (
                      <div
                        key={wa.id}
                        className="flex items-center justify-between rounded-lg border border-border bg-background/80 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="truncate font-semibold text-foreground">
                          {wa.topicName || wa.subjectName} (
                          {wa.accuracyPercentage}%)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickStartWeakArea(
                              wa.subjectId,
                              wa.topicId,
                              wa.topicName,
                            )
                          }
                          className="font-bold text-primary hover:underline"
                        >
                          Practice
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  data-testid="mode-card-weak-area-btn"
                  onClick={() => {
                    const topWeak = overview.weakAreas[0];
                    handleOpenSetupWithMode('weak_area_practice', {
                      subjectIds: topWeak ? [topWeak.subjectId] : [],
                      topicId: topWeak?.topicId ?? 'all',
                      title: topWeak?.topicName
                        ? `Weak-Area Drill: ${topWeak.topicName}`
                        : undefined,
                    });
                  }}
                >
                  {t('practice.mode.weak_area_practice.cta')}
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </section>

      {/* 3.A Competitive Exam Discovery (Only categories and exams with published questions) */}
      {availableExams.length > 0 ? (
        <section
          aria-label={t('practice.discovery.examsTitle')}
          data-testid="practice-exam-discovery-section"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeading
              title={t('practice.discovery.examsTitle')}
              description={t('practice.discovery.examsSubtitle')}
            />

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedExamCategory('all')}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                  selectedExamCategory === 'all'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground-soft',
                )}
              >
                {t('practice.discovery.allCategories')}
              </button>
              {availableExamCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  data-testid={`exam-cat-filter-${cat}`}
                  onClick={() => setSelectedExamCategory(cat)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                    selectedExamCategory === cat
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground-soft',
                  )}
                >
                  {t(
                    `practice.discovery.category.${cat}` as Parameters<
                      typeof t
                    >[0],
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredExams.map((exam) => (
              <Card
                key={exam.examId}
                data-testid={`exam-discovery-card-${exam.examId}`}
                className="flex flex-col justify-between"
              >
                <CardContent className="flex flex-col justify-between gap-4 p-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">
                        {t(
                          `practice.discovery.category.${exam.category}` as Parameters<
                            typeof t
                          >[0],
                        )}
                      </Badge>
                      <Badge variant="primary">
                        {t('practice.discovery.questionsCount').replace(
                          '{count}',
                          String(exam.publishedQuestionCount),
                        )}
                      </Badge>
                    </div>
                    <h3 className="font-heading text-base font-bold text-foreground">
                      {language === 'hi' && exam.nameHi
                        ? exam.nameHi
                        : exam.name}
                    </h3>
                    {exam.description ? (
                      <p className="line-clamp-2 text-xs text-foreground-soft">
                        {exam.description}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-1 pt-1">
                      {exam.availableSubjects.slice(0, 3).map((s) => (
                        <Badge
                          key={s.subjectId}
                          variant="default"
                          className="text-[10px]"
                        >
                          {language === 'hi' && s.nameHi ? s.nameHi : s.name} (
                          {s.questionCount})
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="text-[11px] text-foreground-subtle numeric-tabular">
                      {exam.accuracyPercentage !== null
                        ? t('practice.discovery.accuracyLabel').replace(
                            '{pct}',
                            String(exam.accuracyPercentage),
                          )
                        : t('practice.discovery.attemptedLabel').replace(
                            '{count}',
                            String(exam.attemptedCount),
                          )}
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      data-testid={`practice-exam-btn-${exam.examId}`}
                      onClick={() =>
                        handleOpenSetupWithMode('exam_practice', {
                          examId: exam.examId,
                          title: `${exam.name} Practice`,
                        })
                      }
                    >
                      {t('practice.discovery.practiceExam')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* 3.B Subject & Topic Discovery */}
      <section
        aria-label={t('practice.discovery.subjectsTitle')}
        data-testid="practice-subject-discovery-section"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading
            title={t('practice.discovery.subjectsTitle')}
            description={t('practice.discovery.subjectsSubtitle')}
          />

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
            <Input
              value={subjectSearchQuery}
              onChange={(e) => setSubjectSearchQuery(e.target.value)}
              placeholder={t('practice.discovery.searchPlaceholder')}
              data-testid="practice-subject-search-input"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSubjects.map((subj) => {
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === subj.colorKey) ??
              SUBJECT_COLORS[0];
            const hasQuestions = subj.publishedQuestionCount > 0;

            return (
              <Card
                key={subj.subjectId}
                data-testid={`subject-discovery-card-${subj.subjectId}`}
                className="flex flex-col justify-between"
              >
                <CardContent className="flex flex-col justify-between gap-4 p-5">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon
                            iconKey={subj.iconKey}
                            className="size-5"
                          />
                        </span>
                        <div>
                          <h3 className="font-heading text-base font-bold text-foreground">
                            {language === 'hi' && subj.nameHi
                              ? subj.nameHi
                              : subj.name}
                          </h3>
                          <p className="text-xs text-foreground-soft">
                            {t('practice.discovery.questionsCount').replace(
                              '{count}',
                              String(subj.publishedQuestionCount),
                            )}{' '}
                            ·{' '}
                            {t('practice.discovery.topicsCount').replace(
                              '{count}',
                              String(subj.topicCount),
                            )}
                          </p>
                        </div>
                      </div>

                      {subj.accuracyPercentage !== null ? (
                        <Badge variant="success">
                          {t('practice.discovery.accuracyLabel').replace(
                            '{pct}',
                            String(subj.accuracyPercentage),
                          )}
                        </Badge>
                      ) : null}
                    </div>

                    {/* Difficulty Distribution */}
                    {hasQuestions ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <Badge variant="outline">
                          Easy: {subj.byDifficulty.easy}
                        </Badge>
                        <Badge variant="outline">
                          Med: {subj.byDifficulty.medium}
                        </Badge>
                        <Badge variant="outline">
                          Hard: {subj.byDifficulty.hard}
                        </Badge>
                        {subj.attemptedQuestionCount > 0 ? (
                          <Badge variant="primary">
                            {t('practice.discovery.attemptedLabel').replace(
                              '{count}',
                              String(subj.attemptedQuestionCount),
                            )}
                          </Badge>
                        ) : null}
                      </div>
                    ) : (
                      <p className="rounded-lg border border-border bg-background/50 p-2 text-xs text-foreground-subtle">
                        {t('practice.discovery.emptySubjectDesc')}
                      </p>
                    )}

                    {/* Preview Top Topics */}
                    {subj.topics.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {subj.topics.slice(0, 3).map((top) => (
                          <button
                            key={top.topicId}
                            type="button"
                            disabled={top.publishedQuestionCount === 0}
                            onClick={() =>
                              handleOpenSetupWithMode('topic_practice', {
                                subjectIds: [subj.subjectId],
                                topicId: top.topicId,
                                title: `${subj.name}: ${top.name}`,
                              })
                            }
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground-soft hover:border-primary hover:text-primary disabled:opacity-50"
                          >
                            {language === 'hi' && top.nameHi
                              ? top.nameHi
                              : top.name}{' '}
                            ({top.publishedQuestionCount})
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Link
                      to={`/app/practice/subject/${subj.subjectId}`}
                      data-testid={`explore-subject-topics-${subj.subjectId}`}
                      className={buttonVariants({
                        variant: 'ghost',
                        size: 'xs',
                      })}
                    >
                      <Compass className="size-3.5" />
                      {t('practice.discovery.exploreTopics')}
                    </Link>

                    <Button
                      type="button"
                      size="xs"
                      disabled={!hasQuestions}
                      data-testid={`practice-subject-btn-${subj.subjectId}`}
                      onClick={() =>
                        handleOpenSetupWithMode('quick_practice', {
                          subjectIds: [subj.subjectId],
                          title: `${subj.name} Practice`,
                        })
                      }
                    >
                      {t('practice.discovery.startSubjectPractice')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 2.C Recent Practice Activity */}
      <section
        aria-label={t('practice.history.title')}
        data-testid="practice-recent-activity-section"
        className="flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <SectionHeading
            title={t('practice.history.title')}
            description={t('practice.history.subtitle')}
          />
          <Link
            to="/app/practice/history"
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            {t('practice.arena.historyButton')}
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {recentAttempts.length === 0 ? (
          <Card data-testid="practice-recent-empty">
            <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <TrendingUp className="size-6 text-foreground-subtle" />
              <p className="font-heading text-sm font-bold text-foreground">
                {t('practice.history.emptyTitle')}
              </p>
              <p className="max-w-md text-xs text-foreground-soft">
                {t('practice.history.emptyDesc')}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {recentAttempts.map((att) => {
              const isDone =
                att.status === 'completed' || att.status === 'expired';
              const summary = att.scoreSummary;

              return (
                <Card
                  key={att.id}
                  data-testid={`recent-attempt-row-${att.id}`}
                >
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-sm font-bold text-foreground">
                          {att.config.title}
                        </span>
                        <Badge
                          variant={
                            att.status === 'completed'
                              ? 'success'
                              : att.status === 'expired'
                                ? 'warning'
                                : 'primary'
                          }
                        >
                          {att.status}
                        </Badge>
                        {summary?.isProvisionalScore ? (
                          <Badge variant="outline">
                            {t('practice.results.provisionalBadge')}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
                        <span>{att.startedAt.slice(0, 10)}</span>
                        <span>·</span>
                        <span>
                          {att.questionSnapshots.length} Qs
                        </span>
                        {summary ? (
                          <>
                            <span>·</span>
                            <span>
                              Score: {summary.netScore}/
                              {summary.totalPossibleMarks}
                            </span>
                            <span>·</span>
                            <span>Accuracy: {summary.accuracyPercentage}%</span>
                            <span>·</span>
                            <span>
                              {formatDuration(
                                Math.max(1000, summary.totalTimeTakenMs),
                              )}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isDone ? (
                        <Link
                          to={`/app/practice/results/${att.id}`}
                          data-testid={`view-attempt-result-${att.id}`}
                          className={buttonVariants({
                            variant: 'outline',
                            size: 'xs',
                          })}
                        >
                          <CheckCircle2 className="size-3.5" />
                          {t('practice.history.viewReport')}
                        </Link>
                      ) : att.status === 'in_progress' ||
                        att.status === 'paused' ? (
                        <Button
                          type="button"
                          size="xs"
                          onClick={() =>
                            navigate(`/app/practice/session/${att.id}`)
                          }
                        >
                          {t('practice.history.resumeAttempt')}
                        </Button>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Setup Dialog */}
      <PracticeSetupDialog
        open={setupDialogOpen}
        onOpenChange={setSetupDialogOpen}
        onLaunchSuccess={(attemptId) =>
          navigate(`/app/practice/session/${attemptId}`)
        }
      />
    </PageContainer>
  );
}
