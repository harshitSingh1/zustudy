import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ProgressAchievements } from '@/features/progress/components/ProgressAchievements';
import { ProgressActivityCalendar } from '@/features/progress/components/ProgressActivityCalendar';
import { ProgressEssentialCards } from '@/features/progress/components/ProgressEssentialCards';
import { ProgressNextStep } from '@/features/progress/components/ProgressNextStep';
import { ProgressSubjectDetailDrawer } from '@/features/progress/components/ProgressSubjectDetailDrawer';
import { ProgressSubjectGrid } from '@/features/progress/components/ProgressSubjectGrid';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useProgressStore } from '@/store/useProgressStore';
import type { SubjectAnalyticsItem } from '@/types/domain';

export const ProgressDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const {
    status,
    snapshot,
    twelveMonthSummary,
    thisMonthSubjectAnalytics,
    loadProgressAnalytics,
  } = useProgressStore();

  const [selectedSubjectForDrawer, setSelectedSubjectForDrawer] =
    useState<SubjectAnalyticsItem | null>(null);

  useEffect(() => {
    void loadProgressAnalytics();
  }, [loadProgressAnalytics]);

  const handleOpenSubjectWorkspace = (subjectId: string) => {
    navigate(`${ROUTES.subjects}/${encodeURIComponent(subjectId)}`);
  };

  const handleStudySubject = (subjectId: string) => {
    navigate(`${ROUTES.focus}?subjectId=${encodeURIComponent(subjectId)}`);
  };

  if (
    (status === 'loading' && (!snapshot || !twelveMonthSummary)) ||
    !snapshot ||
    !twelveMonthSummary
  ) {
    return (
      <div
        data-testid="progress-loading-skeleton"
        className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-64 rounded-xl" />
          <Skeleton className="h-5 w-96 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-32 rounded-3xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    );
  }

  return (
    <div
      data-testid="progress-dashboard-page"
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* SECTION 1: PROGRESS HEADER & 3 ESSENTIAL SUMMARY VALUES */}
      <header className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-sky-500/10 via-surface to-violet-500/10 p-5 shadow-card sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1.5">
            <h1
              data-testid="progress-page-title"
              className="font-heading text-2xl font-black tracking-tight text-foreground sm:text-3xl"
            >
              {t('progress.page.title')}
            </h1>
            <p className="text-sm font-medium text-foreground-soft sm:text-base">
              {t('progress.page.friendlySubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Compact Decorative 3D-Inspired Activity Constellation SVG */}
            <svg
              aria-hidden="true"
              viewBox="0 0 120 48"
              className="hidden h-12 w-28 shrink-0 sm:block"
            >
              <defs>
                <linearGradient id="progTileCyan" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
                <linearGradient id="progTileViolet" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#A78BFA" />
                  <stop offset="100%" stopColor="#6366F1" />
                </linearGradient>
                <linearGradient
                  id="progTileEmerald"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>
              <rect
                x="6"
                y="22"
                width="16"
                height="16"
                rx="4"
                fill="url(#progTileCyan)"
                opacity="0.45"
              />
              <rect
                x="28"
                y="16"
                width="16"
                height="16"
                rx="4"
                fill="url(#progTileCyan)"
                opacity="0.75"
              />
              <rect
                x="50"
                y="10"
                width="18"
                height="18"
                rx="5"
                fill="url(#progTileViolet)"
                opacity="0.9"
              />
              <rect
                x="74"
                y="18"
                width="16"
                height="16"
                rx="4"
                fill="url(#progTileCyan)"
                opacity="0.8"
              />
              <rect
                x="96"
                y="6"
                width="18"
                height="18"
                rx="5"
                fill="url(#progTileEmerald)"
              />
              <path
                d="M14 30 L36 24 L59 19 L82 26 L105 15"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.75"
                strokeDasharray="3 3"
                opacity="0.6"
              />
            </svg>

            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(ROUTES.focus)}
              className="gap-1.5 rounded-xl font-bold shadow-xs"
            >
              <Play className="size-3.5 fill-current" />
              {t('progress.action.startFocus')}
            </Button>
          </div>
        </div>
      </header>

      {/* 3 Essential Summary Cards (Study Time, Study Days, Current Streak) */}
      <ProgressEssentialCards summary={twelveMonthSummary} />

      {/* SECTION 2: MAIN FEATURE — DAILY STUDY ACTIVITY CALENDAR */}
      <ProgressActivityCalendar summary={twelveMonthSummary} />

      {/* SECTION 3: YOUR SUBJECTS */}
      <ProgressSubjectGrid
        subjects={thisMonthSubjectAnalytics}
        onSelectSubject={(subj) => setSelectedSubjectForDrawer(subj)}
        onManageSubjects={() => navigate(ROUTES.subjects)}
      />

      {/* SECTION 4: YOUR ACHIEVEMENTS */}
      <ProgressAchievements
        onOpenAchievements={() => navigate(ROUTES.gamificationAchievements)}
      />

      {/* SECTION 5: WHAT TO FOCUS ON NEXT */}
      <ProgressNextStep
        subjects={thisMonthSubjectAnalytics}
        hasAnyHistoricalData={snapshot.hasAnyHistoricalData}
        onStartFocus={() => navigate(ROUTES.focus)}
        onStudySubject={handleStudySubject}
        onNavigate={(route) => navigate(route)}
      />

      {/* Subject Detail Drawer */}
      <ProgressSubjectDetailDrawer
        subject={selectedSubjectForDrawer}
        onClose={() => setSelectedSubjectForDrawer(null)}
        onOpenWorkspace={handleOpenSubjectWorkspace}
        onStudySubject={handleStudySubject}
      />
    </div>
  );
};
