import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  HelpCircle,
  Layers,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QuestBoardHeroVisual } from '@/features/missions/components/QuestBoardHeroVisual';
import { useTranslation } from '@/hooks/useTranslation';
import { getIsoDayOfWeek } from '@/services/analytics/dateRangeUtils';
import {
  formatMissionProgressDisplay,
  getMissionRarity,
  getMissionXpReward,
  type MissionProgressFormatLabels,
} from '@/services/consistency/missionEngine';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import type {
  MissionCategory,
  MissionInstance,
  MissionRarity,
} from '@/types/domain';

type QuestBoardTab = 'daily' | 'weekly';

function getQuestCategoryTheme(category: MissionCategory) {
  switch (category) {
    case 'study_time':
    case 'weekly_study_time':
      return {
        Icon: Flame,
        iconBg:
          'from-sky-500 to-cyan-600 text-white shadow-sky-500/30 dark:from-sky-400 dark:to-cyan-600',
        barGradient: 'from-sky-500 via-cyan-400 to-emerald-400',
        accentBorder:
          'hover:border-sky-400/70 dark:hover:border-sky-400/60',
      };
    case 'focus_sessions':
    case 'weekly_focus_sessions':
      return {
        Icon: Zap,
        iconBg:
          'from-violet-500 to-indigo-600 text-white shadow-violet-500/30 dark:from-violet-500 dark:to-purple-700',
        barGradient: 'from-violet-500 via-fuchsia-500 to-sky-400',
        accentBorder:
          'hover:border-violet-400/70 dark:hover:border-violet-400/60',
      };
    case 'timetable_session':
      return {
        Icon: Calendar,
        iconBg:
          'from-amber-500 to-orange-600 text-white shadow-amber-500/30 dark:from-amber-400 dark:to-orange-600',
        barGradient: 'from-amber-400 via-orange-500 to-rose-500',
        accentBorder:
          'hover:border-amber-400/70 dark:hover:border-amber-400/60',
      };
    case 'subject_study':
    case 'weekly_subject_target':
    case 'weekly_multi_subject':
      return {
        Icon: BookOpen,
        iconBg:
          'from-emerald-500 to-teal-600 text-white shadow-emerald-500/30 dark:from-emerald-400 dark:to-teal-600',
        barGradient: 'from-emerald-400 via-teal-400 to-cyan-500',
        accentBorder:
          'hover:border-emerald-400/70 dark:hover:border-emerald-400/60',
      };
    case 'topic_progress':
      return {
        Icon: Layers,
        iconBg:
          'from-fuchsia-500 to-pink-600 text-white shadow-fuchsia-500/30 dark:from-fuchsia-500 dark:to-rose-600',
        barGradient: 'from-fuchsia-500 via-pink-500 to-amber-400',
        accentBorder:
          'hover:border-fuchsia-400/70 dark:hover:border-fuchsia-400/60',
      };
    case 'practice_questions':
      return {
        Icon: Swords,
        iconBg:
          'from-indigo-500 to-blue-600 text-white shadow-indigo-500/30 dark:from-indigo-400 dark:to-blue-600',
        barGradient: 'from-indigo-500 via-sky-500 to-cyan-400',
        accentBorder:
          'hover:border-indigo-400/70 dark:hover:border-indigo-400/60',
      };
    case 'revision_items':
      return {
        Icon: RotateCcw,
        iconBg:
          'from-rose-500 to-pink-600 text-white shadow-rose-500/30 dark:from-rose-400 dark:to-pink-600',
        barGradient: 'from-rose-500 via-pink-500 to-violet-500',
        accentBorder:
          'hover:border-rose-400/70 dark:hover:border-rose-400/60',
      };
    default:
      return {
        Icon: Shield,
        iconBg:
          'from-teal-500 to-emerald-600 text-white shadow-teal-500/30 dark:from-teal-400 dark:to-emerald-600',
        barGradient: 'from-teal-400 via-emerald-500 to-lime-400',
        accentBorder:
          'hover:border-teal-400/70 dark:hover:border-teal-400/60',
      };
  }
}

function getRarityBadgeStyle(rarity: MissionRarity): string {
  switch (rarity) {
    case 'epic':
      return 'border-violet-400/50 bg-violet-500/15 text-violet-700 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200';
    case 'rare':
      return 'border-sky-400/50 bg-sky-500/15 text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200';
    case 'special':
      return 'border-amber-400/60 bg-amber-500/15 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200';
    default:
      return 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-300';
  }
}

export function MissionsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const status = useConsistencyStore((s) => s.status);
  const referenceDateKey = useConsistencyStore((s) => s.referenceDateKey);
  const dailyMissions = useConsistencyStore((s) => s.dailyMissions);
  const weeklyMissions = useConsistencyStore((s) => s.weeklyMissions);
  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );

  const gamificationStatus = useGamificationStore((s) => s.status);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const hydrateAndSyncGamification = useGamificationStore(
    (s) => s.hydrateAndSync,
  );

  const [activeTab, setActiveTab] = useState<QuestBoardTab>('daily');

  useEffect(() => {
    void loadConsistencyModule({ emitNotifications: true });
    void hydrateAndSyncGamification({ emitNotifications: false });
  }, [loadConsistencyModule, hydrateAndSyncGamification]);

  const progressLabels: MissionProgressFormatLabels = useMemo(
    () => ({
      unitLabels: {
        minutes: t('consistency.missions.units.minutes'),
        sessions: t('consistency.missions.units.sessions'),
        subjects: t('consistency.missions.units.subjects'),
        topics: t('consistency.missions.units.topics'),
        days: t('consistency.missions.units.days'),
        questions: t('consistency.missions.units.questions'),
        reviews: t('consistency.missions.units.reviews'),
      },
      completedLabel: t('consistency.missions.status.completed'),
    }),
    [t],
  );

  const dailyCompletedCount = useMemo(
    () => dailyMissions.filter((m) => m.status === 'completed').length,
    [dailyMissions],
  );
  const weeklyCompletedCount = useMemo(
    () => weeklyMissions.filter((m) => m.status === 'completed').length,
    [weeklyMissions],
  );

  const allDailyCompleted =
    dailyMissions.length > 0 && dailyCompletedCount === dailyMissions.length;
  const allWeeklyCompleted =
    weeklyMissions.length > 0 && weeklyCompletedCount === weeklyMissions.length;

  // Remaining days in current Monday..Sunday week
  const remainingDaysInWeek = useMemo(() => {
    const isoDay = getIsoDayOfWeek(referenceDateKey); // 1 (Mon) .. 7 (Sun)
    return Math.max(0, 7 - isoDay);
  }, [referenceDateKey]);

  const weeklyRemainingLabel = useMemo(() => {
    if (remainingDaysInWeek === 0) {
      return t('consistency.missions.weeklyHeader.lastDayRemaining');
    }
    if (remainingDaysInWeek === 1) {
      return t('consistency.missions.weeklyHeader.oneDayRemaining');
    }
    return t('consistency.missions.weeklyHeader.daysRemaining', {
      days: remainingDaysInWeek,
    });
  }, [remainingDaysInWeek, t]);

  const renderQuestCard = (mission: MissionInstance, index: number) => {
    const isCompleted = mission.status === 'completed';
    const isExpired = mission.status === 'expired';
    const isInProgress = mission.status === 'in_progress';

    const rarity = getMissionRarity(mission);
    const xpReward = getMissionXpReward(mission);
    const theme = getQuestCategoryTheme(mission.category);
    const formattedProgress = formatMissionProgressDisplay(
      mission,
      progressLabels,
    );
    const IconComponent = theme.Icon;

    const statusBadgeClass = isCompleted
      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
      : isInProgress
        ? 'border-sky-400/60 bg-sky-500/15 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200'
        : isExpired
          ? 'border-rose-400/50 bg-rose-500/15 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
          : 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

    const handleCardAction = () => {
      if (isCompleted || isExpired) return;
      navigate(mission.actionRoute);
    };

    return (
      <motion.article
        key={mission.id}
        data-testid={`mission-card-${mission.id}`}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.25,
          delay: prefersReducedMotion ? 0 : index * 0.05,
        }}
        whileHover={
          prefersReducedMotion || isCompleted || isExpired
            ? undefined
            : { y: -3 }
        }
        onClick={handleCardAction}
        role={!isCompleted && !isExpired ? 'button' : undefined}
        tabIndex={!isCompleted && !isExpired ? 0 : undefined}
        onKeyDown={(e) => {
          if (
            !isCompleted &&
            !isExpired &&
            (e.key === 'Enter' || e.key === ' ')
          ) {
            e.preventDefault();
            handleCardAction();
          }
        }}
        className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 p-5 transition-all ${
          isCompleted
            ? 'border-emerald-400/80 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/60 shadow-[0_8px_24px_rgba(16,185,129,0.16)] dark:border-emerald-500/60 dark:from-emerald-950/35 dark:via-[#111A2D] dark:to-amber-950/20'
            : isExpired
              ? 'border-slate-200/80 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-[#111A2D]/60'
              : `cursor-pointer border-slate-200/90 bg-white shadow-[0_6px_20px_rgba(15,23,42,0.06)] dark:border-slate-800/90 dark:bg-[#111A2D] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] ${theme.accentBorder}`
        }`}
      >
        {/* Top subtle highlight bar */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
            isCompleted
              ? 'from-emerald-400 via-amber-400 to-emerald-500'
              : theme.barGradient
          }`}
        />

        <div>
          {/* Top Row: Quest Icon + Rarity & Status + XP Badge */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-md ${
                  isCompleted
                    ? 'from-emerald-500 to-amber-500 text-white shadow-emerald-500/30'
                    : theme.iconBg
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <IconComponent className="h-5 w-5" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${getRarityBadgeStyle(
                    rarity,
                  )}`}
                >
                  {t(`consistency.missions.rarity.${rarity}`)}
                </span>

                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${statusBadgeClass}`}
                >
                  {isCompleted && <CheckCircle2 className="h-3 w-3" />}
                  {isInProgress && <Clock className="h-3 w-3" />}
                  {t(`consistency.missions.status.${mission.status}`)}
                </span>
              </div>
            </div>

            {/* Authoritative XP Reward Pill */}
            <div
              data-testid={`mission-xp-${mission.id}`}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-black tracking-wide ${
                isCompleted
                  ? 'border-amber-400/80 bg-gradient-to-r from-amber-400/20 to-emerald-400/20 text-amber-800 shadow-sm dark:border-amber-400/60 dark:text-amber-300'
                  : 'border-violet-400/50 bg-violet-500/10 text-violet-700 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200'
              }`}
            >
              {isCompleted
                ? t('consistency.missions.xpAwarded', { xp: xpReward })
                : t('consistency.missions.xpReward', { xp: xpReward })}
            </div>
          </div>

          {/* Quest Title & Short Instruction */}
          <h3 className="mt-3.5 text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t(mission.titleKey, mission.params)}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {t(mission.descriptionKey, mission.params)}
          </p>
        </div>

        {/* Progress Bar & Formatted Progress Value */}
        <div className="mt-4 pt-2">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span
              data-testid={`mission-progress-text-${mission.id}`}
              className="font-bold text-slate-800 dark:text-slate-100"
            >
              {formattedProgress.displayString}
            </span>

            <span
              className="hidden items-center gap-1 text-[11px] text-slate-400 group-hover:inline-flex dark:text-slate-500"
              title={t('consistency.missions.autoTrackedHint')}
            >
              <HelpCircle className="h-3 w-3" />
            </span>
          </div>

          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/90 p-0.5 dark:bg-slate-800/90"
            role="progressbar"
            aria-valuenow={formattedProgress.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { width: 0 }}
              animate={{ width: `${formattedProgress.percentage}%` }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className={`h-full rounded-full bg-gradient-to-r ${
                isCompleted
                  ? 'from-emerald-400 via-amber-400 to-emerald-500'
                  : theme.barGradient
              }`}
            />
          </div>

          {/* Action Footer */}
          {!isCompleted && !isExpired ? (
            <div className="mt-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(mission.actionRoute);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:from-sky-500 hover:to-violet-500"
              >
                {t(mission.actionLabelKey)}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              {mission.secondaryRoute && mission.secondaryLabelKey ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(mission.secondaryRoute!);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t(mission.secondaryLabelKey)}
                </button>
              ) : null}
            </div>
          ) : isCompleted ? (
            <div className="mt-3 flex items-center justify-between text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                {t('consistency.missions.status.completed')}
              </span>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-300">
                {t('consistency.missions.xpAwarded', { xp: xpReward })}
              </span>
            </div>
          ) : null}
        </div>
      </motion.article>
    );
  };

  const isLoading =
    (status === 'idle' || status === 'loading') &&
    dailyMissions.length === 0 &&
    weeklyMissions.length === 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* 1. COMPACT FANTASY QUEST BOARD HERO & LEVEL STATUS */}
      <header
        data-tour-target="missions.hero"
        className="relative overflow-hidden rounded-3xl border-2 border-slate-200/90 bg-gradient-to-br from-sky-50 via-white to-violet-50 p-5 shadow-[0_12px_32px_rgba(15,23,42,0.06)] sm:p-6 dark:border-slate-800/90 dark:from-[#111A2D] dark:via-[#0F172A] dark:to-[#151F36] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
      >
        {/* Decorative background grid glow */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl dark:bg-sky-500/15"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl dark:bg-violet-500/20"
          aria-hidden="true"
        />

        <div className="relative flex flex-col items-center justify-between gap-5 md:flex-row">
          {/* Left: Title, Subtitle & Compact Level/XP Progression Bar */}
          <div className="flex-1 text-center md:text-left">
            <div className="inline-flex items-center gap-2 rounded-lg border border-sky-400/40 bg-sky-500/10 px-2.5 py-1 text-xs font-extrabold tracking-wide text-sky-700 uppercase dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300">
              <Compass className="h-3.5 w-3.5" />
              {t('nav.missions')}
            </div>

            <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {t('consistency.missions.questBoard.title')}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
              {t('consistency.missions.questBoard.subtitle')}
            </p>

            {/* Compact Authoritative Level & XP Bar */}
            <div
              data-testid="quest-board-level-bar"
              className="mt-4 inline-flex w-full max-w-md flex-col rounded-2xl border border-slate-200/90 bg-white/90 p-3.5 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-[#151F36]/90"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[11px] font-black text-white shadow-xs">
                    {t('consistency.missions.questBoard.levelBadge', {
                      level: levelSnapshot.currentLevel,
                    })}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {t('consistency.missions.questBoard.totalXpLabel', {
                      xp: levelSnapshot.totalXp,
                    })}
                  </span>
                </div>

                <span className="font-bold text-slate-600 dark:text-slate-300">
                  {t('consistency.missions.questBoard.xpProgress', {
                    current: levelSnapshot.xpIntoCurrentLevel,
                    required: Math.max(
                      1,
                      levelSnapshot.xpIntoCurrentLevel +
                        levelSnapshot.xpNeededForNextLevel,
                    ),
                    nextLevel: levelSnapshot.currentLevel + 1,
                  })}
                </span>
              </div>

              <div
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/90 p-0.5 dark:bg-slate-800"
                role="progressbar"
                aria-label={t('consistency.missions.questBoard.levelBadge', {
                  level: levelSnapshot.currentLevel,
                })}
                aria-valuenow={levelSnapshot.progressPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <motion.div
                  initial={prefersReducedMotion ? false : { width: 0 }}
                  animate={{
                    width: `${
                      gamificationStatus === 'idle'
                        ? 0
                        : levelSnapshot.progressPercentage
                    }%`,
                  }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-amber-400"
                />
              </div>
            </div>
          </div>

          {/* Right: 3D-Inspired Floating Quest Compass & Portal Visual */}
          <QuestBoardHeroVisual
            completedCount={
              activeTab === 'daily' ? dailyCompletedCount : weeklyCompletedCount
            }
            totalCount={
              activeTab === 'daily'
                ? dailyMissions.length || 4
                : weeklyMissions.length || 4
            }
            currentLevel={levelSnapshot.currentLevel}
          />
        </div>
      </header>

      {/* 2. COMPACT RPG SELECTOR TAB BAR (DAILY QUESTS vs WEEKLY CHALLENGES) */}
      <div
        role="tablist"
        data-tour-target="missions.tabs"
        aria-label={t('consistency.missions.questBoard.title')}
        className="grid grid-cols-2 gap-2.5 rounded-2xl border-2 border-slate-200/90 bg-slate-100/90 p-1.5 dark:border-slate-800 dark:bg-[#111A2D]"
      >
        <button
          type="button"
          role="tab"
          id="tab-daily-quests"
          aria-selected={activeTab === 'daily'}
          aria-controls="panel-daily-quests"
          data-testid="missions-tab-daily"
          onClick={() => setActiveTab('daily')}
          className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-extrabold transition-all ${
            activeTab === 'daily'
              ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow-[0_6px_16px_rgba(2,132,199,0.28)]'
              : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
          }`}
        >
          <Target className="h-4 w-4 shrink-0" />
          <span>{t('consistency.missions.tabs.daily')}</span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-black ${
              activeTab === 'daily'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {dailyCompletedCount}/{dailyMissions.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-weekly-challenges"
          aria-selected={activeTab === 'weekly'}
          aria-controls="panel-weekly-challenges"
          data-testid="missions-tab-weekly"
          onClick={() => setActiveTab('weekly')}
          className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-extrabold transition-all ${
            activeTab === 'weekly'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-[0_6px_16px_rgba(124,58,237,0.3)]'
              : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
          }`}
        >
          <Trophy className="h-4 w-4 shrink-0" />
          <span>{t('consistency.missions.tabs.weekly')}</span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-black ${
              activeTab === 'weekly'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {weeklyCompletedCount}/{weeklyMissions.length}
          </span>
        </button>
      </div>

      {/* 3. LOADING STATE */}
      {isLoading ? (
        <div
          data-testid="missions-loading-state"
          className="flex flex-col items-center justify-center rounded-3xl border-2 border-slate-200/80 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111A2D]"
        >
          <Compass className="h-8 w-8 animate-spin text-sky-500" />
          <p className="mt-3 text-sm font-bold text-slate-600 dark:text-slate-300">
            {t('consistency.missions.loadingQuests')}
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {activeTab === 'daily' ? (
            <motion.section
              key="daily-tab-panel"
              id="panel-daily-quests"
              role="tabpanel"
              data-tour-target="missions.list"
              aria-labelledby="tab-daily-quests"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Today's Adventure Completion Bar */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111A2D]">
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {t('consistency.missions.dailyHeader.title')}
                  </h2>
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {t('consistency.missions.summary.completedCount', {
                      completed: dailyCompletedCount,
                      total: dailyMissions.length,
                    })}
                  </p>
                </div>

                {/* Segmented Crystal Progress Gems */}
                <div
                  className="flex items-center gap-2"
                  aria-label={t('consistency.missions.summary.completedCount', {
                    completed: dailyCompletedCount,
                    total: dailyMissions.length,
                  })}
                >
                  {dailyMissions.map((m) => {
                    const done = m.status === 'completed';
                    return (
                      <div
                        key={m.id}
                        className={`h-3 w-10 rounded-full border transition-all ${
                          done
                            ? 'border-emerald-400 bg-gradient-to-r from-emerald-400 to-amber-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                            : m.status === 'in_progress'
                              ? 'border-sky-400/60 bg-sky-500/40'
                              : 'border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* All Daily Quests Completed Celebration Banner */}
              {allDailyCompleted ? (
                <motion.div
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  data-testid="daily-all-completed-banner"
                  className="flex items-center gap-3.5 rounded-2xl border-2 border-emerald-400/80 bg-gradient-to-r from-emerald-500/15 via-amber-400/15 to-emerald-500/15 p-4 text-emerald-950 dark:border-emerald-500/60 dark:text-emerald-100"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-amber-500 text-white shadow-md">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {t('consistency.missions.dailyHeader.allCompletedTitle')}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200/90">
                      {t(
                        'consistency.missions.dailyHeader.allCompletedSubtitle',
                      )}
                    </p>
                  </div>
                </motion.div>
              ) : null}

              {/* 4 Daily Quest Cards */}
              <div
                data-testid="daily-missions-grid"
                className="grid grid-cols-1 gap-4 md:grid-cols-2"
              >
                {dailyMissions.map((mission, idx) =>
                  renderQuestCard(mission, idx),
                )}
              </div>
            </motion.section>
          ) : (
            <motion.section
              key="weekly-tab-panel"
              id="panel-weekly-challenges"
              role="tabpanel"
              aria-labelledby="tab-weekly-challenges"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Weekly Adventure Header Bar */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111A2D]">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                      {t('consistency.missions.weeklyHeader.title')}
                    </h2>
                    <span
                      data-testid="weekly-remaining-days-badge"
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-400/40 bg-violet-500/10 px-2.5 py-0.5 text-xs font-extrabold text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/20 dark:text-violet-200"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {weeklyRemainingLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                    {t('consistency.missions.summary.completedCount', {
                      completed: weeklyCompletedCount,
                      total: weeklyMissions.length,
                    })}
                  </p>
                </div>

                {/* Segmented Weekly Crystal Progress Gems */}
                <div
                  className="flex items-center gap-2"
                  aria-label={t('consistency.missions.summary.completedCount', {
                    completed: weeklyCompletedCount,
                    total: weeklyMissions.length,
                  })}
                >
                  {weeklyMissions.map((m) => {
                    const done = m.status === 'completed';
                    return (
                      <div
                        key={m.id}
                        className={`h-3 w-10 rounded-full border transition-all ${
                          done
                            ? 'border-amber-400 bg-gradient-to-r from-violet-500 via-emerald-400 to-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                            : m.status === 'in_progress'
                              ? 'border-violet-400/60 bg-violet-500/40'
                              : 'border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* All Weekly Challenges Completed Celebration Banner */}
              {allWeeklyCompleted ? (
                <motion.div
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  data-testid="weekly-all-completed-banner"
                  className="flex items-center gap-3.5 rounded-2xl border-2 border-amber-400/80 bg-gradient-to-r from-violet-500/15 via-amber-400/15 to-emerald-500/15 p-4 text-slate-900 dark:border-amber-400/60 dark:text-amber-100"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-violet-600 text-white shadow-md">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {t('consistency.missions.weeklyHeader.allCompletedTitle')}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-amber-200/90">
                      {t(
                        'consistency.missions.weeklyHeader.allCompletedSubtitle',
                      )}
                    </p>
                  </div>
                </motion.div>
              ) : null}

              {/* Weekly Challenge Cards */}
              <div
                data-testid="weekly-missions-grid"
                className="grid grid-cols-1 gap-4 md:grid-cols-2"
              >
                {weeklyMissions.map((mission, idx) =>
                  renderQuestCard(mission, idx),
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
