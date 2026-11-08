import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Check,
  Clock,
  Flame,
  Mountain,
  Palette,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { notify } from '@/components/ui/notify';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useSubjectStore } from '@/store/useSubjectStore';

export const StudentProfilePage: React.FC = () => {
  const { t, language } = useTranslation();
  const { user: authUser, isAuthenticated } = useAuth();
  const isHi = language === 'hi';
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
  const getActiveEnvironment = useGamificationStore(
    (s) => s.getActiveEnvironment,
  );

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const subjects = subjectsWithMetrics.map((m) => m.subject);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);
  const streakSummary = useConsistencyStore((s) => s.streakSummary);
  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bioStatus, setBioStatus] = useState(profile.bioStatus);
  const [academicFocus, setAcademicFocus] = useState(profile.academicFocus);
  const [favoriteSubjectIds, setFavoriteSubjectIds] = useState<string[]>(
    profile.favoriteSubjectIds,
  );

  useEffect(() => {
    void hydrateAndSync();
    void loadSubjects();
    void loadConsistencyModule();
  }, [hydrateAndSync, loadSubjects, loadConsistencyModule]);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setBioStatus(profile.bioStatus);
    setAcademicFocus(profile.academicFocus);
    setFavoriteSubjectIds(profile.favoriteSubjectIds);
  }, [
    profile.displayName,
    profile.bioStatus,
    profile.academicFocus,
    profile.favoriteSubjectIds,
  ]);

  const activeEnv = getActiveEnvironment();
  const pinnedAchievements = evaluatedAchievements.filter((a) =>
    profile.showcaseAchievementIds.includes(a.definition.id),
  );
  const equippedTitle = evaluatedRewards.find(
    (r) => r.definition.id === profile.equippedTitleId,
  );

  const toggleFavoriteSubject = (subjectId: string) => {
    setFavoriteSubjectIds((prev) =>
      prev.includes(subjectId)
        ? prev.filter((id) => id !== subjectId)
        : [...prev, subjectId],
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePersonalizationProfile({
      displayName,
      bioStatus,
      academicFocus,
      favoriteSubjectIds,
    });
    notify.success(t('gamification.profile.savedSuccess'));
  };

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      {/* Student Identity Card & Real Statistics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center text-center">
            <StudentAvatarRenderer config={profile.avatar} size="xl" />
            <span className="mt-3 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {equippedTitle
                ? isHi
                  ? equippedTitle.definition.nameHi
                  : equippedTitle.definition.name
                : 'Dedicated Aspirant'}
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
              {profile.displayName}
            </h2>
            <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
              {profile.academicFocus}
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {profile.bioStatus}
            </p>

            <div className="mt-3 w-full rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
              {isAuthenticated && authUser ? (
                <div className="space-y-0.5">
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Cloud Verified Account ({authUser.provider.toUpperCase()})
                  </p>
                  <p className="truncate">{authUser.email}</p>
                  <p className="text-[10px] text-slate-400">
                    Joined {new Date(authUser.createdAt).toLocaleDateString()} •{' '}
                    {authUser.emailVerified ? 'Email Verified' : 'Unverified'}
                  </p>
                </div>
              ) : (
                <p className="text-center font-medium text-slate-500 dark:text-slate-400">
                  Local-Only Student Workspace (Offline Ready)
                </p>
              )}
            </div>

            <div className="mt-5 flex w-full gap-2">
              <Link
                to={ROUTES.gamificationAvatar}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                <Palette className="h-3.5 w-3.5" />
                <span>{t('gamification.tabs.avatar')}</span>
              </Link>
              <Link
                to={ROUTES.gamificationEnvironments}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Mountain className="h-3.5 w-3.5" />
                <span>{isHi ? activeEnv.nameHi : activeEnv.name}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Verified Academic & Gamification Metrics */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {t('gamification.profile.statsTitle')}
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {t('gamification.hub.totalXpLabel')}
                </span>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {levelSnapshot.totalXp.toLocaleString()} XP
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-sky-500" />
                  Focus Hours
                </span>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {analyticsSummary?.focusHoursTotal ?? 0} hrs
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Flame className="h-3.5 w-3.5 text-orange-500" />
                  Current Streak
                </span>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {streakSummary?.currentStreakDays ?? 0} days
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Target className="h-3.5 w-3.5 text-emerald-500" />
                  Quizzes Completed
                </span>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {analyticsSummary?.completedQuizzesTotal ?? 0}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                  Mastered Questions
                </span>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {analyticsSummary?.masteredRevisionQuestionsTotal ?? 0}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Award className="h-3.5 w-3.5 text-amber-500" />
                  {t('gamification.tabs.achievements')}
                </span>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {analyticsSummary?.unlockedAchievementsCount ?? 0}/
                  {analyticsSummary?.totalAchievementsCount ?? 45}
                </p>
              </div>
            </div>
          </div>

          {/* Achievement Showcase */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t('gamification.profile.showcaseTitle')}
              </h3>
              <Link
                to={ROUTES.gamificationBadges}
                className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                Manage Showcase
              </Link>
            </div>

            {pinnedAchievements.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {t('gamification.profile.emptyShowcase')}
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {pinnedAchievements.map((item) => (
                  <div
                    key={item.definition.id}
                    className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50/40 p-3 dark:border-sky-900/50 dark:bg-sky-950/20"
                  >
                    <Shield className="h-5 w-5 shrink-0 text-amber-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {isHi
                          ? item.definition.badgeTitleHi
                          : item.definition.badgeTitle}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {isHi ? item.definition.nameHi : item.definition.name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Student Identity Form */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {t('gamification.profile.title')}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('gamification.profile.subtitle')}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('gamification.profile.displayName')}
            </label>
            <input
              id="profile-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="profile-academic-focus"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('gamification.profile.academicFocus')}
            </label>
            <input
              id="profile-academic-focus"
              type="text"
              value={academicFocus}
              onChange={(e) => setAcademicFocus(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="profile-bio-status"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t('gamification.profile.bioStatus')}
            </label>
            <input
              id="profile-bio-status"
              type="text"
              value={bioStatus}
              onChange={(e) => setBioStatus(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="mt-4">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('gamification.profile.favoriteSubjects')}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {subjects.map((subj) => {
                const selected = favoriteSubjectIds.includes(subj.id);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => toggleFavoriteSubject(subj.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                      selected
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
                    )}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                    <span>{subj.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
          >
            <Check className="h-4 w-4" />
            <span>{t('gamification.profile.saveProfile')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
