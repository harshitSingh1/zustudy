import { useEffect, useState } from 'react';
import { Bell, Check, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import type { FocusTimerMode, FocusTimerPreferences } from '@/types/domain';

interface FocusSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preferences: FocusTimerPreferences | null;
  onSavePreferences: (
    patch: Partial<Omit<FocusTimerPreferences, 'userId' | 'updatedAt'>>,
  ) => Promise<FocusTimerPreferences>;
}

export function FocusSettingsDialog({
  open,
  onOpenChange,
  preferences,
  onSavePreferences,
}: FocusSettingsDialogProps) {
  const { t } = useTranslation();

  const [defaultMode, setDefaultMode] = useState<FocusTimerMode>('pomodoro');
  const [defaultCountdownMinutes, setDefaultCountdownMinutes] = useState(45);
  const [focusDurationMinutes, setFocusDurationMinutes] = useState(25);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(5);
  const [longBreakMinutes, setLongBreakMinutes] = useState(15);
  const [sessionsBeforeLongBreak, setSessionsBeforeLongBreak] = useState(4);
  const [autoStartBreaks, setAutoStartBreaks] = useState(false);
  const [autoStartFocus, setAutoStartFocus] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] =
    useState(false);
  const [distractionFreeDefault, setDistractionFreeDefault] = useState(false);

  useEffect(() => {
    if (preferences && open) {
      setDefaultMode(preferences.defaultMode);
      setDefaultCountdownMinutes(preferences.defaultCountdownMinutes);
      setFocusDurationMinutes(preferences.pomodoro.focusDurationMinutes);
      setShortBreakMinutes(preferences.pomodoro.shortBreakMinutes);
      setLongBreakMinutes(preferences.pomodoro.longBreakMinutes);
      setSessionsBeforeLongBreak(preferences.pomodoro.sessionsBeforeLongBreak);
      setAutoStartBreaks(preferences.pomodoro.autoStartBreaks);
      setAutoStartFocus(preferences.pomodoro.autoStartFocus);
      setSoundEnabled(preferences.soundEnabled);
      setBrowserNotificationsEnabled(preferences.browserNotificationsEnabled);
      setDistractionFreeDefault(preferences.distractionFreeDefault);
    }
  }, [preferences, open]);

  async function handleRequestBrowserNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserNotificationsEnabled(false);
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setBrowserNotificationsEnabled(result === 'granted');
    } catch {
      setBrowserNotificationsEnabled(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSavePreferences({
      defaultMode,
      defaultCountdownMinutes: Math.max(
        1,
        Math.min(360, Math.round(defaultCountdownMinutes) || 45),
      ),
      pomodoro: {
        focusDurationMinutes: Math.max(
          1,
          Math.min(240, Math.round(focusDurationMinutes) || 25),
        ),
        shortBreakMinutes: Math.max(
          1,
          Math.min(60, Math.round(shortBreakMinutes) || 5),
        ),
        longBreakMinutes: Math.max(
          1,
          Math.min(120, Math.round(longBreakMinutes) || 15),
        ),
        sessionsBeforeLongBreak: Math.max(
          1,
          Math.min(12, Math.round(sessionsBeforeLongBreak) || 4),
        ),
        autoStartBreaks,
        autoStartFocus,
      },
      soundEnabled,
      browserNotificationsEnabled,
      distractionFreeDefault,
    });
    notify.success(t('focus.settings.savedToast'));
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="focus-settings-dialog"
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="size-5 text-primary" />
            {t('focus.settings.title')}
          </DialogTitle>
          <DialogDescription>{t('focus.settings.subtitle')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-default-mode"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.settings.defaultModeLabel')}
              </label>
              <select
                id="settings-default-mode"
                data-testid="settings-default-mode"
                value={defaultMode}
                onChange={(e) =>
                  setDefaultMode(e.target.value as FocusTimerMode)
                }
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="stopwatch">{t('focus.mode.stopwatch')}</option>
                <option value="countdown">{t('focus.mode.countdown')}</option>
                <option value="pomodoro">{t('focus.mode.pomodoro')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-default-countdown"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.settings.defaultCountdownLabel')}
              </label>
              <Input
                id="settings-default-countdown"
                data-testid="settings-default-countdown"
                type="number"
                min={1}
                max={360}
                value={defaultCountdownMinutes}
                onChange={(e) =>
                  setDefaultCountdownMinutes(Number(e.target.value) || 1)
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-pomodoro-focus"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.settings.pomodoroFocusLabel')}
              </label>
              <Input
                id="settings-pomodoro-focus"
                data-testid="settings-pomodoro-focus"
                type="number"
                min={1}
                max={240}
                value={focusDurationMinutes}
                onChange={(e) =>
                  setFocusDurationMinutes(Number(e.target.value) || 1)
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-pomodoro-short-break"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.settings.pomodoroShortBreakLabel')}
              </label>
              <Input
                id="settings-pomodoro-short-break"
                data-testid="settings-pomodoro-short-break"
                type="number"
                min={1}
                max={60}
                value={shortBreakMinutes}
                onChange={(e) =>
                  setShortBreakMinutes(Number(e.target.value) || 1)
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-pomodoro-long-break"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.settings.pomodoroLongBreakLabel')}
              </label>
              <Input
                id="settings-pomodoro-long-break"
                data-testid="settings-pomodoro-long-break"
                type="number"
                min={1}
                max={120}
                value={longBreakMinutes}
                onChange={(e) =>
                  setLongBreakMinutes(Number(e.target.value) || 1)
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-pomodoro-cycles"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.settings.pomodoroCyclesLabel')}
              </label>
              <Input
                id="settings-pomodoro-cycles"
                data-testid="settings-pomodoro-cycles"
                type="number"
                min={1}
                max={12}
                value={sessionsBeforeLongBreak}
                onChange={(e) =>
                  setSessionsBeforeLongBreak(Number(e.target.value) || 1)
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/50 p-3.5 text-xs">
            <label className="flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={autoStartBreaks}
                data-testid="settings-auto-start-breaks"
                onCheckedChange={(checked) =>
                  setAutoStartBreaks(checked === true)
                }
              />
              <span className="font-medium text-foreground">
                {t('focus.settings.autoStartBreaksLabel')}
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={autoStartFocus}
                data-testid="settings-auto-start-focus"
                onCheckedChange={(checked) =>
                  setAutoStartFocus(checked === true)
                }
              />
              <span className="font-medium text-foreground">
                {t('focus.settings.autoStartFocusLabel')}
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={soundEnabled}
                data-testid="settings-sound-enabled"
                onCheckedChange={(checked) =>
                  setSoundEnabled(checked === true)
                }
              />
              <span className="font-medium text-foreground">
                {t('focus.settings.soundEnabledLabel')}
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={distractionFreeDefault}
                data-testid="settings-distraction-free-default"
                onCheckedChange={(checked) =>
                  setDistractionFreeDefault(checked === true)
                }
              />
              <span className="font-medium text-foreground">
                {t('focus.settings.distractionFreeDefaultLabel')}
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox
                  checked={browserNotificationsEnabled}
                  data-testid="settings-browser-notifications"
                  onCheckedChange={(checked) =>
                    setBrowserNotificationsEnabled(checked === true)
                  }
                />
                <span className="font-medium text-foreground">
                  {t('focus.settings.browserNotificationsLabel')}
                </span>
              </label>

              <Button
                type="button"
                size="xs"
                variant="outline"
                leadingIcon={<Bell className="size-3.5" />}
                onClick={() => void handleRequestBrowserNotifications()}
              >
                {t('focus.settings.requestNotificationPermission')}
              </Button>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              {t('focus.settings.cancel')}
            </Button>
            <Button
              type="submit"
              size="sm"
              data-testid="settings-save-button"
              leadingIcon={<Check className="size-4" />}
            >
              {t('focus.settings.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
