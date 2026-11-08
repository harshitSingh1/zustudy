import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, Calendar, Plus, Sparkles } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { Skeleton } from '@/components/ui/skeleton';
import { DailyCalendarView } from '@/features/timetable/components/DailyCalendarView';
import { MonthlyCalendarView } from '@/features/timetable/components/MonthlyCalendarView';
import { RecurringScopeDialog } from '@/features/timetable/components/RecurringScopeDialog';
import { TimetableHeaderControls } from '@/features/timetable/components/TimetableHeaderControls';
import { TimetableSessionDetailDialog } from '@/features/timetable/components/TimetableSessionDetailDialog';
import { TimetableSessionDialog } from '@/features/timetable/components/TimetableSessionDialog';
import { TimetableSummaryBar } from '@/features/timetable/components/TimetableSummaryBar';
import { WeeklyCalendarView } from '@/features/timetable/components/WeeklyCalendarView';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { computeTimetablePeriodSummary } from '@/services/repositories/local/localTimetableRepository';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import {
  getVisibleDateRange,
  useTimetableStore,
} from '@/store/useTimetableStore';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  TimetableViewMode,
} from '@/types/domain';

function resolveViewModeFromPath(pathname: string): TimetableViewMode | null {
  if (pathname.endsWith('/week')) return 'week';
  if (pathname.endsWith('/month')) return 'month';
  if (pathname.endsWith('/day')) return 'day';
  return null;
}

export function TimetablePage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const status = useTimetableStore((s) => s.status);
  const selectedDate = useTimetableStore((s) => s.selectedDate);
  const viewMode = useTimetableStore((s) => s.viewMode);
  const subjectFilter = useTimetableStore((s) => s.subjectFilter);
  const showFullDayHours = useTimetableStore((s) => s.showFullDayHours);
  const masterBlocks = useTimetableStore((s) => s.masterBlocks);

  const loadTimetable = useTimetableStore((s) => s.loadTimetable);
  const setSelectedDate = useTimetableStore((s) => s.setSelectedDate);
  const setViewMode = useTimetableStore((s) => s.setViewMode);
  const setSubjectFilter = useTimetableStore((s) => s.setSubjectFilter);
  const setShowFullDayHours = useTimetableStore((s) => s.setShowFullDayHours);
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

  const profile = useOnboardingStore((s) => s.profile);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);

  // Dialog states
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [dialogSlotDate, setDialogSlotDate] = useState(selectedDate);
  const [dialogSlotStartTime, setDialogSlotStartTime] = useState('09:00');
  const [editingOccurrence, setEditingOccurrence] =
    useState<ExpandedTimetableOccurrence | null>(null);

  const [detailOccurrence, setDetailOccurrence] =
    useState<ExpandedTimetableOccurrence | null>(null);

  const [pendingDragChange, setPendingDragChange] = useState<{
    occurrence: ExpandedTimetableOccurrence;
    changes: {
      date: string;
      startTime: string;
      endTime: string;
      plannedMinutes: number;
    };
  } | null>(null);

  useEffect(() => {
    void loadTimetable();
  }, [loadTimetable]);

  // Synchronize route path (/day, /week, /month) with store viewMode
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
      setEditingOccurrence(null);
      setDialogSlotDate(queryDate ?? selectedDate);
      setDialogSlotStartTime('09:00');
      setSessionDialogOpen(true);

      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('action');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, selectedDate, setSearchParams, setSelectedDate, setSubjectFilter]);

  function handleViewModeSwitch(nextMode: TimetableViewMode) {
    setViewMode(nextMode);
    const targetRoute =
      nextMode === 'week'
        ? ROUTES.timetableWeek
        : nextMode === 'month'
          ? ROUTES.timetableMonth
          : ROUTES.timetableDay;
    if (location.pathname !== targetRoute) {
      const search = location.search;
      navigate(`${targetRoute}${search}`, { replace: true });
    }
  }

  const subjects = useMemo(
    () => subjectsWithMetrics.map((item) => item.subject),
    [subjectsWithMetrics],
  );

  const { startDateKey, endDateKey, calendarStartKey, calendarEndKey } = useMemo(
    () => getVisibleDateRange(selectedDate, viewMode),
    [selectedDate, viewMode],
  );

  // Expand occurrences for the visible calendar grid range
  const allRangeOccurrences = useMemo(
    () =>
      expandBlocksForDateRange(
        masterBlocks,
        calendarStartKey,
        calendarEndKey,
      ),
    [masterBlocks, calendarStartKey, calendarEndKey],
  );

  const filteredOccurrences = useMemo(() => {
    if (subjectFilter === 'all') {
      return allRangeOccurrences;
    }
    return allRangeOccurrences.filter((occ) => occ.subjectId === subjectFilter);
  }, [allRangeOccurrences, subjectFilter]);

  // Period summary strictly covers [startDateKey, endDateKey] (e.g. exact day, week, or month)
  const periodSummary = useMemo(() => {
    const inPeriod = filteredOccurrences.filter(
      (occ) => occ.date >= startDateKey && occ.date <= endDateKey,
    );
    return computeTimetablePeriodSummary(inPeriod, startDateKey, endDateKey);
  }, [filteredOccurrences, startDateKey, endDateKey]);

  const dailyTargetMinutes =
    profile.goals?.dailyStudyMinutes > 0
      ? profile.goals.dailyStudyMinutes
      : profile.availability?.dailyAvailableMinutes || 240;

  function handleOpenAddSession(dateKey = selectedDate, startTime = '09:00') {
    setEditingOccurrence(null);
    setDialogSlotDate(dateKey);
    setDialogSlotStartTime(startTime);
    setSessionDialogOpen(true);
  }

  function handleOpenEditSession(occurrence: ExpandedTimetableOccurrence) {
    setEditingOccurrence(occurrence);
    setDialogSlotDate(occurrence.date);
    setDialogSlotStartTime(occurrence.startTime);
    setSessionDialogOpen(true);
  }

  function handleMoveOrResizeOccurrence(
    occurrence: ExpandedTimetableOccurrence,
    changes: {
      date: string;
      startTime: string;
      endTime: string;
      plannedMinutes: number;
    },
  ) {
    if (occurrence.isRecurring) {
      setPendingDragChange({ occurrence, changes });
      return;
    }

    void updateSessionOccurrence(occurrence, changes, 'all').then(() => {
      notify.success(t('timetable.toast.updated'));
    });
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        icon={<Calendar className="size-5" />}
        badge={
          <Badge variant="primary" data-testid="timetable-heading-badge">
            {t('timetable.page.heading')}
          </Badge>
        }
        description={t('timetable.page.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="timetable-open-daily-report-button"
              leadingIcon={<BarChart3 className="size-4" />}
              onClick={() =>
                navigate(
                  `${ROUTES.progressDaily}?date=${encodeURIComponent(
                    selectedDate,
                  )}`,
                )
              }
            >
              {t('progress.tab.daily')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="timetable-open-planner-button"
              leadingIcon={<Sparkles className="size-4 text-primary" />}
              onClick={() => navigate(ROUTES.planner)}
            >
              {t('nav.planner')}
            </Button>
            <Button
              type="button"
              size="sm"
              data-testid="add-study-session-button"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => handleOpenAddSession(selectedDate, '09:00')}
            >
              {t('timetable.page.addSession')}
            </Button>
          </div>
        }
      />

      {/* Top Navigation, View Switcher, Date Jump & Subject Filter */}
      <TimetableHeaderControls
        selectedDate={selectedDate}
        viewMode={viewMode}
        subjectFilter={subjectFilter}
        showFullDayHours={showFullDayHours}
        subjects={subjects}
        onViewModeChange={handleViewModeSwitch}
        onNavigatePeriod={(dir) => navigatePeriod(dir)}
        onSelectDate={(dateKey) => setSelectedDate(dateKey)}
        onSubjectFilterChange={(subId) => setSubjectFilter(subId)}
        onToggleFullDayHours={(full) => setShowFullDayHours(full)}
      />

      {/* Period Summary Bar (Planned Study Time, Session Counts, Subject Breakdown) */}
      <TimetableSummaryBar
        summary={periodSummary}
        viewMode={viewMode}
        dailyTargetMinutes={dailyTargetMinutes}
        onFilterBySubject={(subId) =>
          setSubjectFilter(subjectFilter === subId ? 'all' : subId)
        }
      />

      {/* Main Calendar Area */}
      {status === 'loading' && masterBlocks.length === 0 ? (
        <div className="flex flex-col gap-4" aria-label={t('ui.loading')}>
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      ) : viewMode === 'day' ? (
        <DailyCalendarView
          selectedDate={selectedDate}
          occurrences={filteredOccurrences.filter((o) => o.date === selectedDate)}
          profile={profile}
          showFullDayHours={showFullDayHours}
          hasSubjectFilter={subjectFilter !== 'all'}
          onClearSubjectFilter={() => setSubjectFilter('all')}
          onSlotClick={(dateKey, startTime) =>
            handleOpenAddSession(dateKey, startTime)
          }
          onSelectOccurrence={(occ) => setDetailOccurrence(occ)}
          onMoveOrResizeOccurrence={handleMoveOrResizeOccurrence}
        />
      ) : viewMode === 'week' ? (
        <WeeklyCalendarView
          selectedDate={selectedDate}
          occurrences={filteredOccurrences}
          profile={profile}
          showFullDayHours={showFullDayHours}
          hasSubjectFilter={subjectFilter !== 'all'}
          onClearSubjectFilter={() => setSubjectFilter('all')}
          onSelectDate={(dateKey) => setSelectedDate(dateKey)}
          onSlotClick={(dateKey, startTime) =>
            handleOpenAddSession(dateKey, startTime)
          }
          onSelectOccurrence={(occ) => setDetailOccurrence(occ)}
          onMoveOrResizeOccurrence={handleMoveOrResizeOccurrence}
        />
      ) : (
        <MonthlyCalendarView
          selectedDate={selectedDate}
          occurrences={filteredOccurrences}
          onSelectDate={(dateKey) => setSelectedDate(dateKey)}
          onOpenDayView={(dateKey) => {
            setSelectedDate(dateKey);
            handleViewModeSwitch('day');
          }}
          onScheduleOnDate={(dateKey) => handleOpenAddSession(dateKey, '09:00')}
          onSelectOccurrence={(occ) => setDetailOccurrence(occ)}
        />
      )}

      {/* Add / Edit Study Session Modal */}
      <TimetableSessionDialog
        open={sessionDialogOpen}
        onOpenChange={setSessionDialogOpen}
        defaultDate={dialogSlotDate}
        defaultStartTime={dialogSlotStartTime}
        defaultSubjectId={subjectFilter !== 'all' ? subjectFilter : undefined}
        editingOccurrence={editingOccurrence}
        subjectsWithMetrics={subjectsWithMetrics}
        masterBlocks={masterBlocks}
        profile={profile}
        onCreateSession={createSession}
        onUpdateOccurrence={updateSessionOccurrence}
      />

      {/* Session Details & Quick Actions Modal */}
      <TimetableSessionDetailDialog
        open={Boolean(detailOccurrence)}
        onOpenChange={(open) => {
          if (!open) setDetailOccurrence(null);
        }}
        occurrence={detailOccurrence}
        masterBlocks={masterBlocks}
        profile={profile}
        onEdit={(occ) => handleOpenEditSession(occ)}
        onUpdateStatus={updateOccurrenceStatus}
        onUpdateOccurrence={updateSessionOccurrence}
        onDuplicate={(occ) => duplicateSessionOccurrence(occ)}
        onDelete={deleteSessionOccurrence}
      />

      {/* Recurring Scope Prompt when Dragging / Resizing a Recurring Occurrence */}
      <RecurringScopeDialog
        open={Boolean(pendingDragChange)}
        onOpenChange={(open) => {
          if (!open) setPendingDragChange(null);
        }}
        occurrence={pendingDragChange?.occurrence ?? null}
        onConfirmScope={async (scope: RecurrenceModificationScope) => {
          if (!pendingDragChange) return;
          await updateSessionOccurrence(
            pendingDragChange.occurrence,
            pendingDragChange.changes,
            scope,
          );
          notify.success(t('timetable.toast.updated'));
          setPendingDragChange(null);
        }}
      />
    </PageContainer>
  );
}
