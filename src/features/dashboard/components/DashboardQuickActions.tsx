import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Edit3,
  Flame,
  Swords,
  Target,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SectionHeading } from '@/components/ui/section-heading';
import { PRIMARY_GOAL_OPTIONS } from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { DailyStudyOverview, GoalsAndConsistencySummary } from '@/types/domain';

interface DashboardQuickActionsProps {
  overview: DailyStudyOverview;
  goalsSummary: GoalsAndConsistencySummary;
}

export function DashboardQuickActions({
  overview,
  goalsSummary,
}: DashboardQuickActionsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [goalsDialogOpen, setGoalsDialogOpen] = useState(false);

  const primaryGoalOption = PRIMARY_GOAL_OPTIONS.find(
    (g) => g.key === goalsSummary.primaryGoal,
  );

  const actions = [
    {
      id: 'start-focus',
      title: t('dashboard.quickActions.startFocus.title'),
      description: t('dashboard.quickActions.startFocus.desc'),
      icon: Flame,
      accentClass: 'bg-primary/15 text-primary border-primary/30',
      onClick: () => navigate(ROUTES.focus),
    },
    {
      id: 'view-timetable',
      title: t('dashboard.quickActions.viewTimetable.title'),
      description: t('dashboard.quickActions.viewTimetable.desc'),
      icon: Calendar,
      accentClass: 'bg-secondary/15 text-secondary border-secondary/30',
      onClick: () => navigate(ROUTES.timetable),
    },
    {
      id: 'manage-subjects',
      title: t('dashboard.quickActions.manageSubjects.title'),
      description: t('dashboard.quickActions.manageSubjects.desc'),
      icon: BookOpen,
      accentClass: 'bg-success/15 text-success border-success/30',
      onClick: () => navigate(ROUTES.subjects),
    },
    {
      id: 'open-practice',
      title: t('dashboard.quickActions.openPractice.title'),
      description: t('dashboard.quickActions.openPractice.desc'),
      icon: Swords,
      accentClass: 'bg-warning/15 text-warning border-warning/30',
      onClick: () => navigate(ROUTES.practice),
    },
    {
      id: 'view-progress',
      title: t('dashboard.quickActions.viewProgress.title'),
      description: t('dashboard.quickActions.viewProgress.desc'),
      icon: BarChart3,
      accentClass: 'bg-accent-pink/15 text-accent-pink border-accent-pink/30',
      onClick: () => navigate(ROUTES.analytics),
    },
    {
      id: 'review-goals',
      title: t('dashboard.quickActions.reviewGoals.title'),
      description: t('dashboard.quickActions.reviewGoals.desc'),
      icon: Target,
      accentClass: 'bg-achievement/15 text-achievement border-achievement/30',
      onClick: () => setGoalsDialogOpen(true),
    },
  ] as const;

  return (
    <section aria-label={t('dashboard.quickActions.title')} className="flex flex-col gap-4">
      <SectionHeading
        title={t('dashboard.quickActions.title')}
        description={t('dashboard.quickActions.subtitle')}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((action) => {
          const IconComponent = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              aria-label={action.title}
              onClick={action.onClick}
              className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-xl"
            >
              <Card className="h-full transition-colors group-hover:border-primary/45 group-hover:bg-surface-hover/55">
                <CardContent className="flex items-start gap-3.5 p-4">
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105',
                      action.accentClass,
                    )}
                  >
                    <IconComponent aria-hidden="true" className="size-5" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-heading text-sm font-bold text-foreground group-hover:text-primary">
                      {action.title}
                    </span>
                    <span className="text-xs leading-relaxed text-foreground-soft">
                      {action.description}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </button>
          );
        })}
      </div>

      {/* Review Today's Goals Modal */}
      <Dialog open={goalsDialogOpen} onOpenChange={setGoalsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dashboard.goals.reviewModalTitle')}</DialogTitle>
            <DialogDescription>
              {t('dashboard.goals.reviewModalDescription')}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3">
              <span className="text-foreground-soft">
                {t('dashboard.goals.primaryGoalLabel')}
              </span>
              <span className="font-semibold text-foreground">
                {primaryGoalOption ? t(primaryGoalOption.labelKey) : goalsSummary.primaryGoal}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-3">
                <span className="text-xs text-foreground-soft">
                  {t('dashboard.goals.dailyTarget')}
                </span>
                <span className="font-heading text-base font-bold text-foreground numeric-tabular">
                  {formatDuration(overview.dailyTargetMinutes * 60_000)}
                </span>
              </div>
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-3">
                <span className="text-xs text-foreground-soft">
                  {t('dashboard.goals.weeklyTarget')}
                </span>
                <span className="font-heading text-base font-bold text-foreground numeric-tabular">
                  {formatDuration(goalsSummary.weeklyTargetMinutes * 60_000)}
                </span>
              </div>
            </div>

            {goalsSummary.customGoalNote && (
              <div className="rounded-lg border border-primary/25 bg-primary/10 p-3 text-xs text-foreground">
                <span className="block font-semibold text-primary">
                  {t('dashboard.motivation.personalNoteLabel')}
                </span>
                <p className="mt-1">{goalsSummary.customGoalNote}</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t('ui.close')}
              </Button>
            </DialogClose>
            <Button
              type="button"
              leadingIcon={<Edit3 className="size-4" />}
              onClick={() => {
                setGoalsDialogOpen(false);
                navigate(`${ROUTES.onboarding}?mode=edit`);
              }}
            >
              {t('dashboard.goals.editGoalsCta')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
