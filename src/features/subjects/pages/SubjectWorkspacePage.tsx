import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Flame,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  resolveSubjectVisualTheme,
  SubjectHeroIllustration,
} from '@/features/subjects/components/SubjectHeroVisual';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import { buildOriginalSampleQuestions } from '@/services/questionBank/sampleQuestionBank';
import {
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { CORE_SUBJECT_TEMPLATES } from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  QuestionRecord,
  SubjectRecord,
  SubjectWithMetrics,
  TopicStatus,
} from '@/types/domain';
import type {
  TaxonomyTopicRecord,
  TopicLearningContent,
} from '@/types/questionTaxonomy';

type TopicLearningTab = 'learn' | 'tricks' | 'practice';
type TopicExplorerFilter = 'all' | 'not_started' | 'in_progress' | 'completed';
type TopicMasteryBadgeState =
  | 'not_started'
  | 'learning'
  | 'practised'
  | 'needs_revision'
  | 'mastered';

interface UnifiedStudioTopic {
  id: string;
  taxonomyTopicId: string | null;
  studentTopicId: string | null;
  name: string;
  nameHi?: string;
  chapterName: string;
  chapterNameHi?: string;
  status: TopicStatus;
  masteryState: TopicMasteryBadgeState;
  learningContent: TopicLearningContent;
  questionCount: number;
}

function slugifyChapter(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'general'
  );
}

function buildFallbackLearningContent(
  topicName: string,
  subjectName: string,
  description?: string,
): TopicLearningContent {
  return {
    status: 'published',
    introduction:
      description?.trim() ||
      `${topicName} is an essential competitive examination topic under ${subjectName}. Master its core definitions, standard relations, and high-speed elimination techniques before attempting timed 4-option MCQs.`,
    coreConcepts: [
      `Understand the foundational definitions and standard representations of ${topicName}.`,
      `Identify direct vs multi-statement question patterns asked in SSC, Banking, Railway, and UPSC Prelims.`,
      `Apply dimensional, unit-digit, or logical boundary checks to verify answers rapidly.`,
    ],
    formulas: [
      {
        id: 'f1',
        title: `Core Relation — ${topicName}`,
        expression: `Standard Parameter = (Base Value × Rate Factor) / Reference Unit`,
        note: `Always normalize units before substituting values in ${topicName}.`,
      },
    ],
    shortcutsAndTricks: [
      {
        id: 's1',
        title: 'Option Elimination Strategy',
        rule: `Eliminate extreme or dimensionally inconsistent options first among (A), (B), (C), and (D) to boost accuracy under 30 seconds.`,
        category: 'shortcut',
      },
      {
        id: 's2',
        title: 'High-Frequency Exam Trap Alert',
        rule: `Read qualifiers like "NOT", "ONLY", "INCORRECT", or unit conversions carefully before locking your option.`,
        category: 'trap',
      },
    ],
    commonMistakes: [
      `Skipping unit or sign verification when two options differ only by a power of 10 or sign.`,
      `Misreading statement-based or assertion-reason combinations under time pressure.`,
    ],
    importantFacts: [
      `Frequently tested in Tier-1 and Prelims objective papers.`,
      `Combine concept revision with immediate 4-option MCQ practice to lock in retention.`,
    ],
    solvedExamples: [
      {
        id: 'ex1',
        question: `How should you approach a standard competitive exam MCQ on ${topicName}?`,
        solution: `Step 1: Identify the given parameters and the exact quantity or statement asked.\nStep 2: Apply the core formula or rule for ${topicName} and simplify ratios first.\nStep 3: Match with options (A), (B), (C), (D) and verify no boundary trap is violated.`,
      },
    ],
    version: 1,
    updatedAt: '2026-11-11T00:00:00.000Z',
  };
}

function resolveTaxonomySubjectIdForStudentSubject(
  subject: SubjectRecord,
): string | null {
  const keyLower = subject.subjectKey.trim().toLowerCase();
  const nameLower = subject.name.trim().toLowerCase();

  const allTaxonomySubjects = STARTER_TAXONOMY_SUBJECTS;
  const directMatch = allTaxonomySubjects.find(
    (ts) =>
      ts.id.toLowerCase() === keyLower ||
      ts.slug.toLowerCase() === keyLower ||
      ts.name.toLowerCase() === nameLower ||
      ts.mappedStudentSubjectKeys.some((k) => k.toLowerCase() === keyLower),
  );
  if (directMatch) return directMatch.id;

  if (
    nameLower.includes('speed math') ||
    keyLower.includes('speed_maths')
  ) {
    return 'tax_subj_speed_maths';
  }
  if (
    nameLower.includes('professional') ||
    keyLower.includes('professional')
  ) {
    return 'tax_subj_professional_knowledge';
  }
  if (
    nameLower.includes('quant') ||
    nameLower.includes('math') ||
    nameLower.includes('arithmetic')
  ) {
    return 'tax_subj_mathematics';
  }
  if (
    nameLower.includes('reason') ||
    nameLower.includes('intelligence') ||
    nameLower.includes('logic')
  ) {
    return 'tax_subj_reasoning';
  }
  if (nameLower.includes('english') || nameLower.includes('verbal')) {
    return 'tax_subj_english';
  }
  if (nameLower.includes('hindi')) {
    return 'tax_subj_hindi';
  }
  if (nameLower.includes('computer') || nameLower.includes('data structure')) {
    return 'tax_subj_computer';
  }
  if (
    nameLower.includes('awareness') ||
    nameLower.includes('polity') ||
    nameLower.includes('history') ||
    nameLower.includes('geography') ||
    nameLower.includes('econom') ||
    nameLower.includes('gk')
  ) {
    return 'tax_subj_general_awareness';
  }
  if (
    nameLower.includes('physic') ||
    nameLower.includes('chemis') ||
    nameLower.includes('biolog') ||
    nameLower.includes('science') ||
    nameLower.includes('electrodynamic')
  ) {
    return 'tax_subj_science';
  }

  return null;
}

export function SubjectWorkspacePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { subjectId } = useParams<{ subjectId: string }>();

  const interfaceLanguage = usePreferenceStore(
    (s) => s.preference.interfaceLanguage,
  );

  const status = useSubjectStore((s) => s.status);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);
  const saveSubject = useSubjectStore((s) => s.saveSubject);
  const saveTopic = useSubjectStore((s) => s.saveTopic);
  const updateTopicStatus = useSubjectStore((s) => s.updateTopicStatus);

  const qbIsHydrated = useQuestionBankStore((s) => s.isHydrated);
  const loadQuestionBank = useQuestionBankStore((s) => s.loadQuestionBank);
  const allQuestions = useQuestionBankStore((s) => s.questions);
  const qbTaxonomy = useQuestionBankStore((s) => s.taxonomy);

  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);
  const practiceQuestions = usePracticeStore((s) => s.questions);
  const topicMasteryList = useRevisionStore((s) => s.topicMastery);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TopicExplorerFilter>('all');
  const [collapsedChapters, setCollapsedChapters] = useState<
    Record<string, boolean>
  >({});
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TopicLearningTab>('learn');

  // Inline 4-option MCQ quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [sessionStats, setSessionStats] = useState<{
    attempted: number;
    correct: number;
  }>({ attempted: 0, correct: 0 });

  useEffect(() => {
    void loadSubjects();
    void loadPracticeArena();
    if (!qbIsHydrated) {
      void loadQuestionBank();
    }
  }, [loadSubjects, loadPracticeArena, qbIsHydrated, loadQuestionBank]);

  const decodedSubjectId = subjectId ? decodeURIComponent(subjectId).trim() : '';
  const decodedLower = decodedSubjectId.toLowerCase();

  // 1. Comprehensive search across loaded subjectsWithMetrics
  const loadedItem = useMemo(() => {
    if (!decodedSubjectId || subjectsWithMetrics.length === 0) return null;

    // A. Exact ID match (e.g. 'sub_quant', 'subj-quant-card')
    const exactMatch = subjectsWithMetrics.find(
      (item) => item.subject.id === decodedSubjectId,
    );
    if (exactMatch) return exactMatch;

    // B. Case-insensitive ID match
    const caseIdMatch = subjectsWithMetrics.find(
      (item) => item.subject.id.toLowerCase() === decodedLower,
    );
    if (caseIdMatch) return caseIdMatch;

    // C. Subject key match (e.g. 'quantitative_aptitude', 'verbal_reasoning')
    const keyMatch = subjectsWithMetrics.find(
      (item) => item.subject.subjectKey?.toLowerCase() === decodedLower,
    );
    if (keyMatch) return keyMatch;

    // D. Subject name match (exact or case-insensitive, e.g. 'Quantitative Aptitude')
    const nameMatch = subjectsWithMetrics.find(
      (item) => item.subject.name.trim().toLowerCase() === decodedLower,
    );
    if (nameMatch) return nameMatch;

    // E. Slugified name/key match (e.g. 'quantitative-aptitude', 'speed_maths')
    const normalizedInputSlug = decodedLower.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const slugMatch = subjectsWithMetrics.find((item) => {
      const sKey = (item.subject.subjectKey || '').toLowerCase();
      const sNameSlug = item.subject.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      return sKey === normalizedInputSlug || sNameSlug === normalizedInputSlug;
    });
    if (slugMatch) return slugMatch;

    // F. Direct starter taxonomy ID match (e.g. 'tax_subj_mathematics')
    const taxMatch = subjectsWithMetrics.find((item) => {
      const tid = resolveTaxonomySubjectIdForStudentSubject(item.subject);
      return tid?.toLowerCase() === decodedLower;
    });
    if (taxMatch) return taxMatch;

    // G. Starter taxonomy mapped student subject keys (e.g. 'sub_quant', 'sub_verbal_reasoning')
    const starterTaxMatch = STARTER_TAXONOMY_SUBJECTS.find((ts) =>
      ts.id.toLowerCase() === decodedLower ||
      ts.slug.toLowerCase() === decodedLower ||
      ts.mappedStudentSubjectKeys.some((k) => k.toLowerCase() === decodedLower),
    );
    if (starterTaxMatch) {
      const matchedByTax = subjectsWithMetrics.find((item) => {
        const tid = resolveTaxonomySubjectIdForStudentSubject(item.subject);
        return tid === starterTaxMatch.id;
      });
      if (matchedByTax) return matchedByTax;
    }

    // H. Substring name match
    const partialMatch = subjectsWithMetrics.find((item) => {
      const nameL = item.subject.name.toLowerCase();
      return nameL.includes(decodedLower) || decodedLower.includes(nameL);
    });
    if (partialMatch) return partialMatch;

    return null;
  }, [decodedSubjectId, decodedLower, subjectsWithMetrics]);

  // 2. Synthetic fallback item from onboarding profile, core templates, or starter taxonomy
  const fallbackItem = useMemo<SubjectWithMetrics | null>(() => {
    if (loadedItem || !decodedSubjectId) return null;

    const onboardingProfile = useOnboardingStore.getState().profile;
    const fromOnboarding = (onboardingProfile.subjects || []).find(
      (s) =>
        s.id === decodedSubjectId ||
        s.id.toLowerCase() === decodedLower ||
        s.subjectKey?.toLowerCase() === decodedLower ||
        s.name.trim().toLowerCase() === decodedLower,
    );

    const fromCore = CORE_SUBJECT_TEMPLATES.find(
      (tpl) =>
        tpl.id === decodedSubjectId ||
        tpl.id.toLowerCase() === decodedLower ||
        tpl.subjectKey.toLowerCase() === decodedLower ||
        tpl.name.trim().toLowerCase() === decodedLower,
    );

    const fromTaxonomy = STARTER_TAXONOMY_SUBJECTS.find(
      (ts) =>
        ts.id.toLowerCase() === decodedLower ||
        ts.slug.toLowerCase() === decodedLower ||
        ts.name.trim().toLowerCase() === decodedLower ||
        ts.mappedStudentSubjectKeys.some((k) => k.toLowerCase() === decodedLower),
    );

    if (!fromOnboarding && !fromCore && !fromTaxonomy) return null;

    const subjectRecord: SubjectRecord = {
      id: fromOnboarding?.id || fromCore?.id || fromTaxonomy?.id || decodedSubjectId,
      userId: DEMO_USER_ID,
      subjectKey: fromOnboarding?.subjectKey || fromCore?.subjectKey || fromTaxonomy?.slug || decodedLower,
      name: fromOnboarding?.name || fromCore?.name || fromTaxonomy?.name || decodedSubjectId,
      description: fromOnboarding?.description || fromCore?.description || fromTaxonomy?.description,
      category: fromOnboarding?.category || 'competitive',
      iconKey: fromOnboarding?.iconKey || fromCore?.iconKey || 'book-open',
      colorKey: fromOnboarding?.colorKey || fromCore?.colorKey || 'sky',
      priority: fromOnboarding?.priority || fromCore?.priority || 'high',
      difficulty: fromOnboarding?.difficulty || fromCore?.difficulty || 'medium',
      dailyTargetMinutes: fromOnboarding?.dailyTargetMinutes || fromCore?.dailyTargetMinutes || 45,
      examIds: fromOnboarding?.examIds || [],
      isActive: true,
      isCustom: false,
      displayOrder: 0,
      source: 'user',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return {
      subject: subjectRecord,
      topics: [],
      topicProgress: {
        totalTopics: 0,
        completedTopics: 0,
        inProgressTopics: 0,
        notStartedTopics: 0,
        needsRevisionTopics: 0,
        completionPercentage: 0,
        totalEstimatedMinutes: 0,
      },
      plannedMinutesToday: 0,
      timerMinutesToday: 0,
      manualMinutesToday: 0,
      actualMinutesToday: 0,
      totalTimerMinutes: 0,
      totalManualMinutes: 0,
      totalActualMinutes: 0,
      dailyCompletionPercentage: 0,
      storyProgressPercentage: 0,
      hasRecordedActivity: false,
      recentSessions: [],
    };
  }, [loadedItem, decodedSubjectId, decodedLower]);

  const currentItem = loadedItem || fallbackItem;

  useEffect(() => {
    if (fallbackItem && !loadedItem) {
      void saveSubject(fallbackItem.subject);
    }
  }, [fallbackItem, loadedItem, saveSubject]);

  const resolvedTaxonomySubjectId = useMemo(() => {
    if (!currentItem) return null;
    return resolveTaxonomySubjectIdForStudentSubject(currentItem.subject);
  }, [currentItem]);

  const publishedPracticeQuestions = useMemo(() => {
    const fromQb = getPublishedQuestionsForPractice(allQuestions);
    if (fromQb.length > 0) return fromQb;
    const fromPractice = getPublishedQuestionsForPractice(practiceQuestions);
    if (fromPractice.length > 0) return fromPractice;
    return buildOriginalSampleQuestions('published');
  }, [allQuestions, practiceQuestions]);

  // Merge central taxonomy topics for this subject with any student TopicRecord statuses
  const studioTopics = useMemo<UnifiedStudioTopic[]>(() => {
    if (!currentItem) return [];
    const { subject, topics: studentTopics } = currentItem;

    const sourceTaxonomyTopics: TaxonomyTopicRecord[] = resolvedTaxonomySubjectId
      ? (qbTaxonomy.topics.length > 0
          ? qbTaxonomy.topics
          : STARTER_TAXONOMY_TOPICS
        ).filter(
          (top) =>
            top.subjectId === resolvedTaxonomySubjectId &&
            top.parentTopicId === null &&
            top.isActive &&
            !top.isArchived &&
            top.learningContent?.status !== 'archived' &&
            top.learningContent?.status !== 'draft',
        )
      : [];

    const studentTopicByNormalizedName = new Map(
      studentTopics.map((st) => {
        const cleanName = st.name.includes(':')
          ? st.name.split(':').slice(1).join(':').trim().toLowerCase()
          : st.name.trim().toLowerCase();
        return [cleanName, st];
      }),
    );

    const masteryByTopicId = new Map(
      (topicMasteryList ?? []).map((tm) => [tm.topicId, tm]),
    );

    const unified: UnifiedStudioTopic[] = [];
    const matchedStudentTopicIds = new Set<string>();

    for (const taxTopic of sourceTaxonomyTopics) {
      const normalizedTaxName = taxTopic.name.trim().toLowerCase();
      const matchedStudentTopic =
        studentTopicByNormalizedName.get(normalizedTaxName) ??
        studentTopics.find(
          (st) => st.name.trim().toLowerCase() === normalizedTaxName,
        ) ??
        null;

      if (matchedStudentTopic) {
        matchedStudentTopicIds.add(matchedStudentTopic.id);
      }

      const tm = masteryByTopicId.get(taxTopic.id);
      const qCount = publishedPracticeQuestions.filter(
        (q) => q.topicId === taxTopic.id || q.subtopicId === taxTopic.id,
      ).length;

      let status: TopicStatus = matchedStudentTopic?.status ?? 'not_started';
      let masteryState: TopicMasteryBadgeState = 'not_started';

      if (status === 'completed' || tm?.level === 'mastered') {
        status = 'completed';
        masteryState = 'mastered';
      } else if (
        status === 'needs_revision' ||
        tm?.level === 'needs_work'
      ) {
        status = 'needs_revision';
        masteryState = 'needs_revision';
      } else if (tm && tm.attemptedCount > 0) {
        status = 'in_progress';
        masteryState = 'practised';
      } else if (status === 'in_progress') {
        masteryState = 'learning';
      }

      unified.push({
        id: taxTopic.id,
        taxonomyTopicId: taxTopic.id,
        studentTopicId: matchedStudentTopic?.id ?? null,
        name: taxTopic.name,
        nameHi: taxTopic.nameHi,
        chapterName: taxTopic.chapterName || 'Core Syllabus',
        chapterNameHi: taxTopic.chapterNameHi,
        status,
        masteryState,
        learningContent:
          taxTopic.learningContent ??
          buildFallbackLearningContent(taxTopic.name, subject.name),
        questionCount: qCount,
      });
    }

    // Also include any custom/student-saved topics (e.g. from existing user records or tests)
    for (const st of studentTopics) {
      if (matchedStudentTopicIds.has(st.id)) continue;
      let chapterName = 'Core Syllabus';
      let cleanTopicName = st.name;
      if (st.name.includes(':')) {
        const parts = st.name.split(':');
        chapterName = parts[0].trim() || 'Core Syllabus';
        cleanTopicName = parts.slice(1).join(':').trim() || st.name;
      }

      let masteryState: TopicMasteryBadgeState = 'not_started';
      if (st.status === 'completed') masteryState = 'mastered';
      else if (st.status === 'needs_revision') masteryState = 'needs_revision';
      else if (st.status === 'in_progress') masteryState = 'learning';

      unified.push({
        id: st.id,
        taxonomyTopicId: null,
        studentTopicId: st.id,
        name: cleanTopicName,
        chapterName,
        status: st.status,
        masteryState,
        learningContent: buildFallbackLearningContent(
          cleanTopicName,
          subject.name,
          st.description,
        ),
        questionCount: publishedPracticeQuestions.filter(
          (q) => q.subjectId === resolvedTaxonomySubjectId,
        ).length,
      });
    }

    return unified;
  }, [
    currentItem,
    resolvedTaxonomySubjectId,
    qbTaxonomy.topics,
    topicMasteryList,
    publishedPracticeQuestions,
  ]);

  // Ensure a topic is always selected by default when topics exist
  useEffect(() => {
    if (studioTopics.length === 0) {
      setSelectedTopicId(null);
      return;
    }
    if (
      !selectedTopicId ||
      !studioTopics.some((item) => item.id === selectedTopicId)
    ) {
      setSelectedTopicId(studioTopics[0].id);
    }
  }, [studioTopics, selectedTopicId]);

  const selectedTopic = useMemo(
    () =>
      studioTopics.find((item) => item.id === selectedTopicId) ??
      studioTopics[0] ??
      null,
    [studioTopics, selectedTopicId],
  );

  // Filter topics for the Topic Explorer
  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studioTopics.filter((top) => {
      if (statusFilter === 'not_started' && top.status !== 'not_started') {
        return false;
      }
      if (
        statusFilter === 'in_progress' &&
        top.status !== 'in_progress' &&
        top.status !== 'needs_revision'
      ) {
        return false;
      }
      if (statusFilter === 'completed' && top.status !== 'completed') {
        return false;
      }
      if (!q) return true;
      return (
        top.name.toLowerCase().includes(q) ||
        (top.nameHi ?? '').toLowerCase().includes(q) ||
        top.chapterName.toLowerCase().includes(q)
      );
    });
  }, [studioTopics, searchQuery, statusFilter]);

  // Group filtered topics by Chapter
  const chapterGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        chapterName: string;
        chapterSlug: string;
        topics: UnifiedStudioTopic[];
        completedCount: number;
      }
    >();

    for (const top of filteredTopics) {
      const key = top.chapterName || 'Core Syllabus';
      const existing = groups.get(key);
      if (existing) {
        existing.topics.push(top);
        if (top.status === 'completed') existing.completedCount += 1;
      } else {
        groups.set(key, {
          chapterName: key,
          chapterSlug: slugifyChapter(key),
          topics: [top],
          completedCount: top.status === 'completed' ? 1 : 0,
        });
      }
    }

    return Array.from(groups.values());
  }, [filteredTopics]);

  // Questions for the selected topic (or subject-level fallback if topic has 0 direct questions)
  const topicPracticeQuestions = useMemo<QuestionRecord[]>(() => {
    if (!selectedTopic) return [];
    if (selectedTopic.taxonomyTopicId) {
      const direct = publishedPracticeQuestions.filter(
        (q) =>
          q.topicId === selectedTopic.taxonomyTopicId ||
          q.subtopicId === selectedTopic.taxonomyTopicId,
      );
      if (direct.length > 0) return direct;
    }
    if (resolvedTaxonomySubjectId) {
      return publishedPracticeQuestions.filter(
        (q) => q.subjectId === resolvedTaxonomySubjectId,
      );
    }
    return publishedPracticeQuestions.slice(0, 5);
  }, [selectedTopic, publishedPracticeQuestions, resolvedTaxonomySubjectId]);

  const syllabusMetrics = useMemo(() => {
    const total = studioTopics.length;
    if (total === 0) {
      return { total: 0, completed: 0, percentage: 0 };
    }
    const completed = studioTopics.filter(
      (item) => item.status === 'completed',
    ).length;
    return {
      total,
      completed,
      percentage: Math.round((completed / total) * 100),
    };
  }, [studioTopics]);

  if (
    !currentItem &&
    (status === 'loading' || status === 'idle' || subjectsWithMetrics.length === 0)
  ) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 w-full rounded-2xl lg:col-span-5" />
          <Skeleton className="h-96 w-full rounded-2xl lg:col-span-7" />
        </div>
      </PageContainer>
    );
  }

  if (!currentItem) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={ROUTES.subjects}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t('subjects.workspace.backToSubjects')}
          </Link>
        </div>

        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('subjects.workspace.notFoundTitle')}
          description={t('subjects.workspace.notFoundDescription')}
          secondaryAction={
            subjectId ? (
              <span className="font-mono text-xs text-foreground-soft">
                {subjectId}
              </span>
            ) : null
          }
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(ROUTES.subjects)}
            >
              {t('subjects.workspace.backToSubjects')}
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const { subject } = currentItem;
  const visualTheme = resolveSubjectVisualTheme(subject);

  function handleSelectTopic(topic: UnifiedStudioTopic) {
    setSelectedTopicId(topic.id);
    setActiveTab('learn');
    setQuizStarted(false);
    setCurrentQuestionIndex(0);
    setSelectedOptionId(null);
    setAnswerSubmitted(false);
  }

  async function handleUpdateSelectedTopicStatus(nextStatus: TopicStatus) {
    if (!selectedTopic || !currentItem) return;
    if (selectedTopic.studentTopicId) {
      await updateTopicStatus(selectedTopic.studentTopicId, nextStatus);
    } else {
      await saveTopic({
        subjectId: currentItem.subject.id,
        name: `${selectedTopic.chapterName}: ${selectedTopic.name}`,
        priority: 'medium',
        difficulty: 'medium',
        estimatedMinutes: 45,
        status: nextStatus,
      });
    }
  }

  function handleStartSubjectPractice() {
    if (resolvedTaxonomySubjectId) {
      navigate(
        `/app/practice/subject/${encodeURIComponent(
          resolvedTaxonomySubjectId,
        )}`,
      );
      return;
    }
    navigate(ROUTES.practice);
  }

  function handleStartInlineTopicQuiz() {
    setActiveTab('practice');
    setQuizStarted(true);
    setCurrentQuestionIndex(0);
    setSelectedOptionId(null);
    setAnswerSubmitted(false);
    setSessionStats({ attempted: 0, correct: 0 });
  }

  async function handleSubmitMcqAnswer() {
    const activeQuestion = topicPracticeQuestions[currentQuestionIndex];
    if (!activeQuestion || !selectedOptionId || answerSubmitted) return;

    const correctOptionId =
      activeQuestion.answer.kind === 'single_choice'
        ? activeQuestion.answer.correctOptionId
        : activeQuestion.options[0]?.id;

    const isCorrect = selectedOptionId === correctOptionId;
    const nextAttempted = sessionStats.attempted + 1;
    const nextCorrect = sessionStats.correct + (isCorrect ? 1 : 0);

    setAnswerSubmitted(true);
    setSessionStats({ attempted: nextAttempted, correct: nextCorrect });

    // Update topic status automatically based on real MCQ practice performance
    const accuracy = (nextCorrect / nextAttempted) * 100;
    if (accuracy >= 75) {
      await handleUpdateSelectedTopicStatus('completed');
    } else if (accuracy < 50) {
      await handleUpdateSelectedTopicStatus('needs_revision');
    } else {
      await handleUpdateSelectedTopicStatus('in_progress');
    }
  }

  function handleNextMcqQuestion() {
    if (currentQuestionIndex + 1 < topicPracticeQuestions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setAnswerSubmitted(false);
    } else {
      setCurrentQuestionIndex(0);
      setSelectedOptionId(null);
      setAnswerSubmitted(false);
    }
  }

  function getMasteryBadgeConfig(state: TopicMasteryBadgeState) {
    switch (state) {
      case 'mastered':
        return {
          label: 'Mastered',
          className:
            'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        };
      case 'practised':
        return {
          label: 'Practised',
          className:
            'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        };
      case 'needs_revision':
        return {
          label: 'Needs Revision',
          className:
            'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        };
      case 'learning':
        return {
          label: 'Learning',
          className:
            'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        };
      case 'not_started':
      default:
        return {
          label: 'Not Started',
          className:
            'border-border bg-surface-elevated text-foreground-subtle',
        };
    }
  }

  const activeQuestion = topicPracticeQuestions[currentQuestionIndex] ?? null;
  const activeCorrectOptionId =
    activeQuestion?.answer.kind === 'single_choice'
      ? activeQuestion.answer.correctOptionId
      : activeQuestion?.options[0]?.id;

  const localizedIntroduction =
    interfaceLanguage === 'hi' &&
    selectedTopic?.learningContent.introductionHi
      ? selectedTopic.learningContent.introductionHi
      : selectedTopic?.learningContent.introduction;

  const localizedConcepts =
    interfaceLanguage === 'hi' &&
    selectedTopic?.learningContent.coreConceptsHi &&
    selectedTopic.learningContent.coreConceptsHi.length > 0
      ? selectedTopic.learningContent.coreConceptsHi
      : selectedTopic?.learningContent.coreConcepts ?? [];

  return (
    <PageContainer className="flex flex-col gap-6 pb-12">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to={ROUTES.subjects}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('subjects.workspace.backToSubjects')}
        </Link>
      </div>

      {/* 1. Compact Subject Hero */}
      <Card
        data-testid="subject-workspace-header"
        className={cn(
          'relative overflow-hidden border shadow-xs',
          visualTheme.heroSurfaceClass,
          visualTheme.heroBorderClass,
        )}
      >
        <CardContent className="relative flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 sm:gap-5">
              <SubjectHeroIllustration
                theme={visualTheme}
                subjectId={subject.id}
              />

              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {subject.name}
                </h1>

                <p className="max-w-2xl text-xs text-foreground-soft sm:text-sm">
                  {subject.description ||
                    `Structured chapter-wise concept notes, exam shortcuts, and 4-option single-correct MCQ practice for ${subject.name}.`}
                </p>
              </div>
            </div>

            {/* Single Primary Action: Start Subject Practice */}
            <div className="flex items-center gap-2.5 lg:shrink-0">
              <Button
                type="button"
                size="md"
                data-testid="workspace-hero-practice-button"
                leadingIcon={<Play className="size-4 fill-current" />}
                onClick={handleStartSubjectPractice}
                className={visualTheme.primaryButtonClass}
              >
                Start Subject Practice
              </Button>
            </div>
          </div>

          {/* Syllabus Mastery Progress Strip */}
          {syllabusMetrics.total > 0 && (
            <div
              data-testid="hero-syllabus-progress"
              className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-white/80 p-3.5 dark:bg-slate-900/70"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {t('subjects.workspace.hero.syllabusProgressLabel')}
                </span>
                <span className="font-semibold text-foreground numeric-tabular">
                  {syllabusMetrics.completed} of {syllabusMetrics.total} topics
                  completed · {syllabusMetrics.percentage}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-border/80">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    visualTheme.progressBarClass,
                  )}
                  style={{ width: `${syllabusMetrics.percentage}%` }}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Subject Learning Studio Split Layout: Topic Explorer + 3-Tab Topic Learning View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Topic Explorer (Chapters & Topics) */}
        <Card
          data-testid="subject-topic-explorer"
          className="flex flex-col gap-4 border-border bg-surface p-4 sm:p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-extrabold text-foreground">
                {interfaceLanguage === 'hi'
                  ? 'टॉपिक एक्सप्लोरर'
                  : 'Topic Explorer'}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('subjects.topics.learningPathTitle')}
              </p>
            </div>
            <Badge variant="outline" className="numeric-tabular">
              {studioTopics.length} Topics
            </Badge>
          </div>

          {/* Minimal Topic Search & Status Filter */}
          <div className="flex flex-col gap-2.5">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtle"
              />
              <Input
                type="search"
                data-testid="topic-explorer-search"
                aria-label="Search topics"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chapter or topic..."
                className="h-9 pl-9 text-xs"
              />
            </div>

            <div
              role="group"
              aria-label="Filter topics by status"
              className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-background p-1"
            >
              {(
                [
                  { key: 'all', label: 'All Topics' },
                  { key: 'not_started', label: 'Not Started' },
                  { key: 'in_progress', label: 'In Progress' },
                  { key: 'completed', label: 'Completed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    'rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors truncate',
                    statusFilter === tab.key
                      ? 'bg-primary text-background'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chapter-Grouped Topic List */}
          {chapterGroups.length === 0 ? (
            <div
              data-testid="syllabus-empty-state"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-center"
            >
              <Compass className="size-6 text-foreground-subtle" />
              <p className="text-sm font-bold text-foreground">
                No matching topics found
              </p>
              <p className="text-xs text-foreground-soft">
                Try clearing your topic search or filter.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {chapterGroups.map((group) => {
                const isCollapsed = Boolean(
                  collapsedChapters[group.chapterName],
                );
                return (
                  <div
                    key={group.chapterName}
                    data-testid={`chapter-group-${group.chapterSlug}`}
                    className="overflow-hidden rounded-xl border border-border bg-background/60"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedChapters((prev) => ({
                          ...prev,
                          [group.chapterName]: !prev[group.chapterName],
                        }))
                      }
                      aria-expanded={!isCollapsed}
                      className="flex w-full items-center justify-between gap-2 bg-surface-elevated/80 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-hover"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isCollapsed ? (
                          <ChevronRight className="size-4 shrink-0 text-foreground-soft" />
                        ) : (
                          <ChevronDown className="size-4 shrink-0 text-foreground-soft" />
                        )}
                        <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-foreground break-words">
                          {group.chapterName}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-foreground-soft numeric-tabular">
                        {group.completedCount}/{group.topics.length} Topics
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="divide-y divide-border/70">
                        {group.topics.map((top) => {
                          const isSelected = selectedTopic?.id === top.id;
                          const badge = getMasteryBadgeConfig(top.masteryState);
                          return (
                            <button
                              key={top.id}
                              type="button"
                              data-testid={`topic-explorer-item-${top.id}`}
                              onClick={() => handleSelectTopic(top)}
                              className={cn(
                                'flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors',
                                isSelected
                                  ? 'bg-primary/12 text-foreground font-semibold'
                                  : 'hover:bg-surface-hover text-foreground',
                              )}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start gap-2">
                                  <span
                                    className={cn(
                                      'mt-1 size-2 shrink-0 rounded-full',
                                      top.masteryState === 'mastered'
                                        ? 'bg-emerald-500'
                                        : top.masteryState === 'practised'
                                          ? 'bg-sky-500'
                                          : top.masteryState ===
                                              'needs_revision'
                                            ? 'bg-rose-500'
                                            : top.masteryState === 'learning'
                                              ? 'bg-amber-500'
                                              : 'bg-border-strong',
                                    )}
                                  />
                                  <span className="text-xs sm:text-sm leading-snug break-words">
                                    {interfaceLanguage === 'hi' && top.nameHi
                                      ? `${top.nameHi} (${top.name})`
                                      : top.name}
                                  </span>
                                </div>
                              </div>

                              <span
                                className={cn(
                                  'shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold',
                                  badge.className,
                                )}
                              >
                                {badge.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right Column: Topic Learning Studio (Learn | Tricks & Important Points | Practice) */}
        <Card
          data-testid="topic-learning-studio"
          className="flex flex-col gap-5 border-border bg-surface p-5 sm:p-6 lg:col-span-7 lg:sticky lg:top-20 lg:self-start"
        >
          {!selectedTopic ? (
            <EmptyState
              icon={<BookOpen className="size-6" />}
              title="Select a topic to begin learning"
              description="Choose any topic from the Topic Explorer on the left to read structured concept notes, shortcuts, and practice 4-option MCQs."
            />
          ) : (
            <>
              {/* Topic Header & Status Switcher */}
              <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider',
                        visualTheme.accentSubtleBgClass,
                      )}
                    >
                      {selectedTopic.chapterName}
                    </span>
                    <span
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[11px] font-bold',
                        getMasteryBadgeConfig(selectedTopic.masteryState)
                          .className,
                      )}
                    >
                      {getMasteryBadgeConfig(selectedTopic.masteryState).label}
                    </span>
                  </div>
                  <h2
                    data-testid="selected-topic-heading"
                    className="font-heading text-xl font-extrabold text-foreground sm:text-2xl"
                  >
                    {selectedTopic.name}
                  </h2>
                </div>

                {/* Quick Status Toggle Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="xs"
                    variant={
                      selectedTopic.status === 'in_progress'
                        ? 'primary'
                        : 'outline'
                    }
                    onClick={() =>
                      void handleUpdateSelectedTopicStatus('in_progress')
                    }
                  >
                    Learning
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={
                      selectedTopic.status === 'completed'
                        ? 'primary'
                        : 'outline'
                    }
                    data-testid="mark-topic-mastered-button"
                    onClick={() =>
                      void handleUpdateSelectedTopicStatus('completed')
                    }
                  >
                    <CheckCircle2 className="mr-1 size-3.5" />
                    Mastered
                  </Button>
                </div>
              </div>

              {/* 3-Tab Navigation: Learn | Tricks & Important Points | Practice */}
              <div
                role="tablist"
                aria-label="Topic learning sections"
                className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-background p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'learn'}
                  data-testid="topic-tab-learn"
                  onClick={() => setActiveTab('learn')}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all',
                    activeTab === 'learn'
                      ? 'bg-primary text-background shadow-2xs'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  <BookOpen className="size-3.5" />
                  <span>
                    {interfaceLanguage === 'hi'
                      ? 'सीखें (Learn)'
                      : interfaceLanguage === 'hinglish'
                        ? 'Seekhein (Learn)'
                        : 'Learn'}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'tricks'}
                  data-testid="topic-tab-tricks"
                  onClick={() => setActiveTab('tricks')}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all',
                    activeTab === 'tricks'
                      ? 'bg-primary text-background shadow-2xs'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  <Zap className="size-3.5" />
                  <span>
                    {interfaceLanguage === 'hi'
                      ? 'ट्रिक्स और महत्वपूर्ण बिंदु'
                      : interfaceLanguage === 'hinglish'
                        ? 'Tricks aur Important Points'
                        : 'Tricks & Important Points'}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'practice'}
                  data-testid="topic-tab-practice"
                  onClick={() => setActiveTab('practice')}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all',
                    activeTab === 'practice'
                      ? 'bg-primary text-background shadow-2xs'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  <Target className="size-3.5" />
                  <span>
                    {interfaceLanguage === 'hi'
                      ? `अभ्यास (${topicPracticeQuestions.length})`
                      : `Practice (${topicPracticeQuestions.length})`}
                  </span>
                </button>
              </div>

              {/* TAB 1: LEARN */}
              {activeTab === 'learn' && (
                <div
                  data-testid="topic-panel-learn"
                  className="flex flex-col gap-5 text-sm"
                >
                  {/* Introduction */}
                  <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
                    <h3 className="mb-1.5 flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-primary">
                      <BookOpen className="size-3.5" />
                      Topic Overview
                    </h3>
                    <p className="leading-relaxed text-foreground">
                      {localizedIntroduction}
                    </p>
                  </div>

                  {/* Core Concepts */}
                  {localizedConcepts.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="font-heading text-sm font-extrabold text-foreground">
                        Core Concepts & Principles
                      </h3>
                      <ul className="space-y-2">
                        {localizedConcepts.map((concept, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 rounded-xl border border-border bg-background/70 p-3 text-xs sm:text-sm text-foreground"
                          >
                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/15 text-[11px] font-bold text-primary">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{concept}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Essential Formulas & Rules */}
                  {selectedTopic.learningContent.formulas.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="font-heading text-sm font-extrabold text-foreground">
                        Essential Formulas & Standard Rules
                      </h3>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {selectedTopic.learningContent.formulas.map((f) => (
                          <div
                            key={f.id}
                            className="flex flex-col gap-1.5 rounded-xl border border-sky-500/25 bg-sky-500/5 p-3.5"
                          >
                            <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
                              {f.title}
                            </span>
                            <code className="rounded-lg bg-surface px-2.5 py-1.5 font-mono text-xs font-semibold text-foreground border border-border/60">
                              {f.expression}
                            </code>
                            {f.note && (
                              <span className="text-[11px] text-foreground-soft">
                                {f.note}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Solved Examples */}
                  {(selectedTopic.learningContent.solvedExamples ?? []).length >
                    0 && (
                    <div className="space-y-2.5">
                      <h3 className="font-heading text-sm font-extrabold text-foreground">
                        Solved Exam Examples
                      </h3>
                      <div className="space-y-3">
                        {(
                          selectedTopic.learningContent.solvedExamples ?? []
                        ).map((ex) => (
                          <div
                            key={ex.id}
                            className="space-y-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4"
                          >
                            <p className="text-xs sm:text-sm font-bold text-foreground">
                              Q:{' '}
                              {interfaceLanguage === 'hi' && ex.questionHi
                                ? ex.questionHi
                                : ex.question}
                            </p>
                            <div className="whitespace-pre-line border-l-2 border-emerald-500/40 pl-3 text-xs leading-relaxed text-foreground-soft">
                              {interfaceLanguage === 'hi' && ex.solutionHi
                                ? ex.solutionHi
                                : ex.solution}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Common Mistakes to Avoid */}
                  {(selectedTopic.learningContent.commonMistakes ?? []).length >
                    0 && (
                    <div className="space-y-2 rounded-xl border border-rose-500/25 bg-rose-500/5 p-4">
                      <h3 className="flex items-center gap-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        <AlertTriangle className="size-3.5" />
                        Common Exam Mistakes to Avoid
                      </h3>
                      <ul className="space-y-1.5 text-xs text-foreground">
                        {(interfaceLanguage === 'hi' &&
                        selectedTopic.learningContent.commonMistakesHi?.length
                          ? selectedTopic.learningContent.commonMistakesHi
                          : (selectedTopic.learningContent.commonMistakes ?? [])
                        ).map((mistake, mIdx) => (
                          <li key={mIdx} className="flex items-start gap-2">
                            <span className="font-bold text-rose-500">•</span>
                            <span>{mistake}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Bottom CTA Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leadingIcon={<Zap className="size-4 text-amber-500" />}
                      onClick={() => setActiveTab('tricks')}
                    >
                      View Tricks & Shortcuts
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      leadingIcon={<Play className="size-4 fill-current" />}
                      onClick={handleStartInlineTopicQuiz}
                    >
                      Practice Topic MCQs ({topicPracticeQuestions.length})
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB 2: TRICKS & IMPORTANT POINTS */}
              {activeTab === 'tricks' && (
                <div
                  data-testid="topic-panel-tricks"
                  className="flex flex-col gap-5 text-sm"
                >
                  {/* Colourful Shortcut Cards */}
                  <div className="space-y-2.5">
                    <h3 className="flex items-center gap-1.5 font-heading text-sm font-extrabold text-foreground">
                      <Sparkles className="size-4 text-amber-500" />
                      High-Speed Exam Shortcuts & Tricks
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {(
                        selectedTopic.learningContent.shortcutsAndTricks ?? []
                      ).map((sc) => (
                        <div
                          key={sc.id}
                          className="flex flex-col gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-heading text-xs font-extrabold text-amber-800 dark:text-amber-300">
                              {interfaceLanguage === 'hi' && sc.titleHi
                                ? sc.titleHi
                                : sc.title}
                            </span>
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:text-amber-200">
                              {sc.category ?? 'shortcut'}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-foreground">
                            {interfaceLanguage === 'hi' && sc.ruleHi
                              ? sc.ruleHi
                              : sc.rule}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pinned Formula Rules */}
                  {(selectedTopic.learningContent.formulas ?? []).length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="flex items-center gap-1.5 font-heading text-sm font-extrabold text-foreground">
                        <Flame className="size-4 text-sky-500" />
                        Pinned Formula Rules
                      </h3>
                      <div className="space-y-2">
                        {(selectedTopic.learningContent.formulas ?? []).map(
                          (f) => (
                            <div
                              key={f.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/80 px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-bold text-foreground">
                                {interfaceLanguage === 'hi' && f.titleHi
                                  ? f.titleHi
                                  : f.title}
                              </span>
                              <code className="rounded bg-primary/10 px-2 py-1 font-mono font-semibold text-primary">
                                {f.expression}
                              </code>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                  {/* Important Exam Points */}
                  {(selectedTopic.learningContent.importantFacts ?? []).length >
                    0 && (
                    <div className="space-y-2.5 rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
                      <h3 className="flex items-center gap-1.5 font-heading text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        <Lightbulb className="size-3.5" />
                        Must-Remember Points Before the Exam
                      </h3>
                      <ul className="space-y-2 text-xs text-foreground">
                        {(interfaceLanguage === 'hi' &&
                        selectedTopic.learningContent.importantFactsHi?.length
                          ? selectedTopic.learningContent.importantFactsHi
                          : (selectedTopic.learningContent.importantFacts ?? [])
                        ).map((pt, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-bold text-violet-500">★</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex items-center justify-end border-t border-border pt-4">
                    <Button
                      type="button"
                      size="sm"
                      leadingIcon={<Play className="size-4 fill-current" />}
                      onClick={handleStartInlineTopicQuiz}
                    >
                      Start Topic Practice ({topicPracticeQuestions.length}{' '}
                      MCQs)
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB 3: PRACTICE (4-Option Single-Correct-Answer MCQ Studio) */}
              {activeTab === 'practice' && (
                <div
                  data-testid="topic-panel-practice"
                  className="flex flex-col gap-5"
                >
                  {/* Topic Practice Summary Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated/70 p-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-sm font-extrabold text-foreground">
                          {selectedTopic.name} — 4-Option MCQ Practice
                        </span>
                        <Badge variant="primary" className="numeric-tabular">
                          {topicPracticeQuestions.length} Available MCQs
                        </Badge>
                      </div>
                      <p className="text-xs text-foreground-soft">
                        Standardized 4-option (A, B, C, D) single-correct-answer
                        competitive exam questions with instant explanations.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!quizStarted && (
                        <Button
                          type="button"
                          size="sm"
                          data-testid="start-topic-practice-btn"
                          leadingIcon={<Play className="size-4 fill-current" />}
                          onClick={handleStartInlineTopicQuiz}
                        >
                          Start Topic Practice
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleStartSubjectPractice}
                      >
                        Full Practice Arena
                        <ArrowRight className="ml-1 size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Interactive 4-Option MCQ Card */}
                  {activeQuestion ? (
                    <div
                      data-testid="inline-topic-mcq-card"
                      className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-soft">
                        <span className="font-bold text-primary numeric-tabular">
                          Question {currentQuestionIndex + 1} of{' '}
                          {topicPracticeQuestions.length}
                        </span>
                        <div className="flex items-center gap-2">
                          {activeQuestion.examName && (
                            <Badge variant="outline">
                              {activeQuestion.examName}
                              {activeQuestion.examYear
                                ? ` ${activeQuestion.examYear}`
                                : ''}
                            </Badge>
                          )}
                          <Badge variant="default" className="uppercase">
                            {activeQuestion.difficulty}
                          </Badge>
                          {sessionStats.attempted > 0 && (
                            <span className="font-semibold text-foreground numeric-tabular">
                              Score: {sessionStats.correct}/
                              {sessionStats.attempted}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="font-heading text-sm font-bold leading-relaxed text-foreground sm:text-base whitespace-pre-line">
                        {activeQuestion.statement}
                      </p>

                      {/* 4 Options (A, B, C, D) */}
                      <div
                        role="radiogroup"
                        aria-label="MCQ Options"
                        className="grid grid-cols-1 gap-2.5"
                      >
                        {activeQuestion.options.slice(0, 4).map((opt, idx) => {
                          const optionLetter = String.fromCharCode(65 + idx);
                          const isSelected = selectedOptionId === opt.id;
                          const isCorrectOption =
                            opt.id === activeCorrectOptionId;

                          let optionStyle =
                            'border-border bg-surface hover:bg-surface-hover text-foreground';
                          if (answerSubmitted) {
                            if (isCorrectOption) {
                              optionStyle =
                                'border-emerald-500 bg-emerald-500/12 text-foreground font-semibold';
                            } else if (isSelected && !isCorrectOption) {
                              optionStyle =
                                'border-rose-500 bg-rose-500/12 text-foreground';
                            }
                          } else if (isSelected) {
                            optionStyle =
                              'border-primary bg-primary/12 text-foreground font-semibold';
                          }

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              disabled={answerSubmitted}
                              data-testid={`mcq-option-${optionLetter}`}
                              onClick={() => {
                                setQuizStarted(true);
                                setSelectedOptionId(opt.id);
                              }}
                              className={cn(
                                'flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-all',
                                optionStyle,
                              )}
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  className={cn(
                                    'flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-extrabold',
                                    answerSubmitted && isCorrectOption
                                      ? 'border-emerald-500 bg-emerald-500 text-white'
                                      : answerSubmitted &&
                                          isSelected &&
                                          !isCorrectOption
                                        ? 'border-rose-500 bg-rose-500 text-white'
                                        : isSelected
                                          ? 'border-primary bg-primary text-background'
                                          : 'border-border bg-surface-elevated text-foreground-soft',
                                  )}
                                >
                                  {optionLetter}
                                </span>
                                <span>{opt.text}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Submit / Next Action Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        {!answerSubmitted ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={!selectedOptionId}
                            data-testid="submit-mcq-answer-btn"
                            onClick={() => void handleSubmitMcqAnswer()}
                          >
                            Check Answer
                          </Button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              data-testid="next-mcq-question-btn"
                              trailingIcon={<ArrowRight className="size-4" />}
                              onClick={handleNextMcqQuestion}
                            >
                              Next Question
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              leadingIcon={<RotateCcw className="size-3.5" />}
                              onClick={() => {
                                setSelectedOptionId(null);
                                setAnswerSubmitted(false);
                              }}
                            >
                              Retry Question
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Solution Explanation Panel */}
                      {answerSubmitted && (
                        <div
                          data-testid="mcq-explanation-panel"
                          className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs"
                        >
                          <div className="flex items-center gap-1.5 font-heading font-extrabold text-primary">
                            <HelpCircle className="size-4" />
                            <span>Detailed Solution & Exam Explanation</span>
                          </div>
                          <p className="leading-relaxed text-foreground">
                            {activeQuestion.explanation}
                          </p>
                          {activeQuestion.solutionSteps &&
                            activeQuestion.solutionSteps.length > 0 && (
                              <ol className="list-decimal space-y-1 pl-4 text-foreground-soft">
                                {activeQuestion.solutionSteps.map(
                                  (step, sIdx) => (
                                    <li key={sIdx}>{step}</li>
                                  ),
                                )}
                              </ol>
                            )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Target className="size-6" />}
                      title="No published MCQs for this topic yet"
                      description="Open the Practice Arena to practice across all published competitive exam subjects."
                      primaryAction={
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleStartSubjectPractice}
                        >
                          Open Practice Arena
                        </Button>
                      }
                    />
                  )}
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </PageContainer>
  );
}
