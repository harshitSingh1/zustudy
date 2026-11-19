import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { notify } from '@/components/ui/notify';
import { ProgressActivityCalendar } from '@/features/progress/components/ProgressActivityCalendar';
import { AdvancedProgressAnalyticsSection } from '@/features/timetable/components/AdvancedProgressAnalyticsSection';
import { DailyCalendarView } from '@/features/timetable/components/DailyCalendarView';
import { MonthlyCalendarView } from '@/features/timetable/components/MonthlyCalendarView';
import { RecurringScopeDialog } from '@/features/timetable/components/RecurringScopeDialog';
import { TimetableHeaderControls } from '@/features/timetable/components/TimetableHeaderControls';
import { TimetableSessionDetailDialog } from '@/features/timetable/components/TimetableSessionDetailDialog';
import { TimetableSessionDialog } from '@/features/timetable/components/TimetableSessionDialog';
import {
  resolveActiveTimetableSubjects,
  resolveSubjectVisualTheme,
  TimetableSubjectGrid,
} from '@/features/timetable/components/TimetableSubjectGrid';
import { TimetableSummaryBar } from '@/features/timetable/components/TimetableSummaryBar';
import { WeeklyCalendarView } from '@/features/timetable/components/WeeklyCalendarView';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  addMinutesToTimeString,
  calculateDurationMinutes,
} from '@/services/timetable/conflictDetector';
import {
  expandBlocksForDateRange,
  getMonthGridRange,
  getWeekDaysMondayFirst,
} from '@/services/timetable/recurrenceEngine';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type { SubjectColorKey } from '@/types/onboarding';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  TimetableSessionBlock,
  TimetableSessionUpsertInput,
  TimetableViewMode,
} from '@/types/timetable';

function resolveViewModeFromPath(pathname: string): TimetableViewMode | null {
  if (pathname.endsWith('/day')) return 'day';
  if (pathname.endsWith('/week')) return 'week';
  if (pathname.endsWith('/month')) return 'month';
  return null;
}

export function TimetablePage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const profile = useOnboardingStore((s) => s.profile);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const saveSubject = useSubjectStore((s) => s.saveSubject);
  const deleteSubject = useSubjectStore((s) => s.deleteSubject);
  const getSubjectDeletionImpact = useSubjectStore(
    (s) => s.getSubjectDeletionImpact,
  );
  const migrateLegacySubjects = useSubjectStore((s) => s.migrateLegacySubjects);

  const twelveMonthSummary = useProgressStore((s) => s.twelveMonthSummary);
  const loadProgressAnalytics = useProgressStore(
    (s) => s.loadProgressAnalytics,
  );

  const masterBlocks = useTimetableStore((s) => s.masterBlocks);
  const viewMode = useTimetableStore((s) => s.viewMode);
  const selectedDate = useTimetableStore((s) => s.selectedDate);
  const subjectFilter = useTimetableStore((s) => s.subjectFilter);
  const showFullDayHours = useTimetableStore((s) => s.showFullDayHours);
  const loadTimetable = useTimetableStore((s) => s.loadTimetable);
  const setViewMode = useTimetableStore((s) => s.setViewMode);
  const setSelectedDate = useTimetableStore((s) => s.setSelectedDate);
  const setSubjectFilter = useTimetableStore((s) => s.setSubjectFilter);
  const navigatePeriod = useTimetableStore((s) => s.navigatePeriod);
  const createSession = useTimetableStore((s) => s.createSession);
  const updateSessionOccurrence = useTimetableStore(
    (s) => s.updateSessionOccurrence,
  );
  const deleteSessionOccurrence = useTimetableStore(
    (s) => s.deleteSessionOccurrence,
  );
  const duplicateSessionOccurrence = useTimetableStore(
    (s) => s.duplicateSessionOccurrence,
  );
  const updateOccurrenceStatus = useTimetableStore(
    (s) => s.updateOccurrenceStatus,
  );

  // Hydrate timetable, consolidate legacy built-in subjects, and load progress analytics on mount
  useEffect(() => {
    void (async () => {
      await migrateLegacySubjects({ ensureAllCoreSubjects: false });
      await Promise.all([loadTimetable(), loadProgressAnalytics()]);
    })();
  }, [loadTimetable, migrateLegacySubjects, loadProgressAnalytics]);

  // Active, deduplicated student subjects with 7 core built-in fallback
  const subjects = useMemo(
    () => resolveActiveTimetableSubjects(subjectsWithMetrics, profile),
    [subjectsWithMetrics, profile],
  );

  // Reset subjectFilter if the filtered subject is no longer in active subjects
  useEffect(() => {
    if (
      subjectFilter !== 'all' &&
      subjects.length > 0 &&
      !subjects.some((s) => s.id === subjectFilter)
    ) {
      setSubjectFilter('all');
    }
  }, [subjectFilter, subjects, setSubjectFilter]);

  // Sync URL sub-route with viewMode
  useEffect(() => {
    const routeMode = resolveViewModeFromPath(location.pathname);
    if (routeMode && routeMode !== viewMode) {
      setViewMode(routeMode);
    }
  }, [location.pathname, viewMode, setViewMode]);

  // Handle query parameters (?subjectId=..., ?date=..., ?action=create)
  useEffect(() => {
    const querySubjectId = searchParams.get('subjectId');
    const queryDate = searchParams.get('date');
    const queryAction = searchParams.get('action');

    if (querySubjectId) {
      setSubjectFilter(querySubjectId);
    }
    if (queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate)) {
      setSelectedDate(queryDate);
    }
    if (queryAction === 'create') {
      setSessionDialogState({
        open: true,
        mode: 'create',
        initialDate: queryDate ?? selectedDate,
        initialSubjectId: querySubjectId ?? undefined,
        editingBlock: null,
        editingOccurrence: null,
      });

      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('action');
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    searchParams,
    selectedDate,
    setSearchParams,
    setSelectedDate,
    setSubjectFilter,
  ]);

  const scrollToTimelineSection = () => {
    setTimeout(() => {
      const el = document.getElementById('timetable-timeline-section');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleViewModeChange = (mode: TimetableViewMode) => {
    setViewMode(mode);
    const targetRoute =
      mode === 'day'
        ? ROUTES.timetableDay
        : mode === 'week'
          ? ROUTES.timetableWeek
          : ROUTES.timetableMonth;
    if (
      location.pathname !== targetRoute &&
      location.pathname !== ROUTES.timetable
    ) {
      navigate(targetRoute, { replace: true });
    }
    scrollToTimelineSection();
  };

  // Compute visible date range (always covering at least the current week so the 7-day strip has indicators)
  const visibleRange = useMemo(() => {
    const weekDays = getWeekDaysMondayFirst(selectedDate);
    if (viewMode === 'day' || viewMode === 'week') {
      return { start: weekDays[0], end: weekDays[6] };
    }
    return getMonthGridRange(selectedDate);
  }, [viewMode, selectedDate]);

  // Expand all blocks across visible range
  const expandedOccurrences = useMemo(() => {
    const raw = expandBlocksForDateRange(
      masterBlocks,
      visibleRange.start,
      visibleRange.end,
    );
    return subjectFilter === 'all'
      ? raw
      : raw.filter((occ) => occ.subjectId === subjectFilter);
  }, [masterBlocks, visibleRange, subjectFilter]);

  // Planned minutes per subject on the selected day (for subject card badges)
  const plannedMinutesBySubject = useMemo(() => {
    const rawDay = expandBlocksForDateRange(
      masterBlocks,
      selectedDate,
      selectedDate,
    );
    const map: Record<string, number> = {};
    for (const occ of rawDay) {
      if (occ.status === 'skipped') continue;
      map[occ.subjectId] = (map[occ.subjectId] ?? 0) + occ.plannedMinutes;
    }
    return map;
  }, [masterBlocks, selectedDate]);

  // Dialog states
  const [sessionDialogState, setSessionDialogState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    initialDate: string;
    initialStartTime?: string;
    initialEndTime?: string;
    initialSubjectId?: string;
    editingBlock?: TimetableSessionBlock | null;
    editingOccurrence?: ExpandedTimetableOccurrence | null;
  }>({
    open: false,
    mode: 'create',
    initialDate: selectedDate,
  });

  const [selectedOccurrence, setSelectedOccurrence] =
    useState<ExpandedTimetableOccurrence | null>(null);

  const [scopePrompt, setScopePrompt] = useState<{
    open: boolean;
    occurrence: ExpandedTimetableOccurrence;
    onConfirmScope: (scope: RecurrenceModificationScope) => Promise<void>;
  } | null>(null);

  const handleOpenCreateAtSlot = (
    dateKey: string,
    startTime?: string,
    preselectedSubjectId?: string,
  ) => {
    const endTime = startTime
      ? addMinutesToTimeString(startTime, 60)
      : undefined;
    setSessionDialogState({
      open: true,
      mode: 'create',
      initialDate: dateKey,
      initialStartTime: startTime,
      initialEndTime: endTime,
      initialSubjectId:
        preselectedSubjectId ??
        (subjectFilter !== 'all' ? subjectFilter : undefined),
      editingBlock: null,
      editingOccurrence: null,
    });
  };

  const handleOpenEditOccurrence = (occurrence: ExpandedTimetableOccurrence) => {
    setSelectedOccurrence(null);
    const master = masterBlocks.find((b) => b.id === occurrence.masterBlockId);
    const virtualBlock: TimetableSessionBlock = {
      ...(master ?? occurrence),
      id: occurrence.masterBlockId,
      title: occurrence.title,
      subjectId: occurrence.subjectId,
      subjectName: occurrence.subjectName,
      iconKey: occurrence.iconKey,
      topicId: occurrence.topicId,
      topicTitle: occurrence.topicTitle,
      sessionType: occurrence.sessionType,
      priority: occurrence.priority,
      date: occurrence.date,
      startTime: occurrence.startTime,
      endTime: occurrence.endTime,
      breakMinutes: occurrence.breakMinutes,
      colorKey: occurrence.colorKey,
      notes: occurrence.notes,
    };

    setSessionDialogState({
      open: true,
      mode: 'edit',
      initialDate: occurrence.date,
      initialStartTime: occurrence.startTime,
      initialEndTime: occurrence.endTime,
      editingBlock: virtualBlock,
      editingOccurrence: occurrence,
    });
  };

  const handleSessionFormSubmit = async (input: TimetableSessionUpsertInput) => {
    if (sessionDialogState.mode === 'create') {
      await createSession(input);
      notify.success(t('timetable.toast.created'));
      return;
    }

    const editingOcc = sessionDialogState.editingOccurrence;
    if (!editingOcc) return;

    const plannedMinutes = Math.max(
      15,
      calculateDurationMinutes(input.startTime, input.endTime),
    );
    const changes: Partial<TimetableSessionBlock> = {
      title: input.title,
      subjectId: input.subjectId,
      subjectName: input.subjectName,
      iconKey: input.iconKey,
      colorKey: input.colorKey,
      topicId: input.topicId,
      topicTitle: input.topicTitle,
      sessionType: input.sessionType,
      priority: input.priority,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      plannedMinutes,
      breakMinutes: input.breakMinutes,
      recurrence: input.recurrence,
      notes: input.notes,
      tags: input.tags,
    };

    if (editingOcc.isRecurring) {
      setScopePrompt({
        open: true,
        occurrence: editingOcc,
        onConfirmScope: async (scope) => {
          await updateSessionOccurrence(editingOcc, changes, scope);
          notify.success(t('timetable.toast.updated'));
          setScopePrompt(null);
        },
      });
    } else {
      await updateSessionOccurrence(editingOcc, changes, 'all');
      notify.success(t('timetable.toast.updated'));
    }
  };

  const handleMoveOccurrence = (
    occurrence: ExpandedTimetableOccurrence,
    newDate: string,
    newStartTime: string,
    newEndTime: string,
  ) => {
    const plannedMinutes = Math.max(
      15,
      calculateDurationMinutes(newStartTime, newEndTime),
    );
    const changes: Partial<TimetableSessionBlock> = {
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      plannedMinutes,
    };

    if (occurrence.isRecurring) {
      setScopePrompt({
        open: true,
        occurrence,
        onConfirmScope: async (scope) => {
          await updateSessionOccurrence(occurrence, changes, scope);
          notify.success(t('timetable.toast.updated'));
          setScopePrompt(null);
        },
      });
    } else {
      void updateSessionOccurrence(occurrence, changes, 'all').then(() => {
        notify.success(t('timetable.toast.updated'));
      });
    }
  };

  const handleCreateCustomSubject = async (input: {
    name: string;
    colorKey?: SubjectColorKey;
  }) => {
    const visual = resolveSubjectVisualTheme({
      name: input.name,
      colorKey: input.colorKey,
    });
    await saveSubject({
      name: input.name,
      category: 'competitive',
      colorKey: visual.colorKey,
      iconKey: visual.iconKey,
      priority: 'medium',
      difficulty: 'medium',
      dailyTargetMinutes: 45,
      isCustom: true,
    });
    await loadTimetable();
    notify.success(t('timetable.subject.toastCreated'));
  };

  const handleUpdateCustomSubject = async (input: {
    id: string;
    name: string;
    colorKey?: SubjectColorKey;
  }) => {
    const existing = subjects.find((s) => s.id === input.id);
    const visual = resolveSubjectVisualTheme({
      name: input.name,
      colorKey: input.colorKey ?? existing?.colorKey,
      iconKey: existing?.iconKey,
    });
    await saveSubject({
      id: input.id,
      name: input.name,
      category: existing?.category ?? 'competitive',
      colorKey: visual.colorKey,
      iconKey: visual.iconKey,
      priority: existing?.priority ?? 'medium',
      difficulty: existing?.difficulty ?? 'medium',
      isCustom: true,
    });
    await loadTimetable();
    notify.success(t('timetable.subject.toastUpdated'));
  };

  const handleDeleteCustomSubject = async (subjectId: string) => {
    await deleteSubject(subjectId);
    if (subjectFilter === subjectId) {
      setSubjectFilter('all');
    }
    await loadTimetable();
    notify.success(t('timetable.subject.toastDeleted'));
  };

  return (
    <PageContainer
      className="flex flex-col gap-6 pb-12"
      data-testid="timetable-page"
    >
      {/* Accessible route-level heading for screen readers & route tests */}
      <h1 className="sr-only" data-testid="timetable-heading-badge">
        {t('timetable.page.heading')}
      </h1>

      {/* 2. Compact Weekly Calendar & Navigation */}
      <div data-tour-target="timetable.header-controls">
        <TimetableHeaderControls
          viewMode={viewMode}
          selectedDate={selectedDate}
          occurrences={expandedOccurrences}
          subjects={subjects}
          onViewModeChange={handleViewModeChange}
          onSelectDate={(dateKey) => {
            setSelectedDate(dateKey);
            scrollToTimelineSection();
          }}
          onPrev={() => {
            navigatePeriod('prev');
            scrollToTimelineSection();
          }}
          onNext={() => {
            navigatePeriod('next');
            scrollToTimelineSection();
          }}
          onToday={() => {
            navigatePeriod('today');
            scrollToTimelineSection();
          }}
        />
      </div>

      {/* 3. Study Summary (Study Time, Study Days vs Streak, Planned vs Daily Goal, Completed vs Subjects) */}
      <div data-tour-target="timetable.summary-bar">
        <TimetableSummaryBar
          occurrences={expandedOccurrences}
          subjects={subjects}
          profile={profile}
          selectedDate={selectedDate}
          twelveMonthSummary={twelveMonthSummary}
          onAddSession={() => handleOpenCreateAtSlot(selectedDate)}
        />
      </div>

      {/* 4. Colourful Subject Selector Grid with "+ Add Subject" */}
      <div data-tour-target="timetable.subject-grid">
        <TimetableSubjectGrid
          subjects={subjects}
          subjectFilter={subjectFilter}
          onSelectSubjectFilter={(nextFilter) => {
            setSubjectFilter(nextFilter);
            scrollToTimelineSection();
          }}
          onQuickScheduleSubject={(subjId) =>
            handleOpenCreateAtSlot(selectedDate, undefined, subjId)
          }
          plannedMinutesBySubject={plannedMinutesBySubject}
          onCreateSubject={handleCreateCustomSubject}
          onUpdateSubject={handleUpdateCustomSubject}
          onDeleteSubject={handleDeleteCustomSubject}
          onGetDeleteImpact={getSubjectDeletionImpact}
        />
      </div>

      {/* 5. Daily Study Activity Calendar (merged from Progress page) */}
      {twelveMonthSummary && (
        <ProgressActivityCalendar summary={twelveMonthSummary} />
      )}

      {/* 5.B Pro-Only Advanced Performance Analytics (Basic metrics & calendar above remain 100% free) */}
      <AdvancedProgressAnalyticsSection
        occurrences={expandedOccurrences}
        subjects={subjects}
        twelveMonthSummary={twelveMonthSummary}
      />

      {/* 6. Today's / Selected View's Study Timeline */}
      <div
        id="timetable-timeline-section"
        data-tour-target="timetable.calendar-grid"
        className="scroll-mt-20"
      >
        {viewMode === 'day' && (
          <DailyCalendarView
            dateKey={selectedDate}
            occurrences={expandedOccurrences}
            subjects={subjects}
            profile={profile}
            showFullDayHours={showFullDayHours}
            onCreateAtSlot={(dateKey, startTime) =>
              handleOpenCreateAtSlot(dateKey, startTime)
            }
            onSelectOccurrence={setSelectedOccurrence}
            onMoveOccurrence={handleMoveOccurrence}
          />
        )}

        {viewMode === 'week' && (
          <WeeklyCalendarView
            selectedDate={selectedDate}
            occurrences={expandedOccurrences}
            subjects={subjects}
            profile={profile}
            showFullDayHours={showFullDayHours}
            onSelectDate={(dateKey) => setSelectedDate(dateKey)}
            onCreateAtSlot={(dateKey, startTime) =>
              handleOpenCreateAtSlot(dateKey, startTime)
            }
            onSelectOccurrence={setSelectedOccurrence}
            onMoveOccurrence={handleMoveOccurrence}
          />
        )}

        {viewMode === 'month' && (
          <MonthlyCalendarView
            selectedDate={selectedDate}
            occurrences={expandedOccurrences}
            subjects={subjects}
            onSelectDay={(dateKey, openDayView) => {
              setSelectedDate(dateKey);
              if (openDayView) {
                handleViewModeChange('day');
              }
            }}
            onSelectOccurrence={setSelectedOccurrence}
          />
        )}
      </div>

      {/* Create / Edit Study Session Modal */}
      <TimetableSessionDialog
        open={sessionDialogState.open}
        mode={sessionDialogState.mode}
        initialDate={sessionDialogState.initialDate}
        initialStartTime={sessionDialogState.initialStartTime}
        initialEndTime={sessionDialogState.initialEndTime}
        initialSubjectId={sessionDialogState.initialSubjectId}
        editingBlock={sessionDialogState.editingBlock}
        subjects={subjects}
        existingOccurrences={expandedOccurrences}
        profile={profile}
        onClose={() =>
          setSessionDialogState((prev) => ({ ...prev, open: false }))
        }
        onSubmit={handleSessionFormSubmit}
      />

      {/* Session Detail & Quick Actions Modal */}
      <TimetableSessionDetailDialog
        open={Boolean(selectedOccurrence)}
        onOpenChange={(open) => {
          if (!open) setSelectedOccurrence(null);
        }}
        occurrence={selectedOccurrence}
        masterBlocks={masterBlocks}
        profile={profile}
        onEdit={handleOpenEditOccurrence}
        onUpdateStatus={updateOccurrenceStatus}
        onUpdateOccurrence={updateSessionOccurrence}
        onDuplicate={(occ) => duplicateSessionOccurrence(occ)}
        onDelete={deleteSessionOccurrence}
      />

      {/* Recurring Scope Prompt Modal */}
      <RecurringScopeDialog
        open={Boolean(scopePrompt?.open)}
        onOpenChange={(open) => {
          if (!open) setScopePrompt(null);
        }}
        occurrence={scopePrompt?.occurrence ?? null}
        onConfirmScope={async (scope) => {
          if (scopePrompt) {
            await scopePrompt.onConfirmScope(scope);
          }
        }}
      />
    </PageContainer>
  );
}
