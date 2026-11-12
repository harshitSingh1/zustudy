import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Clock,
  Flame,
  Settings2,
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

export type RevisionTabId = 'due' | 'notebook' | 'saved' | 'insights';

interface RevisionHeaderNavProps {
  dueAndOverdueCount?: number;
  notebookCount?: number;
  savedCount?: number;
  activeTab?: RevisionTabId;
  onSelectTab?: (tab: RevisionTabId) => void;
  onStartQuickDueSession?: () => void;
}

export function RevisionHeaderNav({
  dueAndOverdueCount = 0,
  notebookCount = 0,
  savedCount = 0,
  activeTab,
  onSelectTab,
}: RevisionHeaderNavProps) {
  const { t } = useTranslation();
  const location = useLocation();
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

  // Exactly 4 primary learning tabs:
  // 1. Mistake Notebook (rose/coral accent)
  // 2. Saved Questions (violet accent)
  // 3. Due Queue & Session (amber/orange accent)
  // 4. Weak Areas & Insights (cyan/blue accent)
  const navTabs: {
    id: RevisionTabId;
    to: string;
    label: string;
    icon: typeof BookOpen;
    badge?: number;
    highlightBadge?: boolean;
    activeColorClass: string;
    borderGlowClass: string;
  }[] = [
    {
      id: 'due',
      to: ROUTES.revisionDue,
      label: t('revision.nav.due'),
      icon: Clock,
      badge: dueAndOverdueCount > 0 ? dueAndOverdueCount : undefined,
      highlightBadge: dueAndOverdueCount > 0,
      activeColorClass:
        'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border-amber-500/40',
      borderGlowClass: 'shadow-amber-500/10',
    },
    {
      id: 'notebook',
      to: ROUTES.revisionNotebook,
      label: t('revision.nav.notebook'),
      icon: BookOpen,
      badge: notebookCount > 0 ? notebookCount : undefined,
      highlightBadge: false,
      activeColorClass:
        'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 border-rose-500/40',
      borderGlowClass: 'shadow-rose-500/10',
    },
    {
      id: 'saved',
      to: ROUTES.revisionSaved,
      label: t('revision.nav.saved'),
      icon: Bookmark,
      badge: savedCount > 0 ? savedCount : undefined,
      highlightBadge: false,
      activeColorClass:
        'bg-purple-500/15 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 border-purple-500/40',
      borderGlowClass: 'shadow-purple-500/10',
    },
    {
      id: 'insights',
      to: ROUTES.revisionInsights,
      label: t('revision.nav.insights'),
      icon: Flame,
      activeColorClass:
        'bg-cyan-500/15 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300 border-cyan-500/40',
      borderGlowClass: 'shadow-cyan-500/10',
    },
  ];

  const getIsActive = (tab: (typeof navTabs)[number]) => {
    if (activeTab) return activeTab === tab.id;
    if (location.pathname === tab.to) return true;
    if (tab.id === 'due' && location.pathname.startsWith(ROUTES.revisionDue)) {
      return true;
    }
    if (
      tab.id === 'notebook' &&
      (location.pathname.startsWith(ROUTES.revisionNotebook) ||
        location.pathname.startsWith('/app/revision/question/'))
    ) {
      return true;
    }
    if (
      tab.id === 'saved' &&
      location.pathname.startsWith(ROUTES.revisionSaved)
    ) {
      return true;
    }
    if (
      tab.id === 'insights' &&
      location.pathname.startsWith(ROUTES.revisionInsights)
    ) {
      return true;
    }
    return false;
  };

  return (
    <div className="space-y-4">
      {/* Header Banner with 3D-styled visual & Settings button */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition-colors dark:border-slate-800/80 dark:bg-slate-900/95 sm:p-6">
        {/* Subtle background ambient gradients */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-linear-to-br from-indigo-500/10 via-purple-500/10 to-rose-500/5 blur-2xl dark:from-indigo-500/15 dark:via-purple-500/15 dark:to-transparent" />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-32 w-48 rounded-full bg-linear-to-tr from-amber-500/10 to-transparent blur-xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {/* 3D-style layered notebook / recall deck visual */}
            <div
              className="relative flex h-14 w-14 shrink-0 select-none items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-purple-600 to-rose-500 p-0.5 shadow-md shadow-indigo-500/20 ring-2 ring-indigo-500/30 transition-transform hover:scale-105"
              aria-hidden="true"
            >
              {/* Back card layer */}
              <div className="absolute -top-1 -right-1 h-12 w-12 rotate-6 rounded-xl border border-amber-300/40 bg-amber-400/30 opacity-70 blur-[0.5px]" />
              {/* Middle card layer */}
              <div className="absolute -bottom-1 -left-1 h-12 w-12 -rotate-3 rounded-xl border border-rose-300/40 bg-rose-500/30 opacity-70 blur-[0.5px]" />
              {/* Front card body */}
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center rounded-[14px] bg-slate-950/80 text-white shadow-inner backdrop-blur-xs">
                <BookOpen className="h-6 w-6 text-amber-300 drop-shadow-xs" />
                <span className="mt-0.5 text-[8px] font-extrabold uppercase tracking-widest text-indigo-200">
                  RECALL
                </span>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
                  {t('revision.title')}
                </h1>
                <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 shadow-xs dark:border-indigo-800/80 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {t('revision.badge')}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                {t('revision.subtitle')}
              </p>
            </div>
          </div>

          {/* Quick Revision Preferences Button */}
          <div className="flex items-center justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="revision-settings-button"
              onClick={openSettings}
              className="gap-1.5 rounded-xl border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Smart Revision Preferences"
            >
              <Settings2 className="h-4 w-4" />
              <span>Preferences</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation tabs — The single primary way to switch sections */}
      <nav
        aria-label="Revision Centre Navigation"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1.5 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80"
      >
        {navTabs.map((item) => {
          const Icon = item.icon;
          const isActive = getIsActive(item);

          if (onSelectTab) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={cn(
                  'flex items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm',
                  isActive
                    ? cn(
                        'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50',
                        item.activeColorClass,
                        item.borderGlowClass,
                      )
                    : 'border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {item.badge !== undefined ? (
                  <span
                    className={cn(
                      'ml-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                      item.highlightBadge
                        ? 'bg-amber-500/20 text-amber-700 dark:bg-amber-500/30 dark:text-amber-200'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          }

          return (
            <Link
              key={item.id}
              to={item.to}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm',
                isActive
                  ? cn(
                      'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50',
                      item.activeColorClass,
                      item.borderGlowClass,
                    )
                  : 'border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {item.badge !== undefined ? (
                <span
                  className={cn(
                    'ml-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                    item.highlightBadge
                      ? 'bg-amber-500/20 text-amber-700 dark:bg-amber-500/30 dark:text-amber-200'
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
