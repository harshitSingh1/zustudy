import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import type { ProductivityInsight } from '@/types/domain';

interface ProductivityInsightsSectionProps {
  insights: ProductivityInsight[];
}

export function ProductivityInsightsSection({
  insights,
}: ProductivityInsightsSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function interpolate(
    key: string,
    params: Record<string, string | number>,
  ): string {
    let text = t(key as Parameters<typeof t>[0]);
    for (const [k, v] of Object.entries(params)) {
      if (k === 'period' && typeof v === 'string') {
        const periodLabel = t(
          `progress.studyPeriod.${v}` as Parameters<typeof t>[0],
        );
        text = text.replace(`{${k}}`, periodLabel);
      } else {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  }

  return (
    <section
      aria-label={t('progress.insights.title')}
      data-testid="progress-insights-section"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('progress.insights.title')}
        description={t('progress.insights.subtitle')}
      />

      {insights.length === 0 ? (
        <Card data-testid="progress-insights-empty">
          <CardContent className="flex items-center gap-3 p-5 text-xs text-foreground-soft">
            <Lightbulb
              aria-hidden="true"
              className="size-4 shrink-0 text-primary"
            />
            <span>{t('progress.insights.empty')}</span>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {insights.map((insight) => {
            const Icon =
              insight.tone === 'positive'
                ? CheckCircle2
                : insight.tone === 'attention'
                  ? AlertCircle
                  : Lightbulb;
            const iconColor =
              insight.tone === 'positive'
                ? 'text-success'
                : insight.tone === 'attention'
                  ? 'text-warning'
                  : 'text-primary';

            return (
              <Card
                key={insight.id}
                data-testid={`productivity-insight-${insight.key}`}
              >
                <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <Icon
                      aria-hidden="true"
                      className={`mt-0.5 size-4 shrink-0 ${iconColor}`}
                    />
                    <div className="flex flex-col gap-1">
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        {interpolate(insight.titleKey, insight.params)}
                      </h3>
                      <p className="text-xs text-foreground-soft">
                        {interpolate(insight.descriptionKey, insight.params)}
                      </p>
                    </div>
                  </div>

                  {insight.actionRoute && insight.actionLabelKey ? (
                    <div className="flex justify-end pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        trailingIcon={<ArrowRight className="size-3.5" />}
                        onClick={() => navigate(insight.actionRoute!)}
                      >
                        {t(
                          insight.actionLabelKey as Parameters<typeof t>[0],
                        )}
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
