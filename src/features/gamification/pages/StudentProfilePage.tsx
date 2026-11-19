import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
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
import { LeagueProgressionCard } from '@/features/practice/components/league/LeagueProgressionCard';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  calculateAcademicProfileCompletion,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import {
  resolveAuthoritativeStudyTargets,
  resolveEducationSummary,
  resolveTargetExamSummary,
} from '@/services/student/canonicalStudentService';
import {
  CORE_SUBJECT_TEMPLATES,
  SUBJECT_COLORS,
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

  const [displayName, setDisplayName] = useState(resolvedInitialDisplayName);
  const [bioStatus, setBioStatus] = useState(profile.bioStatus);
  const [academicFocus, setAcademicFocus] = useState(
    canonicalExam.hasSelectedExam
      ? canonicalExam.allExamsLabel
      : profile.academicFocus || '',
  );
  const [favoriteSubjectIds, setFavoriteSubjectIds] = useState<string[]>(() =>
    normalizeFavoriteSubjectIdsToAvailableOptions(
      profile.favoriteSubjectIds,
      availableSubjectOptions,
      5,
    ),
  );
  const [savedBanner, setSavedBanner] = useState(false);
  const [limitFeedback, setLimitFeedback] = useState(false);
  const [isEditingOpen, setIsEditingOpen] = useState(true);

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
        ? canonicalExam.allExamsLabel
        : profile.academicFocus || '',
    );
    setFavoriteSubjectIds(
      normalizeFavoriteSubjectIdsToAvailableOptions(
        profile.favoriteSubjectIds,
        availableSubjectOptions,
        5,
      ),
    );
    setLimitFeedback(false);
  }, [
    profile,
    availableSubjectOptions,
    onboardingProfile.displayName,
    onboardingProfile.fullName,
    canonicalExam.hasSelectedExam,
    canonicalExam.allExamsLabel,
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
      const targetOption = availableSubjectOptions.find((o) => o.id === subjectId);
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
          return resolveFavoriteSubjectOptionMatch(id, [targetOption]) === null;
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName =
      displayName.trim() || t('gamification.profile.defaultScholarName');
    const cleanedFocus =
      academicFocus.trim() || canonicalExam.allExamsLabel || 'General Mastery';
    const normalizedFavorites = normalizeFavoriteSubjectIdsToAvailableOptions(
      favoriteSubjectIds,
      availableSubjectOptions,
      5,
    );
    await updatePersonalizationProfile({
      displayName: cleanedName,
      bioStatus: bioStatus.trim() || 'Consistent daily focus & revision.',
      academicFocus: cleanedFocus,
      favoriteSubjectIds: normalizedFavorites,
    });
    await updateProfileDraft({
      displayName: cleanedName,
      fullName: onboardingProfile.fullName?.trim() || cleanedName,
    });
    setFavoriteSubjectIds(normalizedFavorites);
    setLimitFeedback(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleEditButtonClick = () => {
    setIsEditingOpen(true);
    window.requestAnimationFrame(() => {
      editSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  // Resolve equipped profile banner theme class
  const bannerThemeClass =
    profile.equippedProfileThemeId === 'reward_theme_grandmaster_gold'
      ? 'from-amber-100 via-orange-50/90 to-yellow-100/90 border-amber-500/40 dark:from-amber-950/90 dark:via-slate-900 dark:to-yellow-950/80 dark:border-amber-500/40'
      : profile.equippedProfileThemeId === 'reward_theme_community_scholar'
        ? 'from-orange-100 via-stone-50 to-amber-50/90 border-orange-500/40 dark:from-stone-900 dark:via-orange-950/70 dark:to-slate-900 dark:border-orange-500/40'
        : profile.equippedProfileThemeId === 'reward_theme_aurora_horizon'
          ? 'from-emerald-50 via-cyan-50/85 to-indigo-50/90 border-emerald-500/35 dark:from-emerald-950/85 dark:via-teal-950/80 dark:to-indigo-950/85 dark:border-emerald-500/40'
          : profile.equippedProfileThemeId === 'reward_theme_midnight_scholar'
            ? 'from-indigo-50 via-slate-50 to-violet-50/90 border-indigo-500/35 dark:from-slate-900 dark:via-indigo-950 dark:to-violet-950 dark:border-indigo-500/40'
            : 'from-sky-50 via-white to-indigo-50/85 border-slate-900/15 dark:from-sky-950/90 dark:via-slate-900 dark:to-indigo-950/85 dark:border-slate-700/80';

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

          {/* Meaningful Profile Actions Only: Customize Avatar, Edit Profile, Settings */}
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
              onClick={handleEditButtonClick}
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

                <span className="inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-white/85 px-2.5 py-1 text-xs font-bold text-amber-800 dark:border-amber-500/30 dark:bg-slate-800/85 dark:text-amber-300">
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
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                  {levelSnapshot.totalXp.toLocaleString()} XP
                </div>
              </div>
              <span className="inline-flex items-center rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-sky-400/20 dark:text-sky-200">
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
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground-soft dark:text-slate-300">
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

      {/* C & D. ACADEMIC SUMMARY + ACHIEVEMENT SHOWCASE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* C. Compact Academic Summary (5 cols) */}
        <section
          data-testid="student-academic-summary"
          data-tour-target="profile.exam-targets"
          className="flex flex-col justify-between rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card lg:col-span-5 dark:border-slate-800"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
                <BookOpen className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                {t('gamification.profile.academicPortfolioTitle')}
              </h2>
              <button
                type="button"
                onClick={handleEditButtonClick}
                className="text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {t('gamification.profile.editProfile')}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-surface-elevated/60 p-3.5">
                <div className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                  {t('gamification.profile.targetExamLabel')}
                </div>
                <div
                  data-testid="student-profile-target-exam"
                  className="mt-1 truncate text-sm font-black text-foreground"
                >
                  {resolvedTargetExam}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface-elevated/60 p-3.5">
                <div className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                  {t('gamification.profile.academicStreamLabel')}
                </div>
                <div
                  data-testid="student-profile-education-level"
                  className="mt-1 truncate text-sm font-black text-foreground"
                >
                  {resolvedAcademicStream}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface-elevated/60 p-3.5">
                <div className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                  {t('gamification.profile.dailyTargetLabel')}
                </div>
                <div
                  data-testid="student-profile-daily-target"
                  className="mt-1 text-sm font-black text-emerald-700 dark:text-emerald-300"
                >
                  {t('gamification.profile.dailyTargetMinutes', {
                    minutes: dailyStudyTargetMinutes,
                  })}
                  <span className="ml-1.5 text-xs font-semibold text-foreground-soft">
                    ({Math.round((weeklyStudyTargetMinutes / 60) * 10) / 10}h/wk)
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface-elevated/60 p-3.5">
                <div className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                  {t('gamification.profile.equippedTitle')}
                </div>
                <div className="mt-1 truncate text-sm font-black text-amber-700 dark:text-amber-300">
                  {equippedTitleLabel}
                </div>
              </div>
            </div>

            {/* Favorite Subjects */}
            <div>
              <div className="text-xs font-bold text-foreground-soft">
                {t('gamification.profile.favoriteSubjects')}
              </div>
              {favoriteSubjectsResolved.length === 0 ? (
                <p className="mt-1.5 text-xs text-foreground-muted">
                  {t('gamification.profile.notConfiguredYet')}
                </p>
              ) : (
                <div
                  data-testid="student-profile-favorite-subjects-summary"
                  className="mt-2 flex flex-wrap gap-2"
                >
                  {favoriteSubjectsResolved.map((subj) => {
                    const colorHex =
                      SUBJECT_COLORS.find((c) => c.key === subj.colorKey)?.hex ??
                      '#0ea5e9';
                    return (
                      <span
                        key={subj.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs font-bold text-foreground"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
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

          <div className="mt-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-3.5 py-2.5 text-xs text-foreground-soft">
            <span className="font-bold text-foreground">
              {t('gamification.profile.motto')}:
            </span>{' '}
            “{profile.bioStatus}”
          </div>
        </section>

        {/* D. Achievement Showcase (7 cols) */}
        <section
          data-testid="student-achievement-showcase"
          className="flex flex-col justify-between rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card lg:col-span-7 dark:border-slate-800"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  {t('gamification.profile.showcaseTitle')}
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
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
              <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface-elevated/40 p-8 text-center">
                <Award className="h-10 w-10 text-amber-500/60" />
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
                      <span className="mt-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-800 uppercase dark:text-amber-200">
                        {t(`gamification.rarity.${item.definition.rarity}`)} • +
                        {item.definition.xpReward} XP
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-foreground-soft">
            <span>
              {t('gamification.badges.slotsDisplayed', {
                count: pinnedAchievements.length,
                max: maxShowcaseSlots,
              })}
            </span>
            <Link
              to={ROUTES.gamificationAchievements}
              className="font-bold text-sky-600 hover:underline dark:text-sky-400"
            >
              {t('gamification.hub.viewAllAchievements')} →
            </Link>
          </div>
        </section>
      </div>

      {/* D2. LEAGUE & COMPETITIVE PROGRESSION */}
      <LeagueProgressionCard />

      {/* D3. MEMBERSHIP, Z-COINS WALLET & REFERRALS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          data-testid="student-profile-commerce-strip"
          className="flex flex-col justify-between rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card lg:col-span-5 dark:border-slate-800"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-foreground-muted">
                {t('nav.membership')} & {t('nav.wallet')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Crown className="h-3.5 w-3.5" />
                {isProTier ? t('membership.tier.pro') : t('membership.tier.free')}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-surface-elevated/60 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
                  {t('commerce.wallet.availableBalance')}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <ZCoinIcon size={22} />
                  <span className="font-mono text-2xl font-black text-foreground">
                    {coinBalance.toLocaleString()}
                  </span>
                </div>
              </div>
              <Link
                to={ROUTES.wallet}
                className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground hover:bg-surface-hover transition-colors"
              >
                {t('nav.wallet')}
              </Link>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={ROUTES.membership}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition-colors"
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
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-bold text-foreground hover:bg-surface-hover transition-colors"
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

      {/* E. SMALL ACADEMIC MILESTONES */}
      <section
        data-testid="student-academic-milestones"
        className="rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card dark:border-slate-800"
      >
        <h2 className="text-lg font-black text-foreground">
          {t('gamification.profile.milestonesTitle')}
        </h2>

        <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Award className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t('gamification.hub.achievementsUnlocked')}
              </span>
            </div>
            <div className="mt-1.5 text-xl font-black text-foreground">
              {analyticsSummary?.unlockedAchievementsCount ?? 0} /{' '}
              {analyticsSummary?.totalAchievementsCount ?? 45}
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-violet-800 dark:text-violet-300">
              <Target className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t('gamification.profile.quizzesCompleted')}
              </span>
            </div>
            <div className="mt-1.5 text-xl font-black text-foreground">
              {analyticsSummary?.completedQuizzesCount ?? 0}
            </div>
          </div>

          <div
            data-testid="student-milestone-mastered-topics"
            className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t('gamification.profile.masteredTopics')}
              </span>
            </div>
            <div className="mt-1.5 text-xl font-black text-foreground">
              {analyticsSummary?.masteredTopicsCount ?? 0}
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-800 dark:text-cyan-300">
              <Clock className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t('gamification.profile.focusHours')}
              </span>
            </div>
            <div
              data-testid="student-profile-study-time"
              className="mt-1.5 text-xl font-black text-foreground"
            >
              {(analyticsSummary?.totalStudyMinutes ?? 0) > 0 &&
              (analyticsSummary?.totalStudyMinutes ?? 0) < 60
                ? `${analyticsSummary?.totalStudyMinutes ?? 0}m`
                : `${analyticsSummary?.totalFocusHours ?? 0}h`}
            </div>
          </div>

          <div className="col-span-2 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-3.5 sm:col-span-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-800 dark:text-orange-300">
              <Flame className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t('gamification.profile.currentStreakDays')}
              </span>
            </div>
            <div
              data-testid="student-profile-streak-days"
              className="mt-1.5 text-xl font-black text-foreground"
            >
              {analyticsSummary?.currentStreakDays ?? 0}d
            </div>
          </div>
        </div>
      </section>

      {/* F. COMPACT EDIT PROFILE SECTION */}
      {isEditingOpen && (
        <section
          ref={editSectionRef}
          data-testid="student-profile-edit-section"
          className="rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card dark:border-slate-800"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
              <Edit3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              {t('gamification.profile.editIdentityTitle')}
            </h2>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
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
                  htmlFor="profile-academic-focus"
                  className="block text-xs font-bold text-foreground-soft"
                >
                  {t('gamification.profile.academicFocus')}
                </label>
                <input
                  id="profile-academic-focus"
                  type="text"
                  maxLength={60}
                  value={academicFocus}
                  onChange={(e) => setAcademicFocus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-sm font-semibold text-foreground focus:border-sky-500 focus:outline-none"
                />
              </div>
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

            {availableSubjectOptions.length > 0 && (
              <div data-testid="student-profile-favorite-subjects-editor">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="block text-xs font-bold text-foreground-soft">
                    {t('gamification.profile.favoriteSubjects')} (Max 5)
                  </span>
                  <span
                    data-testid="favorite-subjects-count-badge"
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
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
                        resolveFavoriteSubjectOptionMatch(id, [subj]) !== null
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
                              ? 'border-border/70 bg-surface-elevated/60 text-foreground-muted opacity-75 hover:opacity-100'
                              : 'border-border bg-surface-elevated text-foreground-soft hover:border-sky-400 hover:text-foreground'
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
    </PageContainer>
  );
};
