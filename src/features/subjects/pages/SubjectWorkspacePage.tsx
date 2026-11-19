import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  FileCode2,
  HelpCircle,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FocusModeButton } from '@/components/ui/FocusModeButton';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  resolveSubjectVisualTheme,
  SubjectHeroIllustration,
} from '@/features/subjects/components/SubjectHeroVisual';
import { resolveTaxonomySubjectIdForStudentSubject } from '@/features/subjects/utils/subjectTaxonomyResolver';
import {
  CORE_SUBJECT_TEMPLATES,
  resolveCanonicalBuiltInSubject,
  stripUserPrefixedSubjectId,
} from '@/features/onboarding/constants/onboardingCatalog';
import { flushActiveEngagementNow } from '@/hooks/useStudyEngagementTracker';
import { useTranslation } from '@/hooks/useTranslation';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import {
  enrichStarterTopicLearningContent,
  filterProfessionalKnowledgeTopicsForExams,
  isDisallowedImageReasoningText,
} from '@/services/questionBank/approvedCurriculum';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import {
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { questionRepository } from '@/services/repositories';
import {
  computeCanonicalTopicAttemptStats,
  deriveTopicStatusFromAttemptCount,
  REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC,
} from '@/services/subjects/topicProgressCalculator';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { selectEntitledTopicQuestions } from '@/services/membership/entitlementService';
import {
  FREE_TOPIC_QUESTION_LIMIT,
  PRO_TOPIC_QUESTION_LIMIT,
} from '@/services/membership/membershipPolicy';
import { UsageLimitIndicator } from '@/components/membership/UsageLimitIndicator';
import { UpgradePrompt } from '@/components/membership/UpgradePrompt';
import type {
  QuestionRecord,
  QuizAttemptRecord,
  SubjectRecord,
  SubjectWithMetrics,
  TopicRecord,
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
  applicableExams: string[];
  status: TopicStatus;
  masteryState: TopicMasteryBadgeState;
  learningContent: TopicLearningContent;
  questionCount: number;
  correctQuestionCount: number;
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
  topicNameHi?: string,
  chapterNameHi?: string,
): TopicLearningContent {
  const base: TopicLearningContent = {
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
        title: `Core Relation: ${topicName}`,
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
  return enrichStarterTopicLearningContent(
    topicName,
    topicNameHi || topicName,
    subjectName,
    chapterNameHi || subjectName,
    base,
  ) ?? base;
}

export function SubjectWorkspacePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { subjectId } = useParams<{ subjectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const interfaceLanguage = usePreferenceStore(
    (s) => s.preference.interfaceLanguage,
  );
  // Global Language Rule: Educational content is exclusively English ('en') or Hindi ('hi').
  // When UI is 'hinglish' or 'en', educational content renders in English.
  const isHindiContent = interfaceLanguage === 'hi';
  const onboardingExams = useOnboardingStore((s) => s.profile.examinations);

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
  const publishedIndex = usePracticeStore((s) => s.publishedIndex);
  const practiceAttempts = usePracticeStore((s) => s.attempts);
  const loadRevisionEngine = useRevisionStore((s) => s.refresh);
  const effectiveTier = useMembershipStore((s) => s.entitlements.effectiveTier);
  const isProMember = useMembershipStore((s) => s.entitlements.isPro);
  const openProFeatureDialog = useMembershipStore((s) => s.openProFeatureDialog);
  const topicMasteryList = useMemo(() => {
    const canonicalStats = computeCanonicalTopicAttemptStats(practiceAttempts);
    return Array.from(canonicalStats.values()).map((stat) => ({
      topicId: stat.taxonomyTopicId,
      attemptedCount: stat.attemptedCount,
      correctCount: stat.correctCount,
      unresolvedMistakeCount: stat.unresolvedMistakeCount,
      quizzesPlayedCount: stat.quizzesPlayedCount,
      totalQuestions: stat.totalQuestions,
      status: stat.status,
      masteryState: stat.masteryState,
      level: stat.level,
    }));
  }, [practiceAttempts]);

  const initialTabParam = searchParams.get('tab');
  const validInitialTab: TopicLearningTab =
    initialTabParam === 'tricks' || initialTabParam === 'practice'
      ? initialTabParam
      : 'learn';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TopicExplorerFilter>('all');
  const [collapsedChapters, setCollapsedChapters] = useState<
    Record<string, boolean>
  >({});
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(
    searchParams.get('topic'),
  );
  const [activeTab, setActiveTab] = useState<TopicLearningTab>(validInitialTab);
  const [mobileExplorerOpen, setMobileExplorerOpen] = useState(false);

  // Inline 4-option MCQ quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState<boolean | null>(
    null,
  );
  const [sessionStats, setSessionStats] = useState<{
    attempted: number;
    correct: number;
    incorrect: number;
  }>({ attempted: 0, correct: 0, incorrect: 0 });
  const [topicBankState, setTopicBankState] = useState<{ topicId: string; questions: QuestionRecord[]; loading: boolean; error: string | null }>({ topicId: '', questions: [], loading: false, error: null });
  const [inlineAttempt, setInlineAttempt] = useState<QuizAttemptRecord | null>(null);
  const [topicBankRetry, setTopicBankRetry] = useState(0);
  const submitLock = useRef(false);

  useEffect(() => {
    void loadSubjects();
    void loadPracticeArena();
    if (!qbIsHydrated) {
      void loadQuestionBank();
    }
  }, [loadSubjects, loadPracticeArena, qbIsHydrated, loadQuestionBank]);

  const decodedSubjectId = subjectId ? decodeURIComponent(subjectId).trim() : '';
  const decodedStripped = stripUserPrefixedSubjectId(decodedSubjectId);
  const decodedLower = decodedSubjectId.toLowerCase();
  const decodedStrippedLower = decodedStripped.toLowerCase();

  // 1. Comprehensive search across loaded subjectsWithMetrics
  const loadedItem = useMemo(() => {
    if (!decodedSubjectId || subjectsWithMetrics.length === 0) return null;

    const exactMatch = subjectsWithMetrics.find(
      (item) =>
        item.subject.id === decodedSubjectId ||
        item.subject.id === decodedStripped,
    );
    if (exactMatch) return exactMatch;

    const caseIdMatch = subjectsWithMetrics.find(
      (item) =>
        item.subject.id.toLowerCase() === decodedLower ||
        item.subject.id.toLowerCase() === decodedStrippedLower,
    );
    if (caseIdMatch) return caseIdMatch;

    const canonicalInput = resolveCanonicalBuiltInSubject(decodedStripped);
    if (canonicalInput) {
      const canonicalMatch = subjectsWithMetrics.find(
        (item) =>
          item.subject.subjectKey === canonicalInput.subjectKey ||
          resolveCanonicalBuiltInSubject(
            item.subject.name,
            item.subject.subjectKey ?? item.subject.id,
          )?.subjectKey === canonicalInput.subjectKey,
      );
      if (canonicalMatch) return canonicalMatch;
    }

    const keyMatch = subjectsWithMetrics.find(
      (item) =>
        item.subject.subjectKey?.toLowerCase() === decodedLower ||
        item.subject.subjectKey?.toLowerCase() === decodedStrippedLower,
    );
    if (keyMatch) return keyMatch;

    const nameMatch = subjectsWithMetrics.find(
      (item) => item.subject.name.trim().toLowerCase() === decodedLower,
    );
    if (nameMatch) return nameMatch;

    const normalizedInputSlug = decodedLower
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const slugMatch = subjectsWithMetrics.find((item) => {
      const sKey = (item.subject.subjectKey || '').toLowerCase();
      const sNameSlug = item.subject.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      return sKey === normalizedInputSlug || sNameSlug === normalizedInputSlug;
    });
    if (slugMatch) return slugMatch;

    const taxMatch = subjectsWithMetrics.find((item) => {
      const tid = resolveTaxonomySubjectIdForStudentSubject(item.subject);
      return tid?.toLowerCase() === decodedLower;
    });
    if (taxMatch) return taxMatch;

    const starterTaxMatch = STARTER_TAXONOMY_SUBJECTS.find(
      (ts) =>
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
      id:
        fromOnboarding?.id ||
        fromCore?.id ||
        fromTaxonomy?.id ||
        decodedSubjectId,
      userId: DEMO_USER_ID,
      subjectKey:
        fromOnboarding?.subjectKey ||
        fromCore?.subjectKey ||
        fromTaxonomy?.slug ||
        decodedLower,
      name:
        fromOnboarding?.name ||
        fromCore?.name ||
        fromTaxonomy?.name ||
        decodedSubjectId,
      description:
        fromOnboarding?.description ||
        fromCore?.description ||
        fromTaxonomy?.description,
      category: fromOnboarding?.category || 'competitive',
      iconKey: fromOnboarding?.iconKey || fromCore?.iconKey || 'book-open',
      colorKey: fromOnboarding?.colorKey || fromCore?.colorKey || 'sky',
      priority: fromOnboarding?.priority || fromCore?.priority || 'high',
      difficulty:
        fromOnboarding?.difficulty || fromCore?.difficulty || 'medium',
      dailyTargetMinutes:
        fromOnboarding?.dailyTargetMinutes ||
        fromCore?.dailyTargetMinutes ||
        45,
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
    if (status === 'ready' && fallbackItem && !loadedItem) {
      void saveSubject(fallbackItem.subject);
    }
  }, [status, fallbackItem, loadedItem, saveSubject]);

  const resolvedTaxonomySubjectId = useMemo(() => {
    if (!currentItem) return null;
    return resolveTaxonomySubjectIdForStudentSubject(currentItem.subject);
  }, [currentItem]);

  const publishedPracticeQuestions = useMemo(() => {
    const fromQb = getPublishedQuestionsForPractice(allQuestions, qbTaxonomy);
    if (fromQb.length > 0) return fromQb;
    const fromPractice = getPublishedQuestionsForPractice(
      practiceQuestions,
      qbTaxonomy,
    );
    return fromPractice;
  }, [allQuestions, practiceQuestions, qbTaxonomy]);

  // Merge central taxonomy topics for this subject with any student TopicRecord statuses
  const studioTopics = useMemo<UnifiedStudioTopic[]>(() => {
    if (!currentItem) return [];
    const { subject, topics: studentTopics } = currentItem;

    const rawTaxonomyTopics: TaxonomyTopicRecord[] = resolvedTaxonomySubjectId
      ? (qbTaxonomy.topics.length > 0
          ? qbTaxonomy.topics
          : STARTER_TAXONOMY_TOPICS
        ).filter(
          (top) =>
            top.subjectId === resolvedTaxonomySubjectId &&
            top.parentTopicId === null &&
            top.isActive &&
            !top.isArchived &&
            !isDisallowedImageReasoningText(top.name) &&
            top.learningContent?.status !== 'archived' &&
            top.learningContent?.status !== 'draft',
        )
      : [];

    const studentExamKeys = [
      ...(subject.examIds ?? []),
      ...(onboardingExams ?? []).flatMap((e) => [
        e.id,
        e.examKey,
        e.name,
        e.category,
      ]),
    ].filter(Boolean);

    const sourceTaxonomyTopics =
      resolvedTaxonomySubjectId === 'tax_subj_professional_knowledge'
        ? filterProfessionalKnowledgeTopicsForExams(
            rawTaxonomyTopics,
            studentExamKeys,
          )
        : rawTaxonomyTopics;

    const studentTopicsByNormalizedName = new Map<string, TopicRecord[]>();
    const normalizeCleanName = (rawName: string) =>
      rawName.includes(':')
        ? rawName.split(':').slice(1).join(':').trim().toLowerCase()
        : rawName.trim().toLowerCase();

    for (const st of studentTopics) {
      const cleanName = normalizeCleanName(st.name);
      const list = studentTopicsByNormalizedName.get(cleanName) ?? [];
      list.push(st);
      studentTopicsByNormalizedName.set(cleanName, list);
    }

    const masteryByTopicId = new Map(
      (topicMasteryList ?? []).map((tm) => [tm.topicId, tm]),
    );

    const unified: UnifiedStudioTopic[] = [];
    const seenStudioTopicIds = new Set<string>();
    const matchedStudentTopicIds = new Set<string>();

    for (const taxTopic of sourceTaxonomyTopics) {
      if (seenStudioTopicIds.has(taxTopic.id)) continue;
      seenStudioTopicIds.add(taxTopic.id);

      const normalizedTaxName = taxTopic.name.trim().toLowerCase();
      const matchingByName = studentTopicsByNormalizedName.get(normalizedTaxName) ?? [];
      const matchingByIdOrCode = studentTopics.filter(
        (st) =>
          st.id === taxTopic.id ||
          (taxTopic.topicCode &&
            st.topicCode?.toUpperCase() === taxTopic.topicCode.toUpperCase()),
      );
      const allMatches = [...matchingByIdOrCode, ...matchingByName];
      const matchedStudentTopic =
        matchingByIdOrCode.find((st) => st.id === taxTopic.id) ??
        matchingByIdOrCode[0] ??
        matchingByName[0] ??
        null;

      for (const m of allMatches) {
        matchedStudentTopicIds.add(m.id);
      }

      const tm = masteryByTopicId.get(taxTopic.id);
      const indexEntry = publishedIndex.find((entry) => entry.topic_id === taxTopic.id);
      const localCount = publishedPracticeQuestions.filter(
        (q) => q.topicId === taxTopic.id || q.subtopicId === taxTopic.id,
      ).length;
      const qCount = Math.max(
        REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC,
        indexEntry?.questions.length ?? 0,
        localCount,
      );

      const attemptedCount = tm?.attemptedCount ?? 0;
      const correctCount = tm?.correctCount ?? 0;
      const unresolvedMistakes = tm?.unresolvedMistakeCount ?? 0;
      const quizzesPlayed = tm?.quizzesPlayedCount ?? (attemptedCount > 0 ? 1 : 0);

      const derived = deriveTopicStatusFromAttemptCount(attemptedCount, qCount, {
        correctDistinctCount: correctCount,
        unresolvedMistakeCount: unresolvedMistakes,
        quizzesPlayedCount: quizzesPlayed,
      });
      const status: TopicStatus = tm?.status ?? derived.status;
      const masteryState: TopicMasteryBadgeState = tm?.masteryState ?? derived.masteryState;

      unified.push({
        id: taxTopic.id,
        taxonomyTopicId: taxTopic.id,
        studentTopicId: matchedStudentTopic?.id ?? null,
        name: taxTopic.name,
        nameHi: taxTopic.nameHi,
        chapterName: taxTopic.chapterName || 'Core Syllabus',
        chapterNameHi: taxTopic.chapterNameHi,
        applicableExams: taxTopic.applicableExamStreams ?? [],
        status,
        masteryState,
        learningContent:
          taxTopic.learningContent ??
          buildFallbackLearningContent(taxTopic.name, subject.name),
        questionCount: qCount,
        correctQuestionCount: Math.min(qCount, Math.max(0, correctCount)),
      });
    }

    // Also include custom/student-saved topics (excluding deprecated historical, image-reasoning, or already-included IDs)
    for (const st of studentTopics) {
      if (matchedStudentTopicIds.has(st.id) || seenStudioTopicIds.has(st.id)) {
        continue;
      }
      if (st.isDeprecatedHistorical || isDisallowedImageReasoningText(st.name)) {
        continue;
      }
      if (
        resolvedTaxonomySubjectId === 'tax_subj_professional_knowledge' &&
        !subject.isCustom
      ) {
        continue;
      }
      seenStudioTopicIds.add(st.id);

      let chapterName = st.chapterName || 'Core Syllabus';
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

      const customQCount = publishedPracticeQuestions.filter(
        (q) => q.subjectId === resolvedTaxonomySubjectId,
      ).length;

      unified.push({
        id: st.id,
        taxonomyTopicId: null,
        studentTopicId: st.id,
        name: cleanTopicName,
        nameHi: st.nameHi,
        chapterName,
        chapterNameHi: st.chapterNameHi,
        applicableExams: ['SSC', 'Banking', 'Railway'],
        status: st.status,
        masteryState,
        learningContent: buildFallbackLearningContent(
          cleanTopicName,
          subject.name,
          st.description,
          st.nameHi,
          st.chapterNameHi,
        ),
        questionCount: customQCount,
        correctQuestionCount: st.status === 'completed' ? customQCount : 0,
      });
    }

    return unified;
  }, [
    currentItem,
    resolvedTaxonomySubjectId,
    qbTaxonomy.topics,
    onboardingExams,
    topicMasteryList,
    publishedPracticeQuestions,
    publishedIndex,
  ]);

  // Ensure a topic is always selected by default when topics exist
  useEffect(() => {
    if (studioTopics.length === 0) {
      setSelectedTopicId(null);
      return;
    }
    const urlTopic = searchParams.get('topic');
    if (urlTopic && studioTopics.some((item) => item.id === urlTopic)) {
      if (selectedTopicId !== urlTopic) {
        setSelectedTopicId(urlTopic);
      }
      return;
    }
    if (
      !selectedTopicId ||
      !studioTopics.some((item) => item.id === selectedTopicId)
    ) {
      setSelectedTopicId(studioTopics[0].id);
    }
  }, [studioTopics, selectedTopicId, searchParams]);

  const selectedTopic = useMemo(
    () =>
      studioTopics.find((item) => item.id === selectedTopicId) ??
      studioTopics[0] ??
      null,
    [studioTopics, selectedTopicId],
  );

  const practiceTopicId = selectedTopic?.taxonomyTopicId ?? '';
  useEffect(() => {
    if (!practiceTopicId) return;
    let cancelled = false;
    setTopicBankState((prev) =>
      prev.topicId === practiceTopicId && prev.questions.length > 0
        ? prev
        : { topicId: practiceTopicId, questions: [], loading: true, error: null },
    );
    questionRepository.getPublishedForPractice(qbTaxonomy, { topicId: practiceTopicId }).then((questions) => {
      if (!cancelled) setTopicBankState({ topicId: practiceTopicId, questions, loading: false, error: null });
    }).catch((error) => {
      if (!cancelled) setTopicBankState({ topicId: practiceTopicId, questions: [], loading: false, error: String(error) });
    });
    return () => { cancelled = true; };
  }, [practiceTopicId, qbTaxonomy, topicBankRetry]);

  useEffect(() => {
    // Restore the immutable session snapshots and saved cursor after leaving the workspace.
    const saved = usePracticeStore.getState().attempts.find((a) => a.config.topicId === practiceTopicId && a.config.title.startsWith('Topic workspace:') && a.status === 'in_progress');
    if (!saved) return;
    setInlineAttempt(saved);
    setQuizStarted(true);
    setCurrentQuestionIndex(saved.currentQuestionIndex);
    const item = saved.itemStates[saved.questionIds[saved.currentQuestionIndex]];
    setSelectedOptionId(item?.response?.kind === 'single_choice' ? item.response.selectedOptionId : null);
    setAnswerSubmitted(Boolean(item?.immediateChecked));
    setLastAnswerCorrect(item?.evaluation ? item.evaluation.status === 'correct' : null);
    const checked = Object.values(saved.itemStates).filter((s) => s.immediateChecked);
    setSessionStats({ attempted: checked.length, correct: checked.filter((s) => s.evaluation?.status === 'correct').length, incorrect: checked.filter((s) => s.evaluation?.status === 'incorrect').length });
  }, [practiceTopicId, practiceQuestions]);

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
        top.chapterName.toLowerCase().includes(q) ||
        (top.chapterNameHi ?? '').toLowerCase().includes(q)
      );
    });
  }, [studioTopics, searchQuery, statusFilter]);

  // Group filtered topics by Chapter
  const chapterGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        chapterName: string;
        chapterNameHi?: string;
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
        if (!existing.chapterNameHi && top.chapterNameHi) {
          existing.chapterNameHi = top.chapterNameHi;
        }
        if (top.status === 'completed') existing.completedCount += 1;
      } else {
        groups.set(key, {
          chapterName: key,
          chapterNameHi: top.chapterNameHi,
          chapterSlug: slugifyChapter(key),
          topics: [top],
          completedCount: top.status === 'completed' ? 1 : 0,
        });
      }
    }

    return Array.from(groups.values());
  }, [filteredTopics]);

  // Total unique chapters across the subject
  const totalChaptersCount = useMemo(() => {
    return new Set(studioTopics.map((t) => t.chapterName || 'Core Syllabus'))
      .size;
  }, [studioTopics]);

  // Strict topic isolation. An empty topic must never borrow another topic's questions.
  const topicPracticeQuestions = useMemo<QuestionRecord[]>(() => {
    if (!selectedTopic) return [];
    if (selectedTopic.taxonomyTopicId) {
      const direct = publishedPracticeQuestions.filter(
        (q) =>
          q.topicId === selectedTopic.taxonomyTopicId ||
          q.subtopicId === selectedTopic.taxonomyTopicId,
      );
      const loaded = topicBankState.topicId === selectedTopic.taxonomyTopicId ? topicBankState.questions : [];
      const combined = [...new Map([...direct, ...loaded].map((q) => [q.id, q])).values()];
      const eligible = selectEntitledTopicQuestions(
        combined.filter((q) => q.type === 'single_choice' && q.options.length === 4),
        effectiveTier,
      );
      if (inlineAttempt?.config.topicId === selectedTopic.taxonomyTopicId && quizStarted) {
        const snapshots = selectEntitledTopicQuestions(
          inlineAttempt.questionSnapshots.map((snapshot) => ({
            ...(eligible.find((q) => q.id === snapshot.questionId) ?? eligible[0]),
            ...snapshot,
            id: snapshot.questionId,
            answer: snapshot.answerSnapshot,
          } as QuestionRecord)),
          effectiveTier,
        );
        return snapshots;
      }
      return eligible;
    }
    return [];
  }, [selectedTopic, publishedPracticeQuestions, topicBankState, inlineAttempt, quizStarted, effectiveTier]);

  const difficultyBreakdown = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    for (const q of topicPracticeQuestions) {
      if (q.difficulty === 'easy') easy += 1;
      else if (q.difficulty === 'hard') hard += 1;
      else medium += 1;
    }
    return { easy, medium, hard };
  }, [topicPracticeQuestions]);

  const syllabusMetrics = useMemo(() => {
    let totalQuestions = 0;
    let correctQuestions = 0;
    for (const item of studioTopics) {
      const topicTotal = item.questionCount > 0 ? item.questionCount : 0;
      totalQuestions += topicTotal;
      correctQuestions += Math.min(
        topicTotal,
        Math.max(0, item.correctQuestionCount),
      );
    }
    if (totalQuestions === 0) {
      return {
        totalQuestions: 0,
        correctQuestions: 0,
        percentage: 0,
      };
    }
    return {
      totalQuestions,
      correctQuestions,
      percentage: Math.min(
        100,
        Math.round((correctQuestions / totalQuestions) * 100),
      ),
    };
  }, [studioTopics]);

  const recommendedNextTopic = useMemo(() => {
    const studentTopics = (currentItem?.topics ?? []).filter(
      (top) => !top.isDeprecatedHistorical && top.status !== 'completed',
    );
    if (studentTopics.length > 0) {
      const statusRank: Record<TopicStatus, number> = {
        needs_revision: 0,
        in_progress: 1,
        not_started: 2,
        completed: 3,
      };
      const priorityRank: Record<string, number> = {
        high: 0,
        medium: 1,
        low: 2,
      };
      const sorted = [...studentTopics].sort((a, b) => {
        const sDiff = (statusRank[a.status] ?? 2) - (statusRank[b.status] ?? 2);
        if (sDiff !== 0) return sDiff;
        const pDiff =
          (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1);
        if (pDiff !== 0) return pDiff;
        return (a.order ?? 0) - (b.order ?? 0);
      });
      const best = sorted[0];
      return {
        id: best.id,
        name: best.name,
        estimatedMinutes: best.estimatedMinutes || 45,
      };
    }
    const firstIncompleteStudio =
      studioTopics.find((t) => t.status !== 'completed') ?? studioTopics[0];
    if (!firstIncompleteStudio) return null;
    return {
      id: firstIncompleteStudio.id,
      name: firstIncompleteStudio.name,
      estimatedMinutes: 45,
    };
  }, [currentItem?.topics, studioTopics]);

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    const isWorkspaceLoading =
      !currentItem && (status === 'loading' || status === 'idle');
    setEngagementContext({
      route: `/app/subjects/${subjectId ?? ''}`,
      sourceType: 'subject_engagement',
      subjectId: currentItem?.subject.id ?? subjectId ?? null,
      taxonomySubjectId: resolvedTaxonomySubjectId,
      topicId: selectedTopic?.taxonomyTopicId ?? selectedTopic?.id ?? null,
      questionId: null,
      isLoading: isWorkspaceLoading,
      isPostSubmitSummary: false,
    });
  }, [
    subjectId,
    currentItem,
    status,
    resolvedTaxonomySubjectId,
    selectedTopic,
    setEngagementContext,
  ]);

  useEffect(() => {
    return () => {
      flushActiveEngagementNow();
      clearEngagementContext('/app/subjects');
    };
  }, [clearEngagementContext]);

  if (!currentItem && (status === 'loading' || status === 'idle')) {
    return (
      <PageContainer maxWidth="full" className="flex flex-col gap-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Skeleton className="h-[520px] w-full rounded-2xl" />
          <Skeleton className="h-[520px] w-full rounded-2xl" />
        </div>
      </PageContainer>
    );
  }

  if (!currentItem) {
    return (
      <PageContainer maxWidth="full" className="flex flex-col gap-6">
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

  function syncUrlState(nextTopicId: string | null, nextTab: TopicLearningTab) {
    const nextParams = new URLSearchParams(searchParams);
    if (nextTopicId) {
      nextParams.set('topic', nextTopicId);
    }
    nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
  }

  function handleSelectTopic(topic: UnifiedStudioTopic) {
    setInlineAttempt(null);
    setSelectedTopicId(topic.id);
    setMobileExplorerOpen(false);
    setQuizStarted(false);
    setQuizCompleted(false);
    setCurrentQuestionIndex(0);
    setSelectedOptionId(null);
    setAnswerSubmitted(false);
    setLastAnswerCorrect(null);
    syncUrlState(topic.id, activeTab);
  }

  function handleSwitchTab(nextTab: TopicLearningTab) {
    setActiveTab(nextTab);
    syncUrlState(selectedTopic?.id ?? selectedTopicId, nextTab);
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
    const targetSubjectId = currentItem?.subject.id || resolvedTaxonomySubjectId;
    if (targetSubjectId) {
      navigate(
        `/app/subjects/${encodeURIComponent(targetSubjectId)}/practice`,
      );
      return;
    }
    navigate(ROUTES.subjects);
  }

  async function handleStartInlineTopicQuiz() {
    handleSwitchTab('practice');
    if (!selectedTopic?.taxonomyTopicId || !topicPracticeQuestions.length || submitLock.current) return;
    submitLock.current = true;
    try {
      const attempt = await usePracticeStore.getState().startPracticeSession({
        mode: 'topic_practice', title: `Topic workspace: ${selectedTopic.name}`,
        subjectIds: resolvedTaxonomySubjectId ? [resolvedTaxonomySubjectId] : [],
        topicId: selectedTopic.taxonomyTopicId, requestedQuestionCount: topicPracticeQuestions.length,
        timingMode: 'untimed', feedbackMode: 'immediate', shuffleQuestions: false, shuffleOptions: false,
        excludeAttemptedQuestions: false,
      });
      setInlineAttempt(attempt);
    } catch (error) {
      setTopicBankState((s) => ({ ...s, error: String(error) }));
      return;
    } finally { submitLock.current = false; }
    setQuizStarted(true);
    setQuizCompleted(false);
    setCurrentQuestionIndex(0);
    setSelectedOptionId(null);
    setAnswerSubmitted(false);
    setLastAnswerCorrect(null);
    setSessionStats({ attempted: 0, correct: 0, incorrect: 0 });
  }

  async function handleSubmitMcqAnswer() {
    const activeQuestion = topicPracticeQuestions[currentQuestionIndex];
    if (!activeQuestion || !selectedOptionId || answerSubmitted || !inlineAttempt || submitLock.current || inlineAttempt.itemStates[activeQuestion.id]?.immediateChecked) return;
    submitLock.current = true;

    const correctOptionId =
      activeQuestion.answer.kind === 'single_choice'
        ? activeQuestion.answer.correctOptionId
        : activeQuestion.options[0]?.id;

    const isCorrect = selectedOptionId === correctOptionId;
    const nextAttempted = sessionStats.attempted + 1;
    const nextCorrect = sessionStats.correct + (isCorrect ? 1 : 0);
    const nextIncorrect = sessionStats.incorrect + (isCorrect ? 0 : 1);

    try {
      const store = usePracticeStore.getState();
      await store.saveAnswer({ attemptId: inlineAttempt.id, questionId: activeQuestion.id,
        response: { kind: 'single_choice', selectedOptionId } });
      const saved = await store.checkImmediateAnswer({ attemptId: inlineAttempt.id, questionId: activeQuestion.id });
      if (!saved) throw new Error('Could not save answer.');
      setInlineAttempt(saved);
      setAnswerSubmitted(true);
      setLastAnswerCorrect(isCorrect);
      setSessionStats({ attempted: nextAttempted, correct: nextCorrect, incorrect: nextIncorrect });
      if (!isCorrect) {
        void loadRevisionEngine();
      }
    } catch (error) {
      setTopicBankState((s) => ({ ...s, error: String(error) }));
      return;
    } finally { submitLock.current = false; }

    // Automatically derive next topic status based on authoritative rules:
    // - 50/50 correct -> completed (Mastered)
    // - >=1 wrong question not redone -> needs_revision
    // - >=1 quiz played / attempted -> in_progress (Learning)
    // - 0 attempted -> not_started
    const latestStats = computeCanonicalTopicAttemptStats(
      usePracticeStore.getState().attempts,
    );
    const topicStat = selectedTopic?.taxonomyTopicId
      ? latestStats.get(selectedTopic.taxonomyTopicId)
      : undefined;

    let nextTopicStatus: TopicStatus;
    if (topicStat) {
      nextTopicStatus = topicStat.status;
    } else {
      const isMastered = nextCorrect >= REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC;
      const hasMistakes = nextIncorrect > 0;
      if (isMastered) {
        nextTopicStatus = 'completed';
      } else if (hasMistakes) {
        nextTopicStatus = 'needs_revision';
      } else if (nextAttempted > 0) {
        nextTopicStatus = 'in_progress';
      } else {
        nextTopicStatus = 'not_started';
      }
    }
    await handleUpdateSelectedTopicStatus(nextTopicStatus);
  }

  async function handleNextMcqQuestion() {
    if (!inlineAttempt || submitLock.current) return;
    submitLock.current = true;
    try {
      if (currentQuestionIndex + 1 < topicPracticeQuestions.length) {
        const saved = await usePracticeStore.getState().navigateQuestion({ attemptId: inlineAttempt.id, nextIndex: currentQuestionIndex + 1 });
        if (saved) setInlineAttempt(saved);
      } else {
        await usePracticeStore.getState().submitAttempt({ attemptId: inlineAttempt.id });
        void loadRevisionEngine();
      }
    } catch (error) {
      setTopicBankState((s) => ({ ...s, error: String(error) })); return;
    } finally { submitLock.current = false; }
    if (currentQuestionIndex + 1 < topicPracticeQuestions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setAnswerSubmitted(false);
      setLastAnswerCorrect(null);
    } else {
      setQuizCompleted(true);
      setSelectedOptionId(null);
      setAnswerSubmitted(false);
      setLastAnswerCorrect(null);
    }
  }

  function getMasteryBadgeConfig(state: TopicMasteryBadgeState) {
    switch (state) {
      case 'mastered':
        return {
          label:
            interfaceLanguage === 'hi'
              ? 'पारंगत (Mastered)'
              : 'Mastered',
          shortLabel: 'Mastered',
          className:
            'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        };
      case 'practised':
        return {
          label:
            interfaceLanguage === 'hi'
              ? 'अभ्यास किया (Practised)'
              : 'Practised',
          shortLabel: 'Practised',
          className:
            'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
        };
      case 'needs_revision':
        return {
          label:
            interfaceLanguage === 'hi'
              ? 'रिवीजन आवश्यक'
              : 'Needs Revision',
          shortLabel: 'Needs Revision',
          className:
            'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300',
        };
      case 'learning':
        return {
          label:
            interfaceLanguage === 'hi'
              ? 'सीख रहे हैं'
              : 'Learning',
          shortLabel: 'Learning',
          className:
            'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300',
        };
      case 'not_started':
      default:
        return {
          label:
            interfaceLanguage === 'hi'
              ? 'अप्रारंभित'
              : 'Not Started',
          shortLabel: 'Not Started',
          className:
            'border-border bg-surface-elevated text-foreground-subtle',
        };
    }
  }

  const activeQuestion = quizStarted && !quizCompleted ? topicPracticeQuestions[currentQuestionIndex] ?? null : null;
  const activeCorrectOptionId =
    activeQuestion?.answer.kind === 'single_choice'
      ? activeQuestion.answer.correctOptionId
      : activeQuestion?.options[0]?.id;

  const localizedIntroduction =
    isHindiContent && selectedTopic?.learningContent.introductionHi
      ? selectedTopic.learningContent.introductionHi
      : selectedTopic?.learningContent.introduction;

  const localizedConcepts =
    isHindiContent &&
    selectedTopic?.learningContent.coreConceptsHi &&
    selectedTopic.learningContent.coreConceptsHi.length > 0
      ? selectedTopic.learningContent.coreConceptsHi
      : (selectedTopic?.learningContent.coreConcepts ?? []);

  const formulasList = selectedTopic?.learningContent.formulas ?? [];
  const solvedExamplesList =
    selectedTopic?.learningContent.solvedExamples ?? [];
  const commonMistakesList =
    isHindiContent &&
    selectedTopic?.learningContent.commonMistakesHi &&
    selectedTopic.learningContent.commonMistakesHi.length > 0
      ? selectedTopic.learningContent.commonMistakesHi
      : (selectedTopic?.learningContent.commonMistakes ?? []);
  const importantFactsList =
    isHindiContent &&
    selectedTopic?.learningContent.importantFactsHi &&
    selectedTopic.learningContent.importantFactsHi.length > 0
      ? selectedTopic.learningContent.importantFactsHi
      : (selectedTopic?.learningContent.importantFacts ?? []);
  const shortcutsList =
    selectedTopic?.learningContent.shortcutsAndTricks ?? [];

  const hasLearnContent =
    Boolean(localizedIntroduction?.trim()) ||
    localizedConcepts.length > 0 ||
    formulasList.length > 0 ||
    solvedExamplesList.length > 0;

  const hasTricksContent =
    shortcutsList.length > 0 ||
    formulasList.length > 0 ||
    importantFactsList.length > 0 ||
    commonMistakesList.length > 0;

  return (
    <PageContainer maxWidth="full" className="flex flex-col gap-5 pb-14">
      {/* Top Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={ROUTES.subjects}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('subjects.workspace.backToSubjects')}
        </Link>
      </div>

      {/* AREA A: Full-Width, Compact Subject Identity Header */}
      <Card
        data-testid="subject-workspace-header"
        data-tour-target="subject-workspace.header"
        className={cn(
          'relative overflow-hidden border-2 shadow-[4px_4px_0px_rgba(15,23,42,0.06)] dark:shadow-none',
          visualTheme.heroSurfaceClass,
          visualTheme.heroBorderClass,
        )}
      >
        <CardContent className="relative flex flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 sm:items-center sm:gap-5">
              <SubjectHeroIllustration
                theme={visualTheme}
                subjectId={subject.id}
              />

              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {subject.name}
                  </h1>
                  <Badge variant="outline" className="numeric-tabular">
                    {totalChaptersCount}{' '}
                    {interfaceLanguage === 'hi' ? 'अध्याय' : 'Chapters'} ·{' '}
                    {studioTopics.length}{' '}
                    {interfaceLanguage === 'hi' ? 'टॉपिक्स' : 'Topics'}
                  </Badge>
                </div>

                <p className="max-w-3xl text-xs leading-relaxed text-foreground-soft sm:text-sm">
                  {subject.description ||
                    `Structured chapter-wise concept studio, high-speed exam shortcuts, and bilingual 4-option MCQ practice for ${subject.name}.`}
                </p>

                {recommendedNextTopic && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-foreground-soft">
                    <span className="font-semibold text-foreground">
                      Recommended next:
                    </span>
                    <span
                      data-testid="workspace-recommended-next-topic"
                      className="font-medium text-primary"
                    >
                      {recommendedNextTopic.name} (
                      {recommendedNextTopic.estimatedMinutes}m)
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Single Primary Subject-Wide Action */}
            <div
              data-tour-target="subject-workspace.actions"
              className="relative flex items-center gap-2.5 lg:shrink-0"
            >
              <Button
                type="button"
                size="md"
                data-testid="workspace-hero-practice-button"
                leadingIcon={<Play className="size-4 fill-current" />}
                onClick={handleStartSubjectPractice}
                className={visualTheme.primaryButtonClass}
              >
                {interfaceLanguage === 'hi'
                  ? 'विषय अभ्यास शुरू करें'
                  : interfaceLanguage === 'hinglish'
                    ? 'Subject Practice Start Karein'
                    : 'Start Subject Practice'}
              </Button>
            </div>
          </div>

          {/* Compact Syllabus Progress Strip */}
          {syllabusMetrics.totalQuestions > 0 && (
            <div
              data-testid="hero-syllabus-progress"
              data-tour-target="subject-workspace.progress"
              className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-white/85 px-3.5 py-2.5 dark:bg-slate-900/75"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {t('subjects.workspace.hero.syllabusProgressLabel')}
                </span>
                <span className="font-semibold text-foreground numeric-tabular">
                  {interfaceLanguage === 'hi'
                    ? `${syllabusMetrics.correctQuestions} / ${syllabusMetrics.totalQuestions} प्रश्न सही · ${syllabusMetrics.percentage}%`
                    : `${syllabusMetrics.correctQuestions} / ${syllabusMetrics.totalQuestions} questions correct · ${syllabusMetrics.percentage}%`}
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

      {/* Mobile Topic Switcher Bar (Visible on <lg screens so Learning Canvas stays primary) */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-soft">
            {interfaceLanguage === 'hi'
              ? 'चयनित टॉपिक'
              : interfaceLanguage === 'hinglish'
                ? 'Selected Topic'
                : 'Active Topic'}
          </p>
          <p className="truncate font-heading text-sm font-extrabold text-foreground">
            {selectedTopic
              ? isHindiContent && selectedTopic.nameHi
                ? selectedTopic.nameHi
                : selectedTopic.name
              : 'Select Topic'}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setMobileExplorerOpen((prev) => !prev)}
        >
          <Layers className="mr-1.5 size-4" />
          {mobileExplorerOpen
            ? interfaceLanguage === 'hi'
              ? 'टॉपिक सूची छुपाएँ'
              : 'Hide Topics'
            : interfaceLanguage === 'hi'
              ? `टॉपिक्स (${studioTopics.length})`
              : `Browse Topics (${studioTopics.length})`}
        </Button>
      </div>

      {/* DESKTOP LEARNING STUDIO: Compact Left Topic Explorer (330–380px on desktop) + Wide Right Learning Canvas (minmax(0, 1fr)) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* AREA B: Left-Side Compact Topic Explorer */}
        <Card
          data-testid="subject-topic-explorer"
          data-tour-target="subject-workspace.chapters"
          className={cn(
            'flex flex-col gap-3.5 border-border bg-surface p-4 lg:sticky lg:top-20 lg:h-[calc(100vh-5.5rem)] lg:max-h-[calc(100vh-5.5rem)] lg:overflow-hidden',
            !mobileExplorerOpen && 'hidden lg:flex',
          )}
        >
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="font-heading text-sm font-extrabold uppercase tracking-wider text-foreground">
                {interfaceLanguage === 'hi'
                  ? 'टॉपिक एक्सप्लोरर'
                  : 'Topic Explorer'}
              </h2>
              <p className="text-[11px] text-foreground-soft">
                {totalChaptersCount}{' '}
                {interfaceLanguage === 'hi' ? 'अध्याय' : 'Chapters'} ·{' '}
                {studioTopics.length}{' '}
                {interfaceLanguage === 'hi' ? 'टॉपिक्स' : 'Topics'}
              </p>
            </div>
            <Badge variant="outline" className="numeric-tabular">
              {studioTopics.length} Topics
            </Badge>
          </div>

          {/* Compact Topic Search & Status Filter */}
          <div className="flex flex-col gap-2 shrink-0">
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
                placeholder={
                  interfaceLanguage === 'hi'
                    ? 'अध्याय या टॉपिक खोजें...'
                    : 'Search chapter or topic...'
                }
                className="h-9 pl-9 text-xs"
              />
            </div>

            <div
              role="group"
              aria-label="Filter topics by status"
              className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-background p-1"
            >
              {(
                [
                  {
                    key: 'all',
                    label: interfaceLanguage === 'hi' ? 'सभी' : 'All Topics',
                  },
                  {
                    key: 'in_progress',
                    label: interfaceLanguage === 'hi' ? 'जारी' : 'In Progress',
                  },
                  {
                    key: 'completed',
                    label: interfaceLanguage === 'hi' ? 'पूरे' : 'Completed',
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-label={tab.label}
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    'rounded-lg px-2 py-1.5 text-center text-[11px] font-bold transition-colors truncate',
                    statusFilter === tab.key
                      ? 'bg-primary text-background shadow-xs'
                      : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Independently Scrollable Chapter-Grouped Topic List */}
          {chapterGroups.length === 0 ? (
            <div
              data-testid="syllabus-empty-state"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-8 text-center"
            >
              <Compass className="size-5 text-foreground-subtle" />
              <p className="text-xs font-bold text-foreground">
                No matching topics found
              </p>
              <p className="text-[11px] text-foreground-soft">
                Try clearing your topic search or filter.
              </p>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1 overscroll-contain">
              {chapterGroups.map((group) => {
                const isCollapsed = Boolean(
                  collapsedChapters[group.chapterName],
                );
                return (
                  <div
                    key={group.chapterName}
                    data-testid={`chapter-group-${group.chapterSlug}`}
                    className="overflow-hidden rounded-xl border border-border bg-background/60 shrink-0"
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
                      className="flex w-full items-center justify-between gap-2 bg-surface-elevated/90 px-3 py-2 text-left transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        {isCollapsed ? (
                          <ChevronRight className="size-3.5 shrink-0 text-foreground-soft" />
                        ) : (
                          <ChevronDown className="size-3.5 shrink-0 text-foreground-soft" />
                        )}
                        <span className="truncate font-heading text-[11px] font-extrabold uppercase tracking-wider text-foreground">
                          {isHindiContent && group.chapterNameHi
                            ? group.chapterNameHi
                            : group.chapterName}
                        </span>
                      </div>
                      <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[10px] font-bold text-foreground-soft numeric-tabular">
                        {group.completedCount}/{group.topics.length}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="divide-y divide-border/60">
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
                                'group flex w-full items-center justify-between gap-2.5 px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40',
                                isSelected
                                  ? 'border-l-4 border-l-primary bg-primary/10 font-bold text-foreground dark:bg-primary/15'
                                  : 'text-foreground hover:bg-surface-hover/80',
                              )}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <span
                                  className={cn(
                                    'size-2 shrink-0 rounded-full',
                                    top.masteryState === 'mastered'
                                      ? 'bg-emerald-500'
                                      : top.masteryState === 'practised'
                                        ? 'bg-sky-500'
                                        : top.masteryState === 'needs_revision'
                                          ? 'bg-rose-500'
                                          : top.masteryState === 'learning'
                                            ? 'bg-amber-500'
                                            : 'bg-border-strong',
                                  )}
                                />
                                <span className="text-xs font-medium leading-snug break-words transition-colors group-hover:text-primary">
                                  {isHindiContent && top.nameHi
                                    ? top.nameHi
                                    : top.name}
                                </span>
                              </div>

                              {top.masteryState !== 'not_started' && (
                                <span
                                  className={cn(
                                    'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold',
                                    badge.className,
                                  )}
                                >
                                  {badge.shortLabel}
                                </span>
                              )}

                              {top.studentTopicId && top.studentTopicId !== top.id && (
                                <span
                                  data-testid={`topic-start-focus-${top.studentTopicId}`}
                                  className="sr-only"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!subject) return;
                                    navigate(
                                      `${ROUTES.focus}?subjectId=${encodeURIComponent(
                                        subject.id,
                                      )}&topicId=${encodeURIComponent(top.studentTopicId!)}`,
                                    );
                                  }}
                                />
                              )}
                              <span
                                data-testid={`topic-start-focus-${top.id}`}
                                className="sr-only"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!subject) return;
                                  navigate(
                                    `${ROUTES.focus}?subjectId=${encodeURIComponent(
                                      subject.id,
                                    )}&topicId=${encodeURIComponent(top.studentTopicId || top.id)}`,
                                  );
                                }}
                              />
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

        {/* AREA C: Right-Side Full-Width Learning Canvas (minmax(0, 1fr)) */}
        <Card
          data-testid="topic-learning-studio"
          className="flex min-w-0 flex-col gap-6 border-2 border-border bg-surface p-5 shadow-[4px_4px_0px_rgba(15,23,42,0.05)] sm:p-7 dark:shadow-none"
        >
          {!selectedTopic ? (
            <EmptyState
              icon={<BookOpen className="size-6" />}
              title="Select a topic to begin learning"
              description="Choose any topic from the Topic Explorer on the left to read structured concept notes, shortcuts, and practice 4-option MCQs."
            />
          ) : (
            <>
              {/* Active Topic Studio Header */}
              <div className="flex flex-col gap-4 border-b border-border pb-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider',
                        visualTheme.accentSubtleBgClass,
                      )}
                    >
                      {isHindiContent && selectedTopic.chapterNameHi
                        ? selectedTopic.chapterNameHi
                        : selectedTopic.chapterName}
                    </span>
                    <span
                      className={cn(
                        'rounded-md border px-2.5 py-1 text-xs font-bold',
                        getMasteryBadgeConfig(selectedTopic.masteryState)
                          .className,
                      )}
                    >
                      {getMasteryBadgeConfig(selectedTopic.masteryState).label}
                    </span>
                    {selectedTopic.applicableExams.slice(0, 4).map((exam) => (
                      <Badge
                        key={exam}
                        variant="outline"
                        className="text-[11px] font-semibold"
                      >
                        {exam}
                      </Badge>
                    ))}
                  </div>

                  <h2
                    data-testid="selected-topic-heading"
                    className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
                  >
                    {isHindiContent && selectedTopic.nameHi
                      ? selectedTopic.nameHi
                      : selectedTopic.name}
                  </h2>
                </div>

                {/* Focus Mode Navigation Action */}
                <div className="flex items-center gap-2 xl:shrink-0">
                  <FocusModeButton
                    size="sm"
                    dataTestId="topic-focus-mode-button"
                    subjectId={subject.id}
                    topicId={
                      selectedTopic
                        ? selectedTopic.studentTopicId || selectedTopic.id
                        : undefined
                    }
                  />
                </div>
              </div>

              {/* PART 3: Full-Size Desktop Segmented Tab Bar (Learn | Tricks & Important Points | Practice) */}
              <div
                role="tablist"
                aria-label="Topic learning sections"
                className="grid grid-cols-1 gap-2 rounded-2xl border-2 border-border bg-background p-1.5 sm:grid-cols-3"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'learn'}
                  data-testid="topic-tab-learn"
                  onClick={() => handleSwitchTab('learn')}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') handleSwitchTab('tricks');
                  }}
                  className={cn(
                    'flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-extrabold transition-all sm:text-base',
                    activeTab === 'learn'
                      ? 'border border-slate-900/15 bg-primary text-background shadow-sm dark:border-white/15'
                      : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  <BookOpen className="size-4 shrink-0" />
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
                  onClick={() => handleSwitchTab('tricks')}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') handleSwitchTab('learn');
                    if (e.key === 'ArrowRight') handleSwitchTab('practice');
                  }}
                  className={cn(
                    'flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-extrabold transition-all sm:text-base',
                    activeTab === 'tricks'
                      ? 'border border-slate-900/15 bg-primary text-background shadow-sm dark:border-white/15'
                      : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  <Zap className="size-4 shrink-0" />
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
                  onClick={() => handleSwitchTab('practice')}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') handleSwitchTab('tricks');
                  }}
                  className={cn(
                    'flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-extrabold transition-all sm:text-base',
                    activeTab === 'practice'
                      ? 'border border-slate-900/15 bg-primary text-background shadow-sm dark:border-white/15'
                      : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  <Target className="size-4 shrink-0" />
                  <span>
                    {interfaceLanguage === 'hi'
                      ? `अभ्यास (${topicPracticeQuestions.length || selectedTopic?.questionCount || 0})`
                      : `Practice (${topicPracticeQuestions.length || selectedTopic?.questionCount || 0})`}
                  </span>
                </button>
              </div>

              {/* PART 4: DESKTOP-FIRST LEARN EXPERIENCE */}
              {activeTab === 'learn' && (
                <div
                  data-testid="topic-panel-learn"
                  className="flex flex-col gap-6"
                >
                  {!hasLearnContent ? (
                    <EmptyState
                      icon={<BookOpen className="size-6" />}
                      title={
                        interfaceLanguage === 'hi'
                          ? 'इस टॉपिक के लिए अध्ययन सामग्री तैयार की जा रही है।'
                          : 'Learning material is being prepared for this topic.'
                      }
                      description={
                        interfaceLanguage === 'hi'
                          ? 'आप अन्य टॉपिक्स का अध्ययन कर सकते हैं या अभ्यास टैब में उपलब्ध प्रश्नों को हल कर सकते हैं।'
                          : 'Explore adjacent syllabus topics or switch to the Practice tab to attempt published MCQs.'
                      }
                    />
                  ) : (
                    <>
                      {/* 1. Topic Introduction & Learning Objective */}
                      <section className="rounded-2xl border border-border bg-surface-elevated/60 p-5 sm:p-6">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-primary">
                            <BookOpen className="size-4" />
                            <span>
                              {interfaceLanguage === 'hi'
                                ? 'टॉपिक परिचय और मुख्य उद्देश्य'
                                : 'Topic Introduction & Learning Scope'}
                            </span>
                          </h3>
                          <span className="text-xs font-semibold text-foreground-soft">
                            {isHindiContent && selectedTopic.chapterNameHi
                              ? selectedTopic.chapterNameHi
                              : selectedTopic.chapterName}
                          </span>
                        </div>
                        <p
                          lang={isHindiContent ? 'hi' : 'en'}
                          className="text-sm leading-relaxed text-foreground sm:text-base"
                        >
                          {localizedIntroduction}
                        </p>
                      </section>

                      {/* 2. Desktop Two-Column Split: Core Concept Explanations + Formula/Rule Reference Deck */}
                      <div
                        className={cn(
                          'grid grid-cols-1 gap-6',
                          formulasList.length > 0 && 'xl:grid-cols-12',
                        )}
                      >
                        {/* Main Concept Reading Column */}
                        {localizedConcepts.length > 0 && (
                          <section
                            className={cn(
                              'flex flex-col gap-4 rounded-2xl border border-border bg-background/70 p-5 sm:p-6',
                              formulasList.length > 0
                                ? 'xl:col-span-7'
                                : 'xl:col-span-12',
                            )}
                          >
                            <div className="border-b border-border pb-3">
                              <h3 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
                                {interfaceLanguage === 'hi'
                                  ? 'मुख्य अवधारणाएँ और सिद्धांत (Core Concepts)'
                                  : 'Core Concepts, Rules & Theoretical Framework'}
                              </h3>
                              <p className="text-xs text-foreground-soft">
                                {interfaceLanguage === 'hi'
                                  ? 'प्रतियोगी परीक्षाओं के लिए व्यवस्थित अवधारणा विश्लेषण'
                                  : 'Structured conceptual breakdown for competitive examinations'}
                              </p>
                            </div>

                            <div className="divide-y divide-border/70">
                              {localizedConcepts.map((concept, idx) => (
                                <article
                                  key={idx}
                                  className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                                >
                                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary/15 font-mono text-xs font-extrabold text-primary">
                                    {String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <p
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="text-sm leading-relaxed text-foreground sm:text-[15px]"
                                  >
                                    {concept}
                                  </p>
                                </article>
                              ))}
                            </div>
                          </section>
                        )}

                        {/* Side-by-Side Formula & Standard Reference Panel on Desktop */}
                        {formulasList.length > 0 && (
                          <aside
                            className={cn(
                              'flex flex-col gap-4 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-5 sm:p-6',
                              localizedConcepts.length > 0
                                ? 'xl:col-span-5'
                                : 'xl:col-span-12',
                            )}
                          >
                            <div className="border-b border-sky-500/20 pb-3">
                              <h3 className="flex items-center gap-2 font-heading text-base font-extrabold text-sky-800 dark:text-sky-300">
                                <FileCode2 className="size-4 shrink-0" />
                                <span>
                                  {interfaceLanguage === 'hi'
                                    ? 'महत्वपूर्ण सूत्र और मानक नियम'
                                    : 'Formulas & Standard Reference'}
                                </span>
                              </h3>
                              <p className="text-xs text-foreground-soft">
                                {interfaceLanguage === 'hi'
                                  ? 'त्वरित संशोधन के लिए मुख्य समीकरण और नियम'
                                  : 'Key mathematical identities, syntax & governing rules'}
                              </p>
                            </div>

                            <div className="flex flex-col gap-3">
                              {formulasList.map((f) => (
                                <div
                                  key={f.id}
                                  className="flex flex-col gap-2 rounded-xl border border-sky-500/25 bg-surface p-3.5 shadow-2xs"
                                >
                                  <span
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="font-heading text-xs font-extrabold text-sky-700 dark:text-sky-300"
                                  >
                                    {isHindiContent && f.titleHi
                                      ? f.titleHi
                                      : f.title}
                                  </span>
                                  <code className="overflow-x-auto rounded-lg border border-border/80 bg-surface-elevated px-3 py-2 font-mono text-xs font-bold text-foreground sm:text-sm">
                                    {f.expression}
                                  </code>
                                  {(f.note || f.noteHi) && (
                                    <span
                                      lang={isHindiContent ? 'hi' : 'en'}
                                      className="text-xs leading-relaxed text-foreground-soft"
                                    >
                                      {isHindiContent && f.noteHi
                                        ? f.noteHi
                                        : f.note}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </aside>
                        )}
                      </div>

                      {/* 3. Wide Worked Examples Section */}
                      {solvedExamplesList.length > 0 && (
                        <section className="flex flex-col gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 pb-3">
                            <div>
                              <h3 className="font-heading text-base font-extrabold text-emerald-800 dark:text-emerald-300 sm:text-lg">
                                {interfaceLanguage === 'hi'
                                  ? 'हल किए गए परीक्षा उदाहरण (Worked Examples)'
                                  : 'Solved Examination Examples & Step-by-Step Deductions'}
                              </h3>
                              <p className="text-xs text-foreground-soft">
                                {interfaceLanguage === 'hi'
                                  ? 'चरणबद्ध व्याख्या के साथ परीक्षा पैटर्न के उदाहरण'
                                  : 'Walkthrough of standard exam problems with step-by-step verification'}
                              </p>
                            </div>
                            <Badge variant="outline" className="numeric-tabular">
                              {solvedExamplesList.length}{' '}
                              {interfaceLanguage === 'hi'
                                ? 'उदाहरण'
                                : 'Worked Examples'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                            {solvedExamplesList.map((ex, idx) => (
                              <div
                                key={ex.id}
                                className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/25 bg-surface p-4 shadow-2xs sm:p-5"
                              >
                                <div className="space-y-2">
                                  <span className="inline-flex rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                                    {interfaceLanguage === 'hi'
                                      ? `उदाहरण ${idx + 1}`
                                      : `Example ${idx + 1}`}
                                  </span>
                                  <p
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="font-heading text-sm font-bold leading-relaxed text-foreground sm:text-base"
                                  >
                                    {isHindiContent && ex.questionHi
                                      ? ex.questionHi
                                      : ex.question}
                                  </p>
                                </div>
                                <div
                                  lang={isHindiContent ? 'hi' : 'en'}
                                  className="whitespace-pre-line rounded-lg border-l-4 border-emerald-500 bg-surface-elevated/80 p-3.5 text-xs leading-relaxed text-foreground sm:text-sm"
                                >
                                  {isHindiContent && ex.solutionHi
                                    ? ex.solutionHi
                                    : ex.solution}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* 4. Important Notes & Exam Pitfalls Highlight */}
                      {(importantFactsList.length > 0 ||
                        commonMistakesList.length > 0) && (
                        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                          {importantFactsList.length > 0 && (
                            <section className="space-y-3 rounded-2xl border border-violet-500/30 bg-violet-500/5 p-5">
                              <h3 className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                                <ListChecks className="size-4" />
                                <span>
                                  {interfaceLanguage === 'hi'
                                    ? 'महत्वपूर्ण परीक्षा तथ्य (Important Notes)'
                                    : 'Important Examination Facts & Notes'}
                                </span>
                              </h3>
                              <ul className="space-y-2 text-xs leading-relaxed text-foreground sm:text-sm">
                                {importantFactsList.map((fact, fIdx) => (
                                  <li
                                    key={fIdx}
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="flex items-start gap-2.5"
                                  >
                                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-violet-500" />
                                    <span>{fact}</span>
                                  </li>
                                ))}
                              </ul>
                            </section>
                          )}

                          {commonMistakesList.length > 0 && (
                            <section className="space-y-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5">
                              <h3 className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                <AlertTriangle className="size-4" />
                                <span>
                                  {interfaceLanguage === 'hi'
                                    ? 'सामान्य परीक्षा गलतियाँ (Common Mistakes)'
                                    : 'Common Exam Mistakes to Avoid'}
                                </span>
                              </h3>
                              <ul className="space-y-2 text-xs leading-relaxed text-foreground sm:text-sm">
                                {commonMistakesList.map((mistake, mIdx) => (
                                  <li
                                    key={mIdx}
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="flex items-start gap-2.5"
                                  >
                                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-rose-500" />
                                    <span>{mistake}</span>
                                  </li>
                                ))}
                              </ul>
                            </section>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* PART 5: VISUALLY DISTINCTIVE TRICKS & IMPORTANT POINTS TAB */}
              {activeTab === 'tricks' && (
                <div
                  data-testid="topic-panel-tricks"
                  className="flex flex-col gap-6"
                >
                  {!hasTricksContent ? (
                    <EmptyState
                      icon={<Zap className="size-6" />}
                      title={
                        interfaceLanguage === 'hi'
                          ? 'इस टॉपिक के लिए महत्वपूर्ण ट्रिक्स और नोट्स तैयार किए जा रहे हैं।'
                          : 'Important tricks and notes are being prepared for this topic.'
                      }
                      description={
                        interfaceLanguage === 'hi'
                          ? 'अवधारणाओं को पढ़ने के लिए सीखें (Learn) टैब देखें या अभ्यास टैब में प्रश्न हल करें।'
                          : 'Use the Learn tab for complete conceptual notes or switch to Practice to solve MCQs.'
                      }
                    />
                  ) : (
                    <>
                      {/* 1. Formula Reference Cards (2-Column Quick Reference Grid) */}
                      {formulasList.length > 0 && (
                        <section className="flex flex-col gap-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
                                {interfaceLanguage === 'hi'
                                  ? 'त्वरित सूत्र संदर्भ (Formula Reference Sheet)'
                                  : 'Pinned Formula & Rule Reference Sheet'}
                              </h3>
                              <p className="text-xs text-foreground-soft">
                                {interfaceLanguage === 'hi'
                                  ? 'परीक्षा से ठीक पहले रिवाइज करने योग्य मुख्य सूत्र'
                                  : 'High-contrast mathematical expressions and direct identities'}
                              </p>
                            </div>
                            <Badge variant="outline" className="numeric-tabular">
                              {formulasList.length}{' '}
                              {interfaceLanguage === 'hi' ? 'सूत्र' : 'Formulas'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {formulasList.map((f, fIdx) => (
                              <div
                                key={f.id}
                                className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-sky-500/30 bg-sky-500/5 p-4 sm:p-5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="font-heading text-xs font-extrabold uppercase tracking-wider text-sky-800 dark:text-sky-300"
                                  >
                                    {isHindiContent && f.titleHi
                                      ? f.titleHi
                                      : f.title}
                                  </span>
                                  <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                    F-{String(fIdx + 1).padStart(2, '0')}
                                  </span>
                                </div>
                                <code className="overflow-x-auto rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-xs font-bold text-foreground sm:text-sm">
                                  {f.expression}
                                </code>
                                {(f.note || f.noteHi) && (
                                  <p
                                    lang={isHindiContent ? 'hi' : 'en'}
                                    className="text-xs leading-relaxed text-foreground-soft"
                                  >
                                    {isHindiContent && f.noteHi
                                      ? f.noteHi
                                      : f.note}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* 2. High-Speed Shortcuts & Elimination Tricks (2-Column Numbered Grid) */}
                      {shortcutsList.length > 0 && (
                        <section className="flex flex-col gap-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
                                {interfaceLanguage === 'hi'
                                  ? 'तेज़ परीक्षा शॉर्टकट और ट्रिक्स (Shortcuts & Tricks)'
                                  : 'High-Speed Exam Shortcuts & Option Elimination Rules'}
                              </h3>
                              <p className="text-xs text-foreground-soft">
                                {interfaceLanguage === 'hi'
                                  ? 'कम समय में सटीक विकल्प चुनने की तकनीकें'
                                  : 'Actionable time-saving heuristics for objective 4-option papers'}
                              </p>
                            </div>
                            <Badge variant="outline" className="numeric-tabular">
                              {shortcutsList.length}{' '}
                              {interfaceLanguage === 'hi'
                                ? 'ट्रिक्स'
                                : 'Shortcuts'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {shortcutsList.map((sc, idx) => (
                              <div
                                key={sc.id}
                                className="flex flex-col gap-2.5 rounded-2xl border-2 border-amber-500/35 bg-amber-500/8 p-4 sm:p-5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-amber-500 text-xs font-extrabold text-slate-950">
                                      #{idx + 1}
                                    </span>
                                    <span
                                      lang={isHindiContent ? 'hi' : 'en'}
                                      className="font-heading text-sm font-extrabold text-amber-900 dark:text-amber-200"
                                    >
                                      {isHindiContent && sc.titleHi
                                        ? sc.titleHi
                                        : sc.title}
                                    </span>
                                  </div>
                                  <span className="rounded-md border border-amber-500/30 bg-surface px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                    {sc.category ?? 'shortcut'}
                                  </span>
                                </div>
                                <p
                                  lang={isHindiContent ? 'hi' : 'en'}
                                  className="text-xs leading-relaxed text-foreground sm:text-sm"
                                >
                                  {isHindiContent && sc.ruleHi
                                    ? sc.ruleHi
                                    : sc.rule}
                                </p>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* 3. Important Facts & Must-Remember Rules + 4. Common Mistakes & Traps */}
                      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        {importantFactsList.length > 0 && (
                          <section className="flex flex-col gap-3 rounded-2xl border-2 border-violet-500/30 bg-violet-500/5 p-5">
                            <h3 className="font-heading text-sm font-extrabold uppercase tracking-wider text-violet-800 dark:text-violet-300">
                              {interfaceLanguage === 'hi'
                                ? 'परीक्षा के लिए अति-महत्वपूर्ण बिंदु (Important Facts)'
                                : 'Must-Remember Points & One-Line Revision Facts'}
                            </h3>
                            <div className="grid grid-cols-1 gap-2.5">
                              {importantFactsList.map((pt, idx) => (
                                <div
                                  key={idx}
                                  lang={isHindiContent ? 'hi' : 'en'}
                                  className="flex items-start gap-3 rounded-xl border border-violet-500/20 bg-surface p-3 text-xs leading-relaxed text-foreground sm:text-sm"
                                >
                                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded bg-violet-500/15 font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300">
                                    {idx + 1}
                                  </span>
                                  <span>{pt}</span>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                        {commonMistakesList.length > 0 && (
                          <section className="flex flex-col gap-3 rounded-2xl border-2 border-rose-500/35 bg-rose-500/5 p-5">
                            <h3 className="flex items-center gap-2 font-heading text-sm font-extrabold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                              <AlertTriangle className="size-4 shrink-0" />
                              <span>
                                {interfaceLanguage === 'hi'
                                  ? 'सामान्य गलतियाँ और परीक्षा ट्रैप (Exam Traps)'
                                  : 'Common Mistakes & Examination Traps'}
                              </span>
                            </h3>
                            <div className="grid grid-cols-1 gap-2.5">
                              {commonMistakesList.map((trap, idx) => (
                                <div
                                  key={idx}
                                  lang={isHindiContent ? 'hi' : 'en'}
                                  className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-surface p-3 text-xs leading-relaxed text-foreground sm:text-sm"
                                >
                                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded bg-rose-500/15 font-mono text-[11px] font-bold text-rose-700 dark:text-rose-300">
                                    !
                                  </span>
                                  <span>{trap}</span>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* PART 6: FULL-SIZE PRACTICE TAB EXPERIENCE (4-Option Single-Correct MCQ Studio) */}
              {activeTab === 'practice' && (
                <div
                  data-testid="topic-panel-practice"
                  className="flex flex-col gap-6"
                >
                  {/* Practice Overview & Difficulty Distribution Header */}
                  {topicBankState.loading && <p role="status">{isHindiContent ? 'प्रश्न लोड हो रहे हैं…' : 'Loading topic questions…'}</p>}
                  {topicBankState.error && <div role="alert" className="flex items-center gap-3 text-destructive">
                    <p>{isHindiContent ? 'प्रश्न लोड या सहेज नहीं सके। फिर प्रयास करें।' : 'Could not load or save topic practice. Please try again.'}</p>
                    <Button size="sm" variant="outline" onClick={() => setTopicBankRetry((n) => n + 1)}>{isHindiContent ? 'फिर प्रयास करें' : 'Retry'}</Button>
                  </div>}
                  <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface-elevated/70 p-5 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
                          {isHindiContent && selectedTopic.nameHi
                            ? selectedTopic.nameHi
                            : selectedTopic.name}{' '}
                          -{' '}
                          {interfaceLanguage === 'hi'
                            ? '4-विकल्प MCQ अभ्यास'
                            : '4-Option MCQ Practice'}
                        </h3>
                        <Badge variant="primary" className="numeric-tabular">
                          {topicPracticeQuestions.length}{' '}
                          {interfaceLanguage === 'hi'
                            ? 'प्रकाशित प्रश्न'
                            : 'Available MCQs'}
                        </Badge>
                        <UsageLimitIndicator
                          isPro={isProMember}
                          used={
                            isProMember
                              ? PRO_TOPIC_QUESTION_LIMIT
                              : Math.min(topicPracticeQuestions.length || FREE_TOPIC_QUESTION_LIMIT, FREE_TOPIC_QUESTION_LIMIT)
                          }
                          max={PRO_TOPIC_QUESTION_LIMIT}
                          label={
                            isProMember
                              ? t('membership.usage.topicQuestions.pro', {
                                  total: PRO_TOPIC_QUESTION_LIMIT,
                                })
                              : t('membership.usage.topicQuestions.free', {
                                  available:
                                    topicPracticeQuestions.length > 0
                                      ? topicPracticeQuestions.length
                                      : FREE_TOPIC_QUESTION_LIMIT,
                                  total: PRO_TOPIC_QUESTION_LIMIT,
                                })
                          }
                          onExplorePro={() =>
                            openProFeatureDialog('full_topic_question_bank')
                          }
                        />
                      </div>
                      <p className="text-xs text-foreground-soft sm:text-sm">
                        {interfaceLanguage === 'hi'
                          ? 'प्रत्येक प्रश्न में 4 विकल्प (A, B, C, D) और एक सही उत्तर है। उत्तर की पुष्टि करने पर विस्तृत व्याख्या देखें।'
                          : 'Standardized 4-option (A, B, C, D) single-correct-answer competitive exam questions with instant verification and explanations.'}
                      </p>

                      {/* Actual Difficulty Distribution Pills */}
                      {topicPracticeQuestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                          <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300 numeric-tabular">
                            Easy: {difficultyBreakdown.easy}
                          </span>
                          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300 numeric-tabular">
                            Medium: {difficultyBreakdown.medium}
                          </span>
                          <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-300 numeric-tabular">
                            Hard: {difficultyBreakdown.hard}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                      {!quizStarted && topicPracticeQuestions.length > 0 && (
                        <Button
                          type="button"
                          size="md"
                          data-testid="start-topic-practice-btn"
                          leadingIcon={<Play className="size-4 fill-current" />}
                          onClick={handleStartInlineTopicQuiz}
                        >
                          {interfaceLanguage === 'hi'
                            ? 'अभ्यास शुरू करें'
                            : 'Start Practice'}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleStartSubjectPractice}
                      >
                        {interfaceLanguage === 'hi'
                          ? 'संपूर्ण प्रैक्टिस एरीना'
                          : 'Full Practice Arena'}
                        <ArrowRight className="ml-1 size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Practice Completion Summary Card */}
                  {quizCompleted && (
                    <div
                      data-testid="topic-practice-summary"
                      className="flex flex-col gap-4 rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/8 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500 text-white">
                            <Trophy className="size-6" />
                          </div>
                          <div>
                            <h4 className="font-heading text-lg font-extrabold text-foreground">
                              {interfaceLanguage === 'hi'
                                ? 'टॉपिक अभ्यास पूर्ण!'
                                : 'Topic Practice Completed!'}
                            </h4>
                            <p className="text-xs text-foreground-soft">
                              {isHindiContent && selectedTopic.nameHi
                                ? selectedTopic.nameHi
                                : selectedTopic.name}
                            </p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          leadingIcon={<RotateCcw className="size-4" />}
                          onClick={handleStartInlineTopicQuiz}
                        >
                          {interfaceLanguage === 'hi'
                            ? 'पुनः अभ्यास करें'
                            : 'Practice Again'}
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-border bg-surface p-3.5">
                          <span className="text-[11px] font-bold uppercase text-foreground-soft">
                            {interfaceLanguage === 'hi'
                              ? 'कुल प्रयास'
                              : 'Questions Attempted'}
                          </span>
                          <p className="mt-1 font-heading text-xl font-extrabold text-foreground numeric-tabular">
                            {sessionStats.attempted}
                          </p>
                        </div>
                        <div className="rounded-xl border border-emerald-500/30 bg-surface p-3.5">
                          <span className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            {interfaceLanguage === 'hi'
                              ? 'सही उत्तर'
                              : 'Correct Answers'}
                          </span>
                          <p className="mt-1 font-heading text-xl font-extrabold text-emerald-600 dark:text-emerald-400 numeric-tabular">
                            {sessionStats.correct}
                          </p>
                        </div>
                        <div className="rounded-xl border border-rose-500/30 bg-surface p-3.5">
                          <span className="text-[11px] font-bold uppercase text-rose-700 dark:text-rose-300">
                            {interfaceLanguage === 'hi'
                              ? 'गलत उत्तर'
                              : 'Incorrect Answers'}
                          </span>
                          <p className="mt-1 font-heading text-xl font-extrabold text-rose-600 dark:text-rose-400 numeric-tabular">
                            {sessionStats.incorrect}
                          </p>
                        </div>
                        <div className="rounded-xl border border-primary/30 bg-surface p-3.5">
                          <span className="text-[11px] font-bold uppercase text-primary">
                            {interfaceLanguage === 'hi'
                              ? 'सटीकता (Accuracy)'
                              : 'Accuracy %'}
                          </span>
                          <p className="mt-1 font-heading text-xl font-extrabold text-primary numeric-tabular">
                            {sessionStats.attempted > 0
                              ? Math.round(
                                  (sessionStats.correct /
                                    sessionStats.attempted) *
                                    100,
                                )
                              : 0}
                            %
                          </p>
                        </div>
                      </div>

                      {!isProMember && (
                        <UpgradePrompt
                          featureKey="full_topic_question_bank"
                          title={t('membership.prompt.topicBank.title')}
                          description={t('membership.prompt.topicBank.description')}
                        />
                      )}
                    </div>
                  )}

                  {/* Interactive 4-Option MCQ Studio Card */}
                  {activeQuestion ? (
                    <div
                      data-testid="inline-topic-mcq-card"
                      className="flex flex-col gap-5 rounded-2xl border-2 border-border bg-background/70 p-5 sm:p-6"
                    >
                      {/* Question Progress & Metadata Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5 text-xs text-foreground-soft">
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-lg bg-primary/12 px-2.5 py-1 font-heading text-xs font-extrabold text-primary numeric-tabular">
                            Question {currentQuestionIndex + 1} of{' '}
                            {topicPracticeQuestions.length}
                          </span>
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
                        </div>

                        {sessionStats.attempted > 0 && (
                          <div className="flex items-center gap-3 font-semibold text-foreground numeric-tabular">
                            <span>
                              Score: {sessionStats.correct}/
                              {sessionStats.attempted}
                            </span>
                            <span className="text-primary">
                              (
                              {Math.round(
                                (sessionStats.correct /
                                  sessionStats.attempted) *
                                  100,
                              )}
                              % Accuracy)
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Question Statement */}
                      <p
                        lang={isHindiContent ? 'hi' : 'en'}
                        data-testid="inline-mcq-statement"
                        className="whitespace-pre-line font-heading text-base font-bold leading-relaxed text-foreground sm:text-lg"
                      >
                        {isHindiContent && activeQuestion.statementHi
                          ? activeQuestion.statementHi
                          : activeQuestion.statement}
                      </p>

                      {/* 4 Options (A, B, C, D) - 2-Column Desktop Grid, 1-Column Mobile Stack */}
                      <div
                        role="radiogroup"
                        aria-label="MCQ Options"
                        className="grid grid-cols-1 gap-3 md:grid-cols-2"
                      >
                        {activeQuestion.options.slice(0, 4).map((opt, idx) => {
                          const optionLetter = String.fromCharCode(65 + idx);
                          const isSelected = selectedOptionId === opt.id;
                          const isCorrectOption =
                            opt.id === activeCorrectOptionId;

                          let optionStyle =
                            'border-border bg-surface hover:border-primary/50 hover:bg-surface-hover text-foreground';
                          if (answerSubmitted) {
                            if (isCorrectOption) {
                              optionStyle =
                                'border-2 border-emerald-500 bg-emerald-500/12 text-foreground font-semibold';
                            } else if (isSelected && !isCorrectOption) {
                              optionStyle =
                                'border-2 border-rose-500 bg-rose-500/12 text-foreground';
                            }
                          } else if (isSelected) {
                            optionStyle =
                              'border-2 border-primary bg-primary/12 text-foreground font-semibold';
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
                                setQuizCompleted(false);
                                setSelectedOptionId(opt.id);
                              }}
                              className={cn(
                                'flex min-h-[56px] items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm transition-all sm:text-[15px]',
                                optionStyle,
                              )}
                            >
                              <div className="flex items-center gap-3.5">
                                <span
                                  className={cn(
                                    'flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold',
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
                                <span
                                  lang={isHindiContent ? 'hi' : 'en'}
                                  className="leading-snug"
                                >
                                  {isHindiContent && opt.textHi
                                    ? opt.textHi
                                    : opt.text}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Submit / Next Action Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                        {!answerSubmitted ? (
                          <Button
                            type="button"
                            size="md"
                            disabled={!selectedOptionId}
                            data-testid="submit-mcq-answer-btn"
                            onClick={() => void handleSubmitMcqAnswer()}
                          >
                            {interfaceLanguage === 'hi'
                              ? 'उत्तर जांचें (Check Answer)'
                              : 'Check Answer'}
                          </Button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Button
                              type="button"
                              size="md"
                              data-testid="next-mcq-question-btn"
                              trailingIcon={<ArrowRight className="size-4" />}
                              onClick={handleNextMcqQuestion}
                            >
                              {currentQuestionIndex + 1 <
                              topicPracticeQuestions.length
                                ? interfaceLanguage === 'hi'
                                  ? 'अगला प्रश्न (Next Question)'
                                  : 'Next Question'
                                : interfaceLanguage === 'hi'
                                  ? 'अभ्यास परिणाम देखें'
                                  : 'Complete Practice'}
                            </Button>
                          </div>
                        )}

                        {answerSubmitted && lastAnswerCorrect !== null && (
                          <span
                            data-testid="mcq-feedback-badge"
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold',
                              lastAnswerCorrect
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                            )}
                          >
                            {lastAnswerCorrect
                              ? interfaceLanguage === 'hi'
                                ? 'सही उत्तर! (Correct Answer)'
                                : 'Correct Answer!'
                              : interfaceLanguage === 'hi'
                                ? 'गलत उत्तर (Incorrect: See Explanation)'
                                : 'Incorrect: Review Solution Below'}
                          </span>
                        )}
                      </div>

                      {/* Solution Explanation Panel */}
                      {answerSubmitted && (
                        <div
                          data-testid="mcq-explanation-panel"
                          className="space-y-2.5 rounded-2xl border-2 border-primary/25 bg-primary/5 p-4 text-sm sm:p-5"
                        >
                          <div className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-primary sm:text-sm">
                            <HelpCircle className="size-4 shrink-0" />
                            <span>
                              {interfaceLanguage === 'hi'
                                ? 'विस्तृत हल और परीक्षा व्याख्या (Detailed Solution)'
                                : 'Detailed Solution & Exam Explanation'}
                            </span>
                          </div>
                          <p
                            lang={isHindiContent ? 'hi' : 'en'}
                            className="leading-relaxed text-foreground"
                          >
                            {isHindiContent && activeQuestion.explanationHi
                              ? activeQuestion.explanationHi
                              : activeQuestion.explanation}
                          </p>
                          {(activeQuestion.solutionSteps ||
                            activeQuestion.solutionStepsHi) && (
                            <p
                              lang={isHindiContent ? 'hi' : 'en'}
                              className="whitespace-pre-line rounded-xl bg-surface p-3 font-mono text-xs text-foreground-soft"
                            >
                              {isHindiContent && activeQuestion.solutionStepsHi
                                ? activeQuestion.solutionStepsHi
                                : activeQuestion.solutionSteps}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : topicPracticeQuestions.length === 0 && !topicBankState.loading && !topicBankState.error ? (
                    <EmptyState
                      icon={<Target className="size-6" />}
                      title={isHindiContent ? 'इस टॉपिक के प्रकाशित प्रश्न अभी उपलब्ध नहीं हैं।' : 'No published MCQs for this topic yet'}
                      description={isHindiContent ? 'प्रश्न समीक्षा और प्रकाशन के बाद यहाँ दिखाई देंगे।' : 'Questions will appear here after review and publication.'}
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
                  ) : null}
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </PageContainer>
  );
}
