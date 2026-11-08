import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';
import { formatTimerClock } from '@/services/focus/timerEngine';
import type {
  ActiveFocusTimerRecord,
  ComputedTimerSnapshot,
} from '@/types/domain';

interface FocusRecoveryBannerProps {
  activeTimer: ActiveFocusTimerRecord;
  snapshot: ComputedTimerSnapshot;
  onResume: () => void;
  onFinishAndSave: (overrideActiveMs?: number) => void;
  onDiscard: () => void;
}

export function FocusRecoveryBanner({
  activeTimer,
  snapshot,
  onResume,
  onFinishAndSave,
  onDiscard,
}: FocusRecoveryBannerProps) {
  const { t } = useTranslation();

  const defaultMinutes = Math.max(
    1,
    Math.round(snapshot.focusedMs / 60_000) || activeTimer.plannedMinutes || 15,
  );
  const [adjustedMinutes, setAdjustedMinutes] = useState(defaultMinutes);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  useEffect(() => {
    setAdjustedMinutes(
      Math.max(
        1,
        Math.round(snapshot.focusedMs / 60_000) ||
          activeTimer.plannedMinutes ||
          15,
      ),
    );
  }, [snapshot.focusedMs, activeTimer.plannedMinutes]);

  const startedAtFormatted = new Date(activeTimer.startedAt).toLocaleTimeString(
    [],
    {
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  return (
    <Card
      role="region"
      aria-label={t('focus.recovery.title')}
      data-testid="focus-recovery-banner"
      className="border-primary/40 bg-primary/5"
    >
      <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary">
              <RotateCcw className="size-5" />
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-base font-bold text-foreground">
                  {t('focus.recovery.title')}
                </h2>
                <Badge variant="primary">
                  {activeTimer.subjectName}
                  {activeTimer.topicTitle ? ` · ${activeTimer.topicTitle}` : ''}
                </Badge>
              </div>
              <p className="text-xs text-foreground-soft">
                {t('focus.recovery.subtitle')}
              </p>
            </div>
          </div>
        </div>

        {/* Clock Anomaly Warning if detected */}
        {snapshot.hasClockAnomaly ? (
          <div
            role="alert"
            data-testid="focus-recovery-anomaly-warning"
            className="flex flex-col gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs"
          >
            <div className="flex items-start gap-2 font-semibold text-foreground">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
              <span>{t('focus.recovery.anomalyWarning')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pl-6">
              <label
                htmlFor="focus-recovery-adjusted-minutes"
                className="font-semibold text-foreground"
              >
                {t('focus.recovery.adjustMinutesLabel')}:
              </label>
              <Input
                id="focus-recovery-adjusted-minutes"
                data-testid="focus-recovery-adjusted-minutes"
                type="number"
                min={1}
                max={480}
                value={adjustedMinutes}
                onChange={(e) =>
                  setAdjustedMinutes(Math.max(1, Number(e.target.value) || 1))
                }
                className="h-8 w-24 text-xs numeric-tabular"
              />
            </div>
          </div>
        ) : null}

        {/* Reconstructed Session Metadata */}
        <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-surface p-3 text-xs sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-foreground-subtle">
              {t('focus.recovery.startedAtLabel')}
            </span>
            <span className="font-semibold text-foreground numeric-tabular">
              {startedAtFormatted}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-foreground-subtle">
              {t('focus.recovery.lastStateLabel')}
            </span>
            <span className="font-semibold text-foreground">
              {t(`focus.status.${activeTimer.status}`)}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-foreground-subtle">
              {t('focus.recovery.reconstructedFocusLabel')}
            </span>
            <span
              data-testid="focus-recovery-reconstructed-time"
              className="flex items-center gap-1 font-mono font-bold text-primary numeric-tabular"
            >
              <Clock className="size-3.5" />
              {formatTimerClock(snapshot.focusedMs)}
            </span>
          </div>
        </div>

        {/* Recovery Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              data-testid="focus-recovery-resume-button"
              leadingIcon={<Play className="size-4" />}
              onClick={onResume}
            >
              {t('focus.recovery.resumeAction')}
            </Button>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              data-testid="focus-recovery-finish-button"
              leadingIcon={<CheckCircle2 className="size-4 text-success" />}
              onClick={() =>
                onFinishAndSave(
                  snapshot.hasClockAnomaly
                    ? adjustedMinutes * 60_000
                    : undefined,
                )
              }
            >
              {t('focus.recovery.finishAndSaveAction')}
            </Button>
          </div>

          {!confirmingDiscard ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-testid="focus-recovery-discard-button"
              leadingIcon={<Trash2 className="size-4 text-danger" />}
              onClick={() => setConfirmingDiscard(true)}
            >
              {t('focus.recovery.discardAction')}
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="xs"
                variant="destructive"
                data-testid="focus-recovery-confirm-discard-button"
                onClick={onDiscard}
              >
                {t('focus.recovery.confirmDiscard')}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setConfirmingDiscard(false)}
              >
                {t('focus.settings.cancel')}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
