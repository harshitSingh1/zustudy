import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Calendar,
  Clock,
  Flame,
  LayoutGrid,
  Play,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/i18n';
import { useRevisionStore } from '@/store/useRevisionStore';
import { cn } from '@/lib/utils/cn';
import { DEFAULT_REVISION_INTERVAL_DAYS } from '@/types/revision';

interface RevisionHeaderNavProps {
  dueAndOverdueCount?: number;
  notebookCount?: number;
  savedCount?: number;
  onStartQuickDueSession?: () => void;
}

export function RevisionHeaderNav({
  dueAndOverdueCount = 0,
  notebookCount = 0,
  savedCount = 0,
  onStartQuickDueSession,
}: RevisionHeaderNavProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const preferences = useRevisionStore((s) => s.preferences);
  const updatePreferences = useRevisionStore((s) => s.updatePreferences);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoCapture, setAutoCapture] = useState(preferences.autoCaptureMistakes);
  const [dailyTarget, setDailyTarget] = useState(
    String(preferences.dailyRevisionTargetCount),
  );
  const [sessionCount, setSessionCount] = useState(
    String(preferences.preferredSessionQuestionCount),
  );
  const [intervalText, setIntervalText] = useState(
    preferences.intervalSequenceDays.join(', '),
  );
  const [allowUnanswered, setAllowUnanswered] = useState(
    preferences.allowUnansweredManualCapture,
  );
  const [minsPerQ, setMinsPerQ] = useState(
    String(preferences.estimatedMinutesPerRevisionQuestion),
  );

  const openSettings = () => {
    setAutoCapture(preferences.autoCaptureMistakes);
    setDailyTarget(String(preferences.dailyRevisionTargetCount));
    setSessionCount(String(preferences.preferredSessionQuestionCount));
    setIntervalText(preferences.intervalSequenceDays.join(', '));
    setAllowUnanswered(preferences.allowUnansweredManualCapture);
    setMinsPerQ(String(preferences.estimatedMinutesPerRevisionQuestion));
    setSettingsOpen(true);
  };

  const handleSavePreferences = async () => {
    const parsedIntervals = intervalText
      .split(',')
      .map((part) => Math.round(Number(part.trim())))
      .filter((val) => Number.isFinite(val) && val >= 1 && val <= 365);

    await updatePreferences({
      autoCaptureMistakes: autoCapture,
      dailyRevisionTargetCount: Math.max(
        1,
        Math.min(100, Number(dailyTarget) || 10),
      ),
      preferredSessionQuestionCount: Math.max(
        1,
        Math.min(50, Number(sessionCount) || 10),
      ),
      intervalSequenceDays:
        parsedIntervals.length > 0
          ? parsedIntervals
          : [...DEFAULT_REVISION_INTERVAL_DAYS],
      allowUnansweredManualCapture: allowUnanswered,
      estimatedMinutesPerRevisionQuestion: Math.max(
        1,
        Math.min(30, Number(minsPerQ) || 3),
      ),
    });
    setSettingsOpen(false);
  };

  const navItems = [
    {
      to: ROUTES.revision,
      label: t('revision.nav.overview'),
      icon: LayoutGrid,
      exact: true,
    },
    {
      to: ROUTES.revisionNotebook,
      label: t('revision.nav.notebook'),
      icon: BookOpen,
      badge: notebookCount > 0 ? notebookCount : undefined,
    },
    {
      to: ROUTES.revisionSaved,
      label: t('revision.nav.saved'),
      icon: Bookmark,
      badge: savedCount > 0 ? savedCount : undefined,
    },
    {
      to: ROUTES.revisionDue,
      label: t('revision.nav.due'),
      icon: Clock,
      badge: dueAndOverdueCount > 0 ? dueAndOverdueCount : undefined,
      highlightBadge: dueAndOverdueCount > 0,
    },
    {
      to: ROUTES.revisionCalendar,
      label: t('revision.nav.calendar'),
      icon: Calendar,
    },
    {
      to: ROUTES.revisionInsights,
      label: t('revision.nav.insights'),
      icon: Flame,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {t('revision.title')}
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('revision.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            data-testid="revision-header-start-due-btn"
            onClick={() => {
              if (onStartQuickDueSession) {
                onStartQuickDueSession();
              } else {
                navigate(`${ROUTES.revisionDue}?autostart=1`);
              }
            }}
            className="gap-1.5"
          >
            <Play className="h-3.5 w-3.5" />
            {t('revision.action.startDueSession')}
            {dueAndOverdueCount > 0 ? ` (${dueAndOverdueCount})` : ''}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.revisionNotebook)}
          >
            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
            {t('revision.action.openNotebook')}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.revisionSaved)}
          >
            <Bookmark className="mr-1.5 h-3.5 w-3.5" />
            {t('revision.action.openSaved')}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="revision-settings-button"
            onClick={openSettings}
            title="Revision Preferences"
          >
            <Settings2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <nav
        aria-label="Revision Centre Navigation"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/70 p-1.5 dark:border-slate-800 dark:bg-slate-900/70"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);

          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm',
                isActive
                  ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-400'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {item.badge !== undefined ? (
                <span
                  className={cn(
                    'ml-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                    item.highlightBadge
                      ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                      : 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Revision Preferences Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Smart Revision Preferences</DialogTitle>
            <DialogDescription>
              Configure automatic mistake capture, spaced-repetition intervals,
              and session defaults.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4 text-sm">
            <label className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Automatic Mistake Capture
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Automatically add evaluated incorrect quiz questions to your
                  Mistake Notebook and schedule spaced-repetition reviews.
                </p>
              </div>
              <input
                type="checkbox"
                data-testid="pref-auto-capture-checkbox"
                checked={autoCapture}
                onChange={(e) => setAutoCapture(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
            </label>

            <label className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Allow Manual Capture of Unanswered Questions
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Let you manually add skipped or unanswered questions to the
                  Mistake Notebook from Quiz Results.
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowUnanswered}
                onChange={(e) => setAllowUnanswered(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Spaced-Repetition Intervals (Days)
                </label>
                <input
                  type="text"
                  data-testid="pref-intervals-input"
                  value={intervalText}
                  onChange={(e) => setIntervalText(e.target.value)}
                  placeholder="1, 3, 7, 14, 30"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Default: 1, 3, 7, 14, 30 days
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Preferred Session Length (Questions)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={sessionCount}
                  onChange={(e) => setSessionCount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Daily Revision Target (Questions)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={dailyTarget}
                  onChange={(e) => setDailyTarget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Estimated Minutes per Revision Item
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={minsPerQ}
                  onChange={(e) => setMinsPerQ(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            {!autoCapture ? (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  Automatic mistake capture is paused. You can still manually add
                  questions from Quiz Results or Saved Questions.
                </span>
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSettingsOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                data-testid="pref-save-button"
                onClick={() => void handleSavePreferences()}
              >
                Save Preferences
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
