import { Lightbulb, Quote } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import type { DailyStudyOverview, StudentOnboardingProfile } from '@/types/domain';

interface DashboardMotivationBannerProps {
  profile: StudentOnboardingProfile;
  overview: DailyStudyOverview;
}

export function DashboardMotivationBanner({
  profile,
  overview,
}: DashboardMotivationBannerProps) {
  const { t } = useTranslation();

  let contextualTip = t('dashboard.motivation.tipZeroProgress');
  if (!profile.onboardingCompleted) {
    contextualTip = t('dashboard.motivation.tipIncomplete');
  } else if (overview.completionPercentage >= 100) {
    contextualTip = t('dashboard.motivation.tipCompleted');
  } else if (overview.actualStudyMinutes > 0) {
    contextualTip = t('dashboard.motivation.tipInProgress');
  }

  const personalMotivation = profile.goals.customGoalNote?.trim();

  return (
    <Card className="border-border bg-surface">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-secondary">
            <Lightbulb aria-hidden="true" className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {t('dashboard.motivation.eyebrow')}
            </span>
            <p className="text-sm text-foreground">{contextualTip}</p>
          </div>
        </div>

        {personalMotivation && (
          <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-2.5 sm:max-w-sm">
            <Quote aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-primary">
                {t('dashboard.motivation.personalNoteLabel')}
              </span>
              <p className="text-xs italic text-foreground">{personalMotivation}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
