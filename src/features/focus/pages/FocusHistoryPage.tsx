import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Flame, Plus } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, buttonVariants } from '@/components/ui/button';
import { FocusSessionHistorySection } from '@/features/focus/components/FocusSessionHistorySection';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useFocusStore } from '@/store/useFocusStore';
import { useSubjectStore } from '@/store/useSubjectStore';

export function FocusHistoryPage() {
  const { t } = useTranslation();

  const filteredSessions = useFocusStore((s) => s.filteredSessions);
  const historyFilter = useFocusStore((s) => s.historyFilter);
  const historySummary = useFocusStore((s) => s.historySummary);
  const loadFocusModule = useFocusStore((s) => s.loadFocusModule);
  const setHistoryFilter = useFocusStore((s) => s.setHistoryFilter);
  const resetHistoryFilter = useFocusStore((s) => s.resetHistoryFilter);
  const updateRecordedSession = useFocusStore((s) => s.updateRecordedSession);
  const deleteRecordedSession = useFocusStore((s) => s.deleteRecordedSession);
  const logManualStudySession = useFocusStore((s) => s.logManualStudySession);

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const [manualLogOpen, setManualLogOpen] = useState(false);

  useEffect(() => {
    void loadSubjects();
    void loadFocusModule();
  }, [loadSubjects, loadFocusModule]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={ROUTES.focus}
            data-testid="history-page-back-to-timer"
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft className="size-4" />
            {t('focus.history.backToTimer')}
          </Link>
          <div>
            <h1 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              {t('focus.history.pageTitle')}
            </h1>
            <p className="text-xs text-foreground-soft">
              {t('focus.history.pageSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leadingIcon={<Plus className="size-4" />}
            onClick={() => setManualLogOpen(true)}
          >
            {t('focus.action.logManual')}
          </Button>
          <Link
            to={ROUTES.focus}
            className={buttonVariants({ variant: 'primary', size: 'sm' })}
          >
            <Flame className="size-4" />
            {t('focus.nav.timer')}
          </Link>
        </div>
      </div>

      <FocusSessionHistorySection
        sessions={filteredSessions}
        summary={historySummary}
        filter={historyFilter}
        subjectsWithMetrics={subjectsWithMetrics}
        onFilterChange={setHistoryFilter}
        onResetFilter={resetHistoryFilter}
        onUpdateSession={updateRecordedSession}
        onDeleteSession={deleteRecordedSession}
        onLogManualSession={logManualStudySession}
        manualDialogOpen={manualLogOpen}
        onManualDialogOpenChange={setManualLogOpen}
      />
    </PageContainer>
  );
}
