import React from 'react';
import { DoorOpen, Users, Clock, BookOpen, Sparkles } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import type { CommunityOverviewMetrics } from '../types/community';

interface CommunityHeaderProps {
  metrics: CommunityOverviewMetrics;
}

export const CommunityHeader: React.FC<CommunityHeaderProps> = ({ metrics }) => {
  const { t } = useTranslation();

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/60 p-6 text-slate-900 shadow-[4px_4px_0px_0px_#0284c7] dark:border-sky-400 dark:bg-gradient-to-br dark:from-indigo-950 dark:via-slate-900 dark:to-violet-950 dark:text-white dark:shadow-[4px_4px_0px_0px_#38bdf8]">
      {/* Background glow and gaming lobby accents */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl dark:bg-cyan-500/20" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 h-64 w-64 rounded-full bg-violet-400/15 blur-3xl dark:bg-violet-500/25" />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Title & Tagline */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-300 bg-sky-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('community.badge') || 'Study Community'}</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl text-slate-900 dark:text-white">
            {t('community.title') || 'Find your study squad.'}
          </h1>
          <p className="max-w-xl text-xs sm:text-sm text-slate-600 font-medium dark:text-slate-300">
            {t('community.subtitle') || 'Join multiplayer Pomodoro Study Rooms, synchronise your focus cycles, track real study minutes, and conquer exams together.'}
          </p>
        </div>

        {/* 4 Real Status Overview Metrics */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-3">
          {/* 1. My Rooms */}
          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs backdrop-blur-sm transition-transform hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <DoorOpen className="h-3.5 w-3.5" />
              <span>{t('community.metrics.myRooms') || 'My Rooms'}</span>
            </div>
            <div className="mt-1 text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
              {metrics.createdRoomsCount}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {t('community.metrics.myRoomsSub') || 'Hosted by you'}
            </span>
          </div>

          {/* 2. Joined Rooms */}
          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs backdrop-blur-sm transition-transform hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              <Users className="h-3.5 w-3.5" />
              <span>{t('community.metrics.joined') || 'Joined'}</span>
            </div>
            <div className="mt-1 text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
              {metrics.joinedRoomsCount}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {t('community.metrics.joinedSub') || 'Active squads'}
            </span>
          </div>

          {/* 3. Study Time */}
          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs backdrop-blur-sm transition-transform hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Clock className="h-3.5 w-3.5" />
              <span>{t('community.metrics.studyTime') || 'Study Time'}</span>
            </div>
            <div className="mt-1 text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
              {metrics.totalRoomStudyMinutes}
              <span className="ml-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">m</span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {t('community.metrics.studyTimeSub') || 'In Study Rooms'}
            </span>
          </div>

          {/* 4. Subjects Studied */}
          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs backdrop-blur-sm transition-transform hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t('community.metrics.subjects') || 'Subjects'}</span>
            </div>
            <div className="mt-1 text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
              {metrics.distinctRoomSubjectsCount}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {t('community.metrics.subjectsSub') || 'Distinct enrolled'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
