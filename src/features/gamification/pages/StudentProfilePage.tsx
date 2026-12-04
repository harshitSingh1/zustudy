import {
  profileRewardTheme,
  profileRewardTitleClass,
} from '@/features/gamification/components/profileRewardStyles';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  Edit3,
  ExternalLink,
  Flame,
  GraduationCap,
  Palette,
  Save,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Zap,
} from 'lucide-react';
import { ReferralCard } from '@/components/commerce/ReferralCard';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { PageContainer } from '@/components/layout/PageContainer';
import { AcademicProfileCompletionCard } from '@/components/profile/AcademicProfileCompletionCard';
import {
  AchievementBadge3D,
  getLocalizedAchievementCopy,
  getLocalizedRankCopy,
  RankEmblem3D,
} from '@/features/gamification/components/GamificationArtwork3D';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { createId } from '@/lib/utils/ids';
import {
  calculateAcademicProfileCompletion,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import {
  computeCanonicalWeeklyGoalMinutes,
  resolveAvailabilityMinutesRange,
} from '@/services/student/availabilityGoalCalculator';
import {
  resolveAuthoritativeStudyTargets,
  resolveEducationSummary,
  resolveTargetExamSummary,
} from '@/services/student/canonicalStudentService';
import {
  COLLEGE_YEAR_PRESETS,
  CORE_SUBJECT_TEMPLATES,
  DAILY_DURATION_PRESETS,
  EDUCATION_STAGE_OPTIONS,
  EXAM_CATALOG,
  PRIMARY_GOAL_OPTIONS,
  SCHOOL_CLASSES,
  SUBJECT_COLORS,
  TARGET_YEAR_OPTIONS,
  WEEKDAYS,
  normalizeFavoriteSubjectIdsToAvailableOptions,
  resolveCanonicalBuiltInSubject,
  resolveFavoriteSubjectOptionMatch,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  EducationStageKey,
  ExamSelection,
  PrimaryGoalKey,
  StudentEducationDetails,
} from '@/types/onboarding';

type AcademyProfileEditTab = 'all' | 'education' | 'exam_goals' | 'study_hours';

function resolveInitialEducationStage(
  education: StudentEducationDetails,
): EducationStageKey {
  if (education.educationStage) {
    return education.educationStage;
  }
  if (education.type === 'school') {
    return 'school';
  }
  if (education.type === 'college') {
    return 'college';
  }
  if (education.type === 'independent') {
    return 'other';
  }
  if (education.course === 'Working Professional') {
    return 'working_professional';
  }
  return 'graduate';
}

export const StudentProfilePage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const editSectionRef = useRef<HTMLElement | null>(null);

  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const profile = useGamificationStore((s) => s.profile);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const analyticsSummary = useGamificationStore((s) => s.analyticsSummary);
  const updatePersonalizationProfile = useGamificationStore(
    (s) => s.updatePersonalizationProfile,
  );

  const onboardingProfile = useOnboardingStore((s) => s.profile);
  const onboardingStatus = useOnboardingStore((s) => s.status);
  const loadOnboarding = useOnboardingStore((s) => s.load);
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const consistencyGoals = useConsistencyStore((s) => s.goals);
  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );
  const consistencyStatus = useConsistencyStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);
  const coinBalance = useCommerceStore((s) => s.wallet.balance);
  const isProTier = useMembershipStore((s) => s.effectiveTier === 'pro');

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const subjects = useMemo(
    () => (subjectsWithMetrics ?? []).map((item) => item.subject),
    [subjectsWithMetrics],
  );
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const resolvedInitialDisplayName = resolveStudentDisplayName({
    personalizationDisplayName: profile.displayName,
    onboardingDisplayName: onboardingProfile.displayName,
    onboardingFullName: onboardingProfile.fullName,
    authFullName: authUser?.fullName,
    fallback: t('gamification.profile.defaultScholarName'),
  });

  const canonicalExam = useMemo(
    () =>
      resolveTargetExamSummary(
        onboardingProfile,
        profile.academicFocus,
        t('gamification.profile.notConfiguredYet'),
      ),
    [onboardingProfile, profile.academicFocus, t],
  );

  const canonicalEducation = useMemo(
    () => resolveEducationSummary(onboardingProfile),
    [onboardingProfile],
  );

  const canonicalTargets = useMemo(
    () =>
      resolveAuthoritativeStudyTargets({
        profile: onboardingProfile,
        goals: consistencyGoals,
      }),
    [onboardingProfile, consistencyGoals],
  );

  const completionSummary = calculateAcademicProfileCompletion({
    profile: onboardingProfile,
    completedSteps,
    subjects,
    authUser,
  });

  const availableSubjectOptions = useMemo(() => {
    const activeSubjects = subjects.filter((s) => s.isActive);
    const seenSubjectKeys = new Set<string>();
    const seenNames = new Set<string>();
    const options: Array<{
      id: string;
      subjectKey: string;
      name: string;
      iconKey: string;
      colorKey: string;
      isCustom: boolean;
    }> = [];

    for (const subj of activeSubjects) {
      const canonical = resolveCanonicalBuiltInSubject(
        subj.name,
        subj.subjectKey ?? subj.id,
      );
      const effectiveKey = (
        canonical?.subjectKey ??
        subj.subjectKey ??
        subj.id
      ).toLowerCase();
      const effectiveName = subj.name.trim().toLowerCase();
      if (seenSubjectKeys.has(effectiveKey) || seenNames.has(effectiveName)) {
        continue;
      }
      seenSubjectKeys.add(effectiveKey);
      seenNames.add(effectiveName);
      options.push({
        id: subj.id,
        subjectKey: canonical?.subjectKey ?? subj.subjectKey ?? subj.id,
        name: subj.name,
        iconKey: subj.iconKey || 'book-open',
        colorKey: subj.colorKey || 'sky',
        isCustom: Boolean(subj.isCustom),
      });
    }

    for (const tpl of CORE_SUBJECT_TEMPLATES) {
      if (
        seenSubjectKeys.has(tpl.subjectKey.toLowerCase()) ||
        seenNames.has(tpl.name.trim().toLowerCase())
      ) {
        continue;
      }
      seenSubjectKeys.add(tpl.subjectKey.toLowerCase());
      seenNames.add(tpl.name.trim().toLowerCase());
      options.push({
        id: tpl.id,
        subjectKey: tpl.subjectKey,
        name: tpl.name,
        iconKey: tpl.iconKey,
        colorKey: tpl.colorKey,
        isCustom: false,
      });
    }

    return options;
  }, [subjects]);

  // Identity & Motto draft states
  const [displayName, setDisplayName] = useState(resolvedInitialDisplayName);
  const [bioStatus, setBioStatus] = useState(profile.bioStatus);
  const [academicFocus, setAcademicFocus] = useState(
    canonicalExam.hasSelectedExam
      ? canonicalExam.primaryExamName || canonicalExam.allExamsLabel
      : profile.academicFocus || '',
  );
  const [favoriteSubjectIds, setFavoriteSubjectIds] = useState<string[]>(() =>
    normalizeFavoriteSubjectIdsToAvailableOptions(
      profile.favoriteSubjectIds,
      availableSubjectOptions,
      5,
    ),
  );

  // Education draft states
  const [educationStage, setEducationStage] = useState<EducationStageKey>(() =>
    resolveInitialEducationStage(onboardingProfile.education),
  );
  const [schoolClass, setSchoolClass] = useState<string>(
    onboardingProfile.education.className || 'Class 12',
  );
  const [collegeCourse, setCollegeCourse] = useState<string>(
    onboardingProfile.education.course || '2nd Year',
  );

  // Exam & Goals draft states
  const [targetYear, setTargetYear] = useState<number>(
    onboardingProfile.examinations[0]?.targetYear || 2027,
  );
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoalKey>(
    onboardingProfile.goals.primaryGoal || 'crack_exam',
  );
  const [customGoalNote, setCustomGoalNote] = useState<string>(
    onboardingProfile.goals.customGoalNote || '',
  );

  // Study Hours draft states
  const [dailyMinutesDraft, setDailyMinutesDraft] = useState<number>(
    canonicalTargets.dailyTargetMinutes || 180,
  );
  const [availableDaysDraft, setAvailableDaysDraft] = useState<number[]>(
    onboardingProfile.availability.availableDays?.length
      ? onboardingProfile.availability.availableDays
      : [1, 2, 3, 4, 5, 6],
  );

  const [savedBanner, setSavedBanner] = useState(false);
  const [limitFeedback, setLimitFeedback] = useState(false);
  const [isEditingOpen, setIsEditingOpen] = useState(true);
  const [activeEditTab, setActiveEditTab] =
    useState<AcademyProfileEditTab>('all');

  useEffect(() => {
    if (onboardingStatus === 'idle') {
      void loadOnboarding();
    }
    void hydrateAndSync();
    if (subjects.length === 0) {
      void loadSubjects();
    }
    if (consistencyStatus === 'idle') {
      void loadConsistencyModule();
    }
  }, [
    onboardingStatus,
    loadOnboarding,
    hydrateAndSync,
    loadSubjects,
    subjects.length,
    consistencyStatus,
    loadConsistencyModule,
  ]);

  useEffect(() => {
    setDisplayName(
      resolveStudentDisplayName({
        personalizationDisplayName: profile.displayName,
        onboardingDisplayName: onboardingProfile.displayName,
        onboardingFullName: onboardingProfile.fullName,
        authFullName: authUser?.fullName,
        fallback: t('gamification.profile.defaultScholarName'),
      }),
    );
    setBioStatus(profile.bioStatus);
    setAcademicFocus(
      canonicalExam.hasSelectedExam
        ? canonicalExam.primaryExamName || canonicalExam.allExamsLabel
        : profile.academicFocus || '',
    );
    setFavoriteSubjectIds(
      normalizeFavoriteSubjectIdsToAvailableOptions(
        profile.favoriteSubjectIds,
        availableSubjectOptions,
        5,
      ),
    );
    setEducationStage(resolveInitialEducationStage(onboardingProfile.education));
    setSchoolClass(onboardingProfile.education.className || 'Class 12');
    setCollegeCourse(onboardingProfile.education.course || '2nd Year');
    setTargetYear(onboardingProfile.examinations[0]?.targetYear || 2027);
    setPrimaryGoal(onboardingProfile.goals.primaryGoal || 'crack_exam');
    setCustomGoalNote(onboardingProfile.goals.customGoalNote || '');
    setDailyMinutesDraft(canonicalTargets.dailyTargetMinutes || 180);
    setAvailableDaysDraft(
      onboardingProfile.availability.availableDays?.length
        ? onboardingProfile.availability.availableDays
        : [1, 2, 3, 4, 5, 6],
    );
    setLimitFeedback(false);
  }, [
    profile,
    availableSubjectOptions,
    onboardingProfile,
    canonicalExam.hasSelectedExam,
    canonicalExam.primaryExamName,
    canonicalExam.allExamsLabel,
    canonicalTargets.dailyTargetMinutes,
    authUser?.fullName,
    t,
  ]);

  const equippedTitleReward = evaluatedRewards.find(
    (r) => r.definition.id === profile.equippedTitleId,
  );
  const equippedTitleLabel = equippedTitleReward
    ? isHi
      ? equippedTitleReward.definition.nameHi
      : equippedTitleReward.definition.name
    : isHi
      ? 'समर्पित अभ्यर्थी'
      : 'Dedicated Aspirant';

  const currentRankCopy = getLocalizedRankCopy(levelSnapshot.rank, language);

  const maxShowcaseSlots = useMemo(() => {
    const hasExpandedShowcase = evaluatedRewards.some(
      (r) => r.definition.id === 'reward_showcase_slot_6' && r.isUnlocked,
    );
    return hasExpandedShowcase ? 6 : 3;
  }, [evaluatedRewards]);

  const pinnedAchievements = useMemo(
    () =>
      profile.showcaseAchievementIds
        .slice(0, maxShowcaseSlots)
        .map((id) =>
          evaluatedAchievements.find(
            (a) => a.definition.id === id && a.isUnlocked,
          ),
        )
        .filter((a): a is NonNullable<typeof a> => Boolean(a)),
    [profile.showcaseAchievementIds, evaluatedAchievements, maxShowcaseSlots],
  );

  const favoriteSubjectsResolved = useMemo(() => {
    const resolved: typeof availableSubjectOptions = [];
    const seen = new Set<string>();
    for (const rawId of profile.favoriteSubjectIds) {
      const matched = resolveFavoriteSubjectOptionMatch(
        rawId,
        availableSubjectOptions,
      );
      if (matched && !seen.has(matched.id)) {
        seen.add(matched.id);
        resolved.push(matched);
      }
      if (resolved.length >= 5) break;
    }
    return resolved;
  }, [availableSubjectOptions, profile.favoriteSubjectIds]);

  const toggleFavoriteSubject = (subjectId: string) => {
    setFavoriteSubjectIds((prev) => {
      const targetOption = availableSubjectOptions.find(
        (o) => o.id === subjectId,
      );
      const isAlreadySelected = prev.some((id) => {
        if (id === subjectId) return true;
        if (!targetOption) return false;
        const matched = resolveFavoriteSubjectOptionMatch(id, [targetOption]);
        return matched !== null;
      });
      if (isAlreadySelected) {
        setLimitFeedback(false);
        return prev.filter((id) => {
          if (id === subjectId) return false;
          if (!targetOption) return true;
          return (
            resolveFavoriteSubjectOptionMatch(id, [targetOption]) === null
          );
        });
      }
      if (prev.length >= 5) {
        setLimitFeedback(true);
        return prev;
      }
      setLimitFeedback(false);
      return [...prev, subjectId];
    });
  };

  const toggleAvailableDay = (dayNumber: number) => {
    setAvailableDaysDraft((prev) => {
      const exists = prev.includes(dayNumber);
      if (exists && prev.length <= 1) {
        return prev;
      }
      return exists
        ? prev.filter((d) => d !== dayNumber)
        : [...prev, dayNumber].sort();
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName =
      displayName.trim() || t('gamification.profile.defaultScholarName');
    const rawFocusInput =
      academicFocus.trim() ||
      canonicalExam.primaryExamName ||
      canonicalExam.allExamsLabel ||
      'General Mastery';
    // Strip trailing "· 2027" if user left the formatted label
    const cleanedExamName = rawFocusInput
      .replace(/\s*·\s*\d{4}$/, '')
      .trim();
    const normalizedFavorites = normalizeFavoriteSubjectIdsToAvailableOptions(
      favoriteSubjectIds,
      availableSubjectOptions,
      5,
    );

    // 1. Build updated Education details
    const nextEducation: StudentEducationDetails = {
      ...onboardingProfile.education,
      educationStage,
      type:
        educationStage === 'school'
          ? 'school'
          : educationStage === 'college'
            ? 'college'
            : educationStage === 'other'
              ? 'independent'
              : 'aspirant',
      className:
        educationStage === 'school' ? schoolClass || 'Class 12' : undefined,
      board:
        educationStage === 'school'
          ? onboardingProfile.education.board || 'CBSE'
          : onboardingProfile.education.board,
      course:
        educationStage === 'college'
          ? collegeCourse || '2nd Year'
          : educationStage === 'graduate'
            ? 'Graduate'
            : educationStage === 'working_professional'
              ? 'Working Professional'
              : 'Other',
    };

    // 2. Build updated Examination selection
    const matchedCatalogExam = EXAM_CATALOG.find(
      (item) =>
        item.defaultName.toLowerCase() === cleanedExamName.toLowerCase() ||
        item.examKey.toLowerCase() === cleanedExamName.toLowerCase(),
    );
    const existingPrimaryExam = onboardingProfile.examinations[0];
    const nextExams: ExamSelection[] = cleanedExamName
      ? [
          {
            id: existingPrimaryExam?.id || createId(),
            examKey:
              matchedCatalogExam?.examKey ||
              existingPrimaryExam?.examKey ||
              cleanedExamName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
            name: matchedCatalogExam?.defaultName || cleanedExamName,
            category:
              matchedCatalogExam?.category ||
              existingPrimaryExam?.category ||
              'other',
            targetYear,
            preparationStage:
              existingPrimaryExam?.preparationStage || 'foundation',
            isCustom: !matchedCatalogExam,
          },
          ...onboardingProfile.examinations.slice(1),
        ]
      : onboardingProfile.examinations;

    // 3. Build updated Study Hours & Availability
    const clampedDailyMinutes = Math.max(
      30,
      Math.min(960, Math.round(Number(dailyMinutesDraft) || 180)),
    );
    const resolvedRange = resolveAvailabilityMinutesRange({
      exactMinutes: clampedDailyMinutes,
    });
    const calculatedWeeklyMinutes = computeCanonicalWeeklyGoalMinutes(
      resolvedRange.canonicalDailyGoalMinutes,
      availableDaysDraft,
    );

    await updatePersonalizationProfile({
      displayName: cleanedName,
      bioStatus: bioStatus.trim() || 'Consistent daily focus & revision.',
      academicFocus:
        nextExams[0]?.name && targetYear
          ? `${nextExams[0].name} · ${targetYear}`
          : cleanedExamName,
      favoriteSubjectIds: normalizedFavorites,
    });

    await updateProfileDraft({
      displayName: cleanedName,
      fullName: onboardingProfile.fullName?.trim() || cleanedName,
      education: nextEducation,
      examinations: nextExams,
      availability: {
        ...onboardingProfile.availability,
        dailyAvailableMinMinutes: resolvedRange.minMinutes,
        dailyAvailableMaxMinutes: resolvedRange.maxMinutes,
        dailyAvailableMinutes: resolvedRange.canonicalDailyGoalMinutes,
        availableDays: availableDaysDraft,
      },
      goals: {
        ...onboardingProfile.goals,
        primaryGoal,
        customGoalNote: customGoalNote.trim(),
        dailyStudyMinutes: resolvedRange.canonicalDailyGoalMinutes,
        weeklyStudyMinutes: calculatedWeeklyMinutes,
      },
    });

    setFavoriteSubjectIds(normalizedFavorites);
    setLimitFeedback(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleEditButtonClick = (tab: AcademyProfileEditTab = 'all') => {
    setActiveEditTab(tab);
    setIsEditingOpen(true);
    window.requestAnimationFrame(() => {
      editSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const bannerThemeClass = profileRewardTheme(profile.equippedProfileThemeId);

  const currentLevelSpanXp = Math.max(
    1,
    levelSnapshot.nextLevelRequiredXp - levelSnapshot.currentLevelStartXp,
  );

  const resolvedTargetExam = canonicalExam.primaryExamLabel;

  const resolvedAcademicStream = canonicalEducation.collegeName
    ? `${canonicalEducation.stageLabel} · ${canonicalEducation.collegeName}`
    : canonicalEducation.stageLabel;

  const dailyStudyTargetMinutes = canonicalTargets.dailyTargetMinutes;
  const weeklyStudyTargetMinutes = canonicalTargets.weeklyTargetMinutes;

  const activeDayShortLabels = (
    onboardingProfile.availability.availableDays?.length
      ? onboardingProfile.availability.availableDays
      : [1, 2, 3, 4, 5, 6]
  ).map((dayNum) => {
    const match = WEEKDAYS.find((d) => d.day === dayNum);
    return match ? t(match.shortKey) : String(dayNum);
  });

  const primaryGoalOption = PRIMARY_GOAL_OPTIONS.find(
    (g) => g.key === (onboardingProfile.goals.primaryGoal || 'crack_exam'),
  );

  const popularExamQuickOptions = useMemo(
    () => EXAM_CATALOG.slice(0, 8),
    [],
  );

  return (
    <PageContainer
      className="space-y-6 pb-12"
      data-testid="student-profile-page"
    >
      {/* A. PERSONAL IDENTITY HERO */}
      <section
        data-testid="student-profile-hero"
        className={`relative overflow-hidden rounded-3xl border-2 bg-gradient-to-br ${bannerThemeClass} p-5 shadow-[0_10px_28px_rgba(15,23,42,0.08)] sm:p-7`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-gradient-to-br from-amber-400/20 via-fuchsia-500/15 to-cyan-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-gradient-to-tr from-sky-400/20 via-indigo-500/15 to-emerald-400/15 blur-3xl"
        />

        {/* Top Identity Bar: Title + Compact Profile Completion Status + Essential Actions */}
        <div className="relative z-10 flex flex-col gap-3 border-b border-slate-900/10 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-widest text-indigo-700 uppercase dark:text-indigo-300">
              <GraduationCap className="h-4 w-4 text-amber-500" />
              {t('gamification.profile.title')}
            </span>

            {completionSummary.isComplete ? (
              <span
                data-testid="profile-complete-badge"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-0.5 text-xs font-black text-emerald-800 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {t('gamification.profile.profileCompleteBadge')}
              </span>
            ) : (
              <span
                data-testid="profile-incomplete-badge"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-0.5 text-xs font-black text-amber-900 dark:text-amber-300"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                {t('gamification.profile.finishProfilePrompt', {
                  percent: completionSummary.percent,
                })}
              </span>
            )}
          </div>

          {/* Profile Actions: Customize Avatar, Edit Academy Profile, Settings */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={ROUTES.gamificationAvatar}
              data-testid="student-profile-customize-avatar-link"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900/20 bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow-[2px_2px_0_rgba(15,23,42,0.9)] transition hover:bg-amber-300 dark:border-amber-300"
            >
              <Palette className="h-3.5 w-3.5" />
              {t('gamification.profile.customizeAvatar')}
            </Link>

            <button
              type="button"
              onClick={() => handleEditButtonClick('all')}
              data-testid="student-profile-edit-toggle"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/90 px-3.5 py-2 text-xs font-bold text-foreground transition hover:bg-surface-elevated dark:border-slate-700 dark:bg-slate-800/90 dark:text-white"
            >
              <Edit3 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              {t('gamification.profile.editProfile')}
            </button>

            <Link
              to={ROUTES.settings}
              data-testid="student-profile-settings-link"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/90 px-3.5 py-2 text-xs font-bold text-foreground transition hover:bg-surface-elevated dark:border-slate-700 dark:bg-slate-800/90 dark:text-white"
            >
              <Settings className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              {t('shell.profile.settings')}
            </Link>
          </div>
        </div>

        {/* Main Identity Content Row */}
        <div
          data-tour-target="profile.identity"
          className="relative z-10 mt-5 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Left: Personalized Avatar + Identity Details */}
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <StudentAvatarRenderer config={profile.avatar} size="2xl" />
              <div className="absolute -right-2 -bottom-2 rounded-full bg-white p-1 shadow-md dark:bg-slate-900">
                <RankEmblem3D
                  rankId={levelSnapshot.rank.id}
                  size="sm"
                  state="current"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900/15 bg-amber-400 px-3 py-1 text-xs font-black tracking-wide text-amber-950 uppercase shadow-[0_2px_0_rgba(15,23,42,0.18)]">
                  <Zap className="h-3.5 w-3.5 fill-amber-950" />
                  {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-extrabold text-indigo-900 dark:bg-indigo-400/20 dark:text-indigo-200">
                  <Shield className="h-3.5 w-3.5" />
                  {currentRankCopy.name}
                </span>

                <span className={profileRewardTitleClass}>
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  {equippedTitleLabel}
                </span>
              </div>

              <div>
                <h1
                  data-testid="student-profile-display-name"
                  className="text-2xl font-black tracking-tight text-foreground sm:text-3xl dark:text-white"
                >
                  {displayName}
                </h1>
                <p className="mt-1 max-w-xl text-sm font-medium text-foreground-soft dark:text-slate-300">
                  “{profile.bioStatus}”
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-semibold text-foreground-soft dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/80 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/80">
                  <Compass className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  {resolvedTargetExam}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/80 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/80">
                  <GraduationCap className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  {resolvedAcademicStream}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/80 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/80">
                  <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {t('gamification.profile.dailyTargetMinutes', {
                    minutes: dailyStudyTargetMinutes,
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Compact Level & XP Progression Card */}
          <div className="flex w-full flex-col gap-3 rounded-2xl border-2 border-slate-900/10 bg-white/90 p-4 backdrop-blur-md lg:max-w-sm dark:border-slate-700/80 dark:bg-slate-800/85">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                  {t('gamification.hub.totalXpLabel')}
                </span>
                <div className="text-2xl font-black text-amber-600 tabular-nums dark:text-amber-400">
                  {levelSnapshot.totalXp.toLocaleString()} XP
                </div>
              </div>
              <span className="inline-flex items-center rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-800 tabular-nums dark:bg-sky-400/20 dark:text-sky-200">
                {levelSnapshot.isMaxLevel
                  ? t('gamification.hub.maxLevelReached')
                  : `${levelSnapshot.xpNeededForNextLevel.toLocaleString()} ${t('gamification.hub.xpToNextLevel')}`}
              </span>
            </div>

            <div className="space-y-1">
              <div className="h-3 w-full overflow-hidden rounded-full border border-slate-900/15 bg-slate-200/90 p-0.5 dark:border-slate-700 dark:bg-slate-700/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-amber-500 transition-all duration-700"
                  style={{
                    width: `${Math.max(4, levelSnapshot.progressPercentage)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground-soft tabular-nums dark:text-slate-300">
                <span>
                  {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel} (
                  {levelSnapshot.xpIntoCurrentLevel.toLocaleString()} /{' '}
                  {currentLevelSpanXp.toLocaleString()} XP)
                </span>
                <span>{levelSnapshot.progressPercentage}%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. INCOMPLETE PROFILE PROMPT (Only shown when profile completion < 100%) */}
      <AcademicProfileCompletionCard
        profile={onboardingProfile}
        completedSteps={completedSteps}
        userId={authUser?.id}
        hideWhenComplete
      />

      {/* C. UNIFIED ACADEMY PROFILE PREVIEW (Education, Exam & Goals, Study Hours) */}
      <section
        data-testid="student-academic-summary"
        data-tour-target="profile.exam-targets"
        className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
              <GraduationCap className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Academy Profile — Education, Exam & Goals, Study Hours</span>
            </h2>
            <p className="mt-0.5 text-xs text-foreground-soft">
              Preview and update your academic stage, target examinations, study goals, and daily schedule in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleEditButtonClick('all')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Academy Profile</span>
            </button>
          </div>
        </div>

        {/* 3 Pillars Grid: 1. Education | 2. Exam & Goals | 3. Study Hours */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Pillar 1: Education */}
          <div
            data-testid="academy-profile-education-card"
            className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated/55 p-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
                  <GraduationCap className="h-4 w-4" />
                  Education
                </span>
                <button
                  type="button"
                  onClick={() => handleEditButtonClick('education')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Edit
                </button>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-foreground-muted">
                  {t('gamification.profile.academicStreamLabel')}
                </div>
                <div
                  data-testid="student-profile-education-level"
                  className="mt-0.5 text-base font-black text-foreground"
                >
                  {resolvedAcademicStream}
                </div>
              </div>
              {canonicalEducation.className && (
                <p className="text-xs text-foreground-soft">
                  Class: <strong className="text-foreground">{canonicalEducation.className}</strong>
                  {canonicalEducation.board ? ` · ${canonicalEducation.board}` : ''}
                </p>
              )}
              {canonicalEducation.streamOrCourse && (
                <p className="text-xs text-foreground-soft">
                  Stage / Course:{' '}
                  <strong className="text-foreground">
                    {canonicalEducation.streamOrCourse}
                  </strong>
                </p>
              )}
            </div>
            <div className="mt-3 border-t border-border/70 pt-2.5 text-[11px] text-foreground-soft">
              {t('gamification.profile.equippedTitle')}:{' '}
              <strong className="font-bold text-amber-700 dark:text-amber-300">
                {equippedTitleLabel}
              </strong>
            </div>
          </div>

          {/* Pillar 2: Exam & Goals */}
          <div
            data-testid="academy-profile-exam-goals-card"
            className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated/55 p-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                  <Target className="h-4 w-4" />
                  Exam & Goals
                </span>
                <button
                  type="button"
                  onClick={() => handleEditButtonClick('exam_goals')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Edit
                </button>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-foreground-muted">
                  {t('gamification.profile.targetExamLabel')}
                </div>
                <div
                  data-testid="student-profile-target-exam"
                  className="mt-0.5 text-base font-black text-foreground"
                >
                  {resolvedTargetExam}
                </div>
              </div>
              <p className="text-xs text-foreground-soft">
                Goal:{' '}
                <strong className="text-foreground">
                  {primaryGoalOption
                    ? t(primaryGoalOption.labelKey)
                    : 'Crack Target Exam'}
                </strong>
              </p>
              {onboardingProfile.goals.customGoalNote && (
                <p className="line-clamp-2 rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1.5 text-xs text-foreground-soft">
                  “{onboardingProfile.goals.customGoalNote}”
                </p>
              )}
            </div>

            <div className="mt-3 border-t border-border/70 pt-2.5">
              <div className="text-[11px] font-bold text-foreground-soft">
                {t('gamification.profile.favoriteSubjects')}
              </div>
              {favoriteSubjectsResolved.length === 0 ? (
                <p className="mt-1 text-xs text-foreground-muted">
                  {t('gamification.profile.notConfiguredYet')}
                </p>
              ) : (
                <div
                  data-testid="student-profile-favorite-subjects-summary"
                  className="mt-1.5 flex flex-wrap gap-1.5"
                >
                  {favoriteSubjectsResolved.map((subj) => {
                    const colorHex =
                      SUBJECT_COLORS.find((c) => c.key === subj.colorKey)?.hex ??
                      '#0ea5e9';
                    return (
                      <span
                        key={subj.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-bold text-foreground"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: colorHex }}
                        />
                        {subj.name}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Pillar 3: Study Hours */}
          <div
            data-testid="academy-profile-study-hours-card"
            className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated/55 p-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                  <Clock className="h-4 w-4" />
                  Study Hours
                </span>
                <button
                  type="button"
                  onClick={() => handleEditButtonClick('study_hours')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Edit
                </button>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-foreground-muted">
                  {t('gamification.profile.dailyTargetLabel')}
                </div>
                <div
                  data-testid="student-profile-daily-target"
                  className="mt-0.5 text-base font-black text-emerald-700 tabular-nums dark:text-emerald-300"
                >
                  {t('gamification.profile.dailyTargetMinutes', {
                    minutes: dailyStudyTargetMinutes,
                  })}
                  <span className="ml-1.5 text-xs font-semibold text-foreground-soft">
                    ({Math.round((weeklyStudyTargetMinutes / 60) * 10) / 10}h/wk)
                  </span>
                </div>
              </div>
              <p className="text-xs text-foreground-soft tabular-nums">
                Daily commitment:{' '}
                <strong className="text-foreground">
                  {formatDuration(dailyStudyTargetMinutes * 60_000)} / day
                </strong>
              </p>
            </div>

            <div className="mt-3 border-t border-border/70 pt-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground-soft">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>Active Study Days ({activeDayShortLabels.length}d/wk)</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-foreground">
                {activeDayShortLabels.join(' · ')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* D. INLINE ACADEMY PROFILE & IDENTITY EDITOR */}
      {isEditingOpen && (
        <section
          ref={editSectionRef}
          data-testid="student-profile-edit-section"
          className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
                <Edit3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                {t('gamification.profile.editIdentityTitle')} & Academy Profile
              </h2>
              <p className="mt-0.5 text-xs text-foreground-soft">
                Edit your display identity, Education stage, Target Exam & Goals, and Daily Study Hours.
              </p>
            </div>

            {/* Filter Tabs for focused or full editing */}
            <div
              role="tablist"
              aria-label="Academy Profile sections"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'all', label: 'All Sections' },
                  { id: 'education', label: 'Education' },
                  { id: 'exam_goals', label: 'Exam & Goals' },
                  { id: 'study_hours', label: 'Study Hours' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeEditTab === tab.id}
                  data-testid={`academy-edit-tab-${tab.id}`}
                  onClick={() => setActiveEditTab(tab.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    activeEditTab === tab.id
                      ? 'border-primary bg-primary text-background'
                      : 'border-border bg-surface-elevated text-foreground-soft hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-6">
            {/* 1. Identity & Study Motto */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block text-xs font-bold text-foreground-soft"
                >
                  {t('gamification.profile.displayName')}
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-sm font-semibold text-foreground focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-bio-status"
                  className="block text-xs font-bold text-foreground-soft"
                >
                  {t('gamification.profile.bioStatus')}
                </label>
                <input
                  id="profile-bio-status"
                  type="text"
                  maxLength={110}
                  value={bioStatus}
                  onChange={(e) => setBioStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-sm font-semibold text-foreground focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            {/* 2. Education Editor */}
            {(activeEditTab === 'all' || activeEditTab === 'education') && (
              <div
                data-testid="academy-editor-education-section"
                className="space-y-3 rounded-2xl border border-border bg-surface-elevated/40 p-4"
              >
                <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
                  <GraduationCap className="h-4 w-4" />
                  <span>1. Education</span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {EDUCATION_STAGE_OPTIONS.map((opt) => {
                    const isSelected = educationStage === opt.stage;
                    return (
                      <button
                        key={opt.stage}
                        type="button"
                        aria-pressed={isSelected}
                        data-testid={`profile-education-stage-${opt.stage}`}
                        onClick={() => setEducationStage(opt.stage)}
                        className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left text-xs transition ${
                          isSelected
                            ? 'border-primary bg-primary/15 font-bold text-foreground'
                            : 'border-border bg-surface text-foreground-soft hover:border-primary/40 hover:text-foreground'
                        }`}
                      >
                        <span className="font-bold text-foreground">
                          {t(opt.titleKey)}
                        </span>
                        <span className="line-clamp-2 text-[11px] text-foreground-soft">
                          {t(opt.descriptionKey)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {educationStage === 'school' && (
                  <div className="pt-1">
                    <span className="block text-xs font-bold text-foreground-soft">
                      {t('onboarding.step3.school.currentClassLabel')}
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {SCHOOL_CLASSES.map((cls) => (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => setSchoolClass(cls)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                            schoolClass === cls
                              ? 'border-primary bg-primary text-background'
                              : 'border-border bg-surface text-foreground-soft hover:text-foreground'
                          }`}
                        >
                          {cls}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {educationStage === 'college' && (
                  <div className="pt-1">
                    <span className="block text-xs font-bold text-foreground-soft">
                      {t('onboarding.step3.college.yearOrCourseLabel')}
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {COLLEGE_YEAR_PRESETS.map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setCollegeCourse(yr)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                            collegeCourse === yr
                              ? 'border-primary bg-primary text-background'
                              : 'border-border bg-surface text-foreground-soft hover:text-foreground'
                          }`}
                        >
                          {yr}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. Exam & Goals Editor */}
            {(activeEditTab === 'all' || activeEditTab === 'exam_goals') && (
              <div
                data-testid="academy-editor-exam-goals-section"
                className="space-y-4 rounded-2xl border border-border bg-surface-elevated/40 p-4"
              >
                <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                  <Target className="h-4 w-4" />
                  <span>2. Exam & Goals</span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-academic-focus"
                      className="block text-xs font-bold text-foreground-soft"
                    >
                      {t('gamification.profile.academicFocus')} / Target Exam
                    </label>
                    <input
                      id="profile-academic-focus"
                      type="text"
                      maxLength={60}
                      value={academicFocus}
                      onChange={(e) => setAcademicFocus(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground focus:border-sky-500 focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {popularExamQuickOptions.map((exam) => {
                        const isCurrent =
                          academicFocus
                            .replace(/\s*·\s*\d{4}$/, '')
                            .trim()
                            .toLowerCase() === exam.defaultName.toLowerCase();
                        return (
                          <button
                            key={exam.examKey}
                            type="button"
                            onClick={() => setAcademicFocus(exam.defaultName)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              isCurrent
                                ? 'border-sky-600 bg-sky-600 text-white'
                                : 'border-border bg-surface text-foreground-soft hover:border-sky-400 hover:text-foreground'
                            }`}
                          >
                            {exam.defaultName}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-target-year"
                      className="block text-xs font-bold text-foreground-soft"
                    >
                      Target Exam Year
                    </label>
                    <select
                      id="profile-target-year"
                      value={targetYear}
                      onChange={(e) =>
                        setTargetYear(Number(e.target.value) || 2027)
                      }
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground tabular-nums focus:border-sky-500 focus:outline-none"
                    >
                      {TARGET_YEAR_OPTIONS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-primary-goal"
                      className="block text-xs font-bold text-foreground-soft"
                    >
                      Primary Study Goal
                    </label>
                    <select
                      id="profile-primary-goal"
                      value={primaryGoal}
                      onChange={(e) =>
                        setPrimaryGoal(e.target.value as PrimaryGoalKey)
                      }
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground focus:border-sky-500 focus:outline-none"
                    >
                      {PRIMARY_GOAL_OPTIONS.map((g) => (
                        <option key={g.key} value={g.key}>
                          {t(g.labelKey)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-custom-goal-note"
                      className="block text-xs font-bold text-foreground-soft"
                    >
                      Personal Goal Motivation Note
                    </label>
                    <input
                      id="profile-custom-goal-note"
                      type="text"
                      maxLength={120}
                      value={customGoalNote}
                      onChange={(e) => setCustomGoalNote(e.target.value)}
                      placeholder="e.g., Crack my target exam with consistent daily focus"
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                {availableSubjectOptions.length > 0 && (
                  <div data-testid="student-profile-favorite-subjects-editor">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="block text-xs font-bold text-foreground-soft">
                        {t('gamification.profile.favoriteSubjects')} (Max 5)
                      </span>
                      <span
                        data-testid="favorite-subjects-count-badge"
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          favoriteSubjectIds.length >= 5
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {favoriteSubjectIds.length} / 5{' '}
                        {isHi ? 'चयनित' : 'selected'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {availableSubjectOptions.map((subj) => {
                        const isSelected = favoriteSubjectIds.some((id) => {
                          if (id === subj.id) return true;
                          return (
                            resolveFavoriteSubjectOptionMatch(id, [subj]) !==
                            null
                          );
                        });
                        const isLimitBlocked =
                          !isSelected && favoriteSubjectIds.length >= 5;
                        return (
                          <button
                            key={subj.id}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`favorite-subject-option-${subj.subjectKey || subj.id}`}
                            onClick={() => toggleFavoriteSubject(subj.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                              isSelected
                                ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                                : isLimitBlocked
                                  ? 'border-border/70 bg-surface/60 text-foreground-muted opacity-75 hover:opacity-100'
                                  : 'border-border bg-surface text-foreground-soft hover:border-sky-400 hover:text-foreground'
                            }`}
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>{subj.name}</span>
                            {isSelected && <Check className="h-3 w-3" />}
                          </button>
                        );
                      })}
                    </div>
                    {(favoriteSubjectIds.length >= 5 || limitFeedback) && (
                      <p
                        data-testid="favorite-subjects-limit-indicator"
                        className={`mt-1.5 text-[11px] font-semibold ${
                          limitFeedback
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-foreground-muted'
                        }`}
                      >
                        {isHi
                          ? 'अधिकतम 5 पसंदीदा विषय चुने जा सकते हैं। किसी नए विषय को जोड़ने के लिए पहले एक को हटाएँ।'
                          : 'Maximum 5 favorite subjects selected. Deselect any selected subject to replace it.'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 4. Study Hours Editor */}
            {(activeEditTab === 'all' || activeEditTab === 'study_hours') && (
              <div
                data-testid="academy-editor-study-hours-section"
                className="space-y-4 rounded-2xl border border-border bg-surface-elevated/40 p-4"
              >
                <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                  <Clock className="h-4 w-4" />
                  <span>3. Study Hours & Schedule</span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-xs font-bold text-foreground-soft">
                      Daily Study Hours Preset
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {DAILY_DURATION_PRESETS.map((preset) => {
                        const resolved = resolveAvailabilityMinutesRange(
                          preset.id,
                        );
                        const isSelected =
                          dailyMinutesDraft ===
                          resolved.canonicalDailyGoalMinutes;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`profile-study-hours-preset-${preset.id}`}
                            onClick={() =>
                              setDailyMinutesDraft(
                                resolved.canonicalDailyGoalMinutes,
                              )
                            }
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-border bg-surface text-foreground-soft hover:border-emerald-500/50 hover:text-foreground'
                            }`}
                          >
                            {preset.targetHoursLabel} ({t(preset.labelKey)})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-daily-study-minutes"
                      className="block text-xs font-bold text-foreground-soft"
                    >
                      Exact Daily Study Target (Minutes)
                    </label>
                    <input
                      id="profile-daily-study-minutes"
                      type="number"
                      min={30}
                      max={960}
                      step={15}
                      value={dailyMinutesDraft}
                      onChange={(e) =>
                        setDailyMinutesDraft(Number(e.target.value) || 60)
                      }
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground tabular-nums focus:border-emerald-500 focus:outline-none sm:max-w-xs"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-foreground-soft">
                    Active Study Days of the Week
                  </span>
                  <div className="mt-1.5 grid grid-cols-7 gap-2 sm:max-w-lg">
                    {WEEKDAYS.map((dayItem) => {
                      const selected = availableDaysDraft.includes(dayItem.day);
                      return (
                        <button
                          key={dayItem.day}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleAvailableDay(dayItem.day)}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            selected
                              ? 'border-primary bg-primary text-background'
                              : 'border-border bg-surface text-foreground-soft hover:text-foreground'
                          }`}
                        >
                          {t(dayItem.shortKey)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                data-testid="student-profile-save-button"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-900/20 bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow-[3px_3px_0_rgba(15,23,42,0.95)] transition hover:bg-amber-300 dark:border-amber-300"
              >
                <Save className="h-4 w-4" />
                {t('gamification.profile.saveProfile')}
              </button>

              {savedBanner && (
                <span
                  data-testid="student-profile-saved-banner"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"
                >
                  <Check className="h-4 w-4" />
                  {t('gamification.profile.savedBanner')}
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* E. ACHIEVEMENT SHOWCASE & LIFETIME SNAPSHOT */}
      <section
        data-testid="student-achievement-showcase"
        className="flex flex-col justify-between rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
                <Trophy className="h-5 w-5 text-amber-500" />
                {t('gamification.profile.showcaseTitle')}
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 tabular-nums dark:text-amber-300">
                  {pinnedAchievements.length} / {maxShowcaseSlots}
                </span>
              </h2>
            </div>

            <Link
              to={ROUTES.gamificationBadges}
              data-testid="student-profile-manage-showcase-link"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
            >
              <span>{t('gamification.profile.manageShowcase')}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pinnedAchievements.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface-elevated/40 p-6 text-center">
              <Award className="h-9 w-9 text-amber-500/60" />
              <p className="mt-2 max-w-md text-xs font-semibold text-foreground-soft sm:text-sm">
                {t('gamification.profile.emptyShowcase', {
                  max: maxShowcaseSlots,
                })}
              </p>
              <Link
                to={ROUTES.gamificationBadges}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-xs hover:bg-amber-300"
              >
                <Trophy className="h-3.5 w-3.5" />
                {t('gamification.profile.manageShowcase')}
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              {pinnedAchievements.map((item) => {
                const copy = getLocalizedAchievementCopy(
                  item.definition,
                  language,
                );
                return (
                  <Link
                    key={item.definition.id}
                    to={`${ROUTES.gamificationAchievements}?highlight=${item.definition.id}`}
                    data-testid={`profile-pinned-badge-${item.definition.id}`}
                    className="group flex flex-col items-center rounded-2xl border-2 border-amber-500/35 bg-gradient-to-b from-amber-500/10 via-surface to-surface-elevated p-4 text-center transition hover:-translate-y-0.5 hover:border-amber-500 hover:shadow-md"
                  >
                    <AchievementBadge3D
                      category={item.definition.category}
                      rarity={item.definition.rarity}
                      iconName={item.definition.iconKey}
                      isUnlocked={true}
                      size="md"
                    />
                    <div className="mt-2.5 line-clamp-1 text-xs font-black text-amber-700 uppercase dark:text-amber-300">
                      {copy.badgeTitle}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-sm font-bold text-foreground">
                      {copy.name}
                    </div>
                    <span className="mt-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-800 uppercase tabular-nums dark:text-amber-200">
                      {t(`gamification.rarity.${item.definition.rarity}`)} • +
                      {item.definition.xpReward} XP
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Compact Lifetime Milestones Strip (keeps profile summary concise without repeating full Dashboard analytics) */}
        <div
          data-testid="student-academic-milestones"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-xs"
        >
          <div className="flex flex-wrap items-center gap-3 text-foreground-soft">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <UserCheck className="h-3.5 w-3.5 text-amber-500" />
              <span>{t('gamification.hub.achievementsUnlocked')}:</span>
              <strong className="font-bold text-foreground tabular-nums">
                {analyticsSummary?.unlockedAchievementsCount ?? 0} /{' '}
                {analyticsSummary?.totalAchievementsCount ?? 45}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span
              data-testid="student-milestone-mastered-topics"
              className="inline-flex items-center gap-1 font-semibold"
            >
              <span>{t('gamification.profile.masteredTopics')}:</span>
              <strong className="font-bold text-foreground tabular-nums">
                {analyticsSummary?.masteredTopicsCount ?? 0}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <span>{t('gamification.profile.focusHours')}:</span>
              <strong
                data-testid="student-profile-study-time"
                className="font-bold text-foreground tabular-nums"
              >
                {(analyticsSummary?.totalStudyMinutes ?? 0) > 0 &&
                (analyticsSummary?.totalStudyMinutes ?? 0) < 60
                  ? `${analyticsSummary?.totalStudyMinutes ?? 0}m`
                  : `${analyticsSummary?.totalFocusHours ?? 0}h`}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <Flame className="h-3.5 w-3.5 text-orange-500" />
              <strong
                data-testid="student-profile-streak-days"
                className="font-bold text-foreground tabular-nums"
              >
                {analyticsSummary?.currentStreakDays ?? 0}d
              </strong>
            </span>
          </div>

          <Link
            to={ROUTES.gamificationAchievements}
            className="font-bold text-sky-600 hover:underline dark:text-sky-400"
          >
            {t('gamification.hub.viewAllAchievements')} →
          </Link>
        </div>
      </section>

      {/* F. MEMBERSHIP, Z-COINS WALLET & REFERRALS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          data-testid="student-profile-commerce-strip"
          className="flex flex-col justify-between rounded-3xl border border-border bg-surface p-5 shadow-card lg:col-span-5"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-foreground-muted">
                {t('nav.membership')} & {t('nav.wallet')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Crown className="h-3.5 w-3.5" />
                {isProTier
                  ? t('membership.tier.pro')
                  : t('membership.tier.free')}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-surface-elevated/60 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
                  {t('commerce.wallet.availableBalance')}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <ZCoinIcon size={22} />
                  <span className="font-mono text-2xl font-black text-foreground tabular-nums">
                    {coinBalance.toLocaleString()}
                  </span>
                </div>
              </div>
              <Link
                to={ROUTES.wallet}
                className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-hover"
              >
                {t('nav.wallet')}
              </Link>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={ROUTES.membership}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition-colors hover:bg-amber-400"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>
                {isProTier
                  ? t('commerce.membership.extendPro')
                  : t('nav.membership')}
              </span>
            </Link>
            <Link
              to={ROUTES.rewardsShop}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:bg-surface-hover"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{t('nav.rewardsShop')}</span>
            </Link>
          </div>
        </section>

        <div className="lg:col-span-7">
          <ReferralCard compact />
        </div>
      </div>
    </PageContainer>
  );
};
