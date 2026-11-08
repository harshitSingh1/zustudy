import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { SectionHeading } from '@/components/ui/section-heading';
import { STUDY_PERIOD_OPTIONS } from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type {
  PlannerPreferences,
  PlanningHorizonPreset,
  RevisionFrequencyPreference,
  StudyPeriodKey,
} from '@/types/domain';

interface PlannerSettingsSectionProps {
  preferences: PlannerPreferences;
  onSavePreferences: (updates: Partial<PlannerPreferences>) => Promise<void>;
}

export function PlannerSettingsSection({
  preferences,
  onSavePreferences,
}: PlannerSettingsSectionProps) {
  const { t } = useTranslation();

  const [horizonPreset, setHorizonPreset] = useState<PlanningHorizonPreset>(
    preferences.horizonPreset,
  );
  const [defaultDailyTarget, setDefaultDailyTarget] = useState(
    preferences.defaultDailyTargetMinutes,
  );
  const [sessionDuration, setSessionDuration] = useState(
    preferences.preferredSessionDurationMinutes,
  );
  const [breakDuration, setBreakDuration] = useState(
    preferences.breakDurationMinutes,
  );
  const [minGap, setMinGap] = useState(preferences.minimumGapMinutes);
  const [maxConsecutive, setMaxConsecutive] = useState(
    preferences.maxConsecutiveStudyMinutes,
  );
  const [maxSubjectsPerDay, setMaxSubjectsPerDay] = useState(
    preferences.maxSubjectsPerDay,
  );
  const [revisionFrequency, setRevisionFrequency] =
    useState<RevisionFrequencyPreference>(preferences.revisionFrequency);
  const [preferredPeriods, setPreferredPeriods] = useState<StudyPeriodKey[]>(
    preferences.preferredPeriods,
  );
  const [includeNeedsRevision, setIncludeNeedsRevision] = useState(
    preferences.includeNeedsRevisionTopics,
  );
  const [autoRefreshGenerated, setAutoRefreshGenerated] = useState(
    preferences.autoRefreshGeneratedInPreview,
  );
  const [protectManual, setProtectManual] = useState(
    preferences.protectManualSessions,
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setHorizonPreset(preferences.horizonPreset);
    setDefaultDailyTarget(preferences.defaultDailyTargetMinutes);
    setSessionDuration(preferences.preferredSessionDurationMinutes);
    setBreakDuration(preferences.breakDurationMinutes);
    setMinGap(preferences.minimumGapMinutes);
    setMaxConsecutive(preferences.maxConsecutiveStudyMinutes);
    setMaxSubjectsPerDay(preferences.maxSubjectsPerDay);
    setRevisionFrequency(preferences.revisionFrequency);
    setPreferredPeriods(preferences.preferredPeriods);
    setIncludeNeedsRevision(preferences.includeNeedsRevisionTopics);
    setAutoRefreshGenerated(preferences.autoRefreshGeneratedInPreview);
    setProtectManual(preferences.protectManualSessions);
  }, [preferences]);

  function handleTogglePeriod(periodKey: StudyPeriodKey) {
    setPreferredPeriods((prev) =>
      prev.includes(periodKey)
        ? prev.filter((p) => p !== periodKey)
        : [...prev, periodKey],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSavePreferences({
        horizonPreset,
        defaultDailyTargetMinutes: Math.max(30, Math.min(960, defaultDailyTarget)),
        preferredSessionDurationMinutes: Math.max(
          15,
          Math.min(180, sessionDuration),
        ),
        breakDurationMinutes: Math.max(0, Math.min(60, breakDuration)),
        minimumGapMinutes: Math.max(0, Math.min(60, minGap)),
        maxConsecutiveStudyMinutes: Math.max(30, Math.min(360, maxConsecutive)),
        maxSubjectsPerDay: Math.max(1, Math.min(10, maxSubjectsPerDay)),
        revisionFrequency,
        preferredPeriods,
        includeNeedsRevisionTopics: includeNeedsRevision,
        autoRefreshGeneratedInPreview: autoRefreshGenerated,
        protectManualSessions: protectManual,
      });
      notify.success(t('planner.settings.savedToast'));
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card data-testid="planner-settings-section">
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
          <SectionHeading
            title={t('planner.settings.title')}
            description={t('planner.settings.subtitle')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-horizon-select">
                {t('planner.generate.horizonLabel')}
              </Label>
              <select
                id="settings-horizon-select"
                data-testid="settings-horizon-select"
                value={horizonPreset}
                onChange={(e) =>
                  setHorizonPreset(e.target.value as PlanningHorizonPreset)
                }
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="today">{t('planner.generate.horizon.today')}</option>
                <option value="tomorrow">
                  {t('planner.generate.horizon.tomorrow')}
                </option>
                <option value="next_7_days">
                  {t('planner.generate.horizon.next_7_days')}
                </option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-daily-target">
                {t('planner.generate.dailyTargetLabel')}
              </Label>
              <Input
                id="settings-daily-target"
                data-testid="settings-daily-target-input"
                type="number"
                min={30}
                max={960}
                step={15}
                value={defaultDailyTarget}
                onChange={(e) => setDefaultDailyTarget(Number(e.target.value) || 60)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-session-duration">
                {t('planner.generate.sessionDurationLabel')}
              </Label>
              <Input
                id="settings-session-duration"
                data-testid="settings-session-duration-input"
                type="number"
                min={15}
                max={180}
                step={5}
                value={sessionDuration}
                onChange={(e) => setSessionDuration(Number(e.target.value) || 45)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-break-duration">
                {t('planner.generate.breakDurationLabel')}
              </Label>
              <Input
                id="settings-break-duration"
                type="number"
                min={0}
                max={60}
                step={5}
                value={breakDuration}
                onChange={(e) => setBreakDuration(Number(e.target.value) || 0)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-min-gap">
                {t('planner.settings.minGapLabel')}
              </Label>
              <Input
                id="settings-min-gap"
                type="number"
                min={0}
                max={60}
                step={5}
                value={minGap}
                onChange={(e) => setMinGap(Number(e.target.value) || 0)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-max-consecutive">
                {t('planner.settings.maxConsecutiveLabel')}
              </Label>
              <Input
                id="settings-max-consecutive"
                type="number"
                min={30}
                max={360}
                step={15}
                value={maxConsecutive}
                onChange={(e) => setMaxConsecutive(Number(e.target.value) || 90)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-max-subjects">
                {t('planner.generate.maxSubjectsPerDayLabel')}
              </Label>
              <Input
                id="settings-max-subjects"
                type="number"
                min={1}
                max={10}
                step={1}
                value={maxSubjectsPerDay}
                onChange={(e) => setMaxSubjectsPerDay(Number(e.target.value) || 3)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-revision-freq">
                {t('planner.generate.revisionFrequencyLabel')}
              </Label>
              <select
                id="settings-revision-freq"
                value={revisionFrequency}
                onChange={(e) =>
                  setRevisionFrequency(
                    e.target.value as RevisionFrequencyPreference,
                  )
                }
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="low">
                  {t('planner.generate.revisionFrequency.low')}
                </option>
                <option value="balanced">
                  {t('planner.generate.revisionFrequency.balanced')}
                </option>
                <option value="high">
                  {t('planner.generate.revisionFrequency.high')}
                </option>
              </select>
            </div>
          </div>

          {/* Preferred Study Periods */}
          <div className="flex flex-col gap-2">
            <Label>{t('planner.generate.preferredPeriodsLabel')}</Label>
            <div className="flex flex-wrap gap-2">
              {STUDY_PERIOD_OPTIONS.map((period) => {
                const selected = preferredPeriods.includes(period.key);
                return (
                  <button
                    key={period.key}
                    type="button"
                    onClick={() => handleTogglePeriod(period.key)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-background/60 text-foreground-soft hover:text-foreground',
                    )}
                  >
                    {t(period.labelKey)} ({t(period.timeHintKey)})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={includeNeedsRevision}
                onChange={(e) => setIncludeNeedsRevision(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{t('planner.generate.includeNeedsRevisionLabel')}</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefreshGenerated}
                onChange={(e) => setAutoRefreshGenerated(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{t('planner.settings.autoRefreshLabel')}</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs font-medium text-foreground cursor-pointer sm:col-span-2">
              <input
                type="checkbox"
                data-testid="settings-protect-manual-checkbox"
                checked={protectManual}
                onChange={(e) => setProtectManual(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{t('planner.settings.protectManualLabel')}</span>
            </label>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button
              type="submit"
              loading={isSaving}
              data-testid="save-planner-settings-button"
              leadingIcon={<Save className="size-4" />}
            >
              {t('planner.settings.saveButton')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
