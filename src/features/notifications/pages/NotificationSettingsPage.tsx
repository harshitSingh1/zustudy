import { useState } from 'react';
import {
  Moon,
  Save,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import { useNotificationStore } from '@/store/useNotificationStore';

export function NotificationSettingsPage() {
  const { t } = useTranslation();
  const { preferences, updatePreferences } = useNotificationStore();

  const [inApp, setInApp] = useState(preferences.inAppNotificationsEnabled);
  const [browser, setBrowser] = useState(preferences.browserNotificationsEnabled);
  const [dailyLimit, setDailyLimit] = useState(preferences.dailyNotificationLimit);
  const [quietHours, setQuietHours] = useState(preferences.quietHoursEnabled);
  const [quietStart, setQuietStart] = useState(preferences.quietHoursStart);
  const [quietEnd, setQuietEnd] = useState(preferences.quietHoursEnd);

  const [studyReminders, setStudyReminders] = useState(preferences.studyRemindersEnabled);
  const [timetableReminders, setTimetableReminders] = useState(preferences.timetableRemindersEnabled);
  const [goalReminders, setGoalReminders] = useState(preferences.goalRemindersEnabled);
  const [revisionReminders, setRevisionReminders] = useState(preferences.revisionRemindersEnabled);
  const [gamificationReminders, setGamificationReminders] = useState(preferences.gamificationRemindersEnabled);
  const [dailyDigest, setDailyDigest] = useState(preferences.dailyDigestEnabled);
  const [digestTime, setDigestTime] = useState(preferences.preferredDigestTime);

  async function handleRequestBrowserPermission() {
    if (!('Notification' in window)) {
      notify.warning('Browser desktop notifications are not supported in this browser environment.');
      return;
    }
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      setBrowser(true);
      await updatePreferences({ browserNotificationsEnabled: true });
      notify.success(t('settings.notifications.browserPermissionGranted'));
    } else {
      setBrowser(false);
      await updatePreferences({ browserNotificationsEnabled: false });
      notify.error(t('settings.notifications.browserPermissionDenied'));
    }
  }

  async function handleSave() {
    await updatePreferences({
      inAppNotificationsEnabled: inApp,
      browserNotificationsEnabled: browser,
      dailyNotificationLimit: Number(dailyLimit) || 8,
      quietHoursEnabled: quietHours,
      quietHoursStart: quietStart,
      quietHoursEnd: quietEnd,
      studyRemindersEnabled: studyReminders,
      timetableRemindersEnabled: timetableReminders,
      goalRemindersEnabled: goalReminders,
      revisionRemindersEnabled: revisionReminders,
      gamificationRemindersEnabled: gamificationReminders,
      dailyDigestEnabled: dailyDigest,
      preferredDigestTime: digestTime,
    });
    notify.success(t('settings.notifications.saveSuccess'));
  }

  return (
    <PageContainer
      data-testid="notification-settings-page"
      className="flex flex-col gap-6 max-w-3xl"
    >
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-foreground">
          {t('settings.notifications.title')}
        </h1>
        <p className="text-sm text-foreground-soft">
          {t('settings.notifications.description')}
        </p>
      </div>

      {/* General Delivery */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-6">
          <h2 className="font-heading text-base font-bold text-foreground">
            Delivery Channels
          </h2>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {t('settings.notifications.inApp')}
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.inAppDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-in-app-toggle"
              checked={inApp}
              onChange={(e) => setInApp(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {t('settings.notifications.browser')}
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.browserDesc')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                data-testid="pref-browser-toggle"
                checked={browser}
                onChange={(e) => {
                  if (e.target.checked) {
                    void handleRequestBrowserPermission();
                  } else {
                    setBrowser(false);
                  }
                }}
                className="size-4 rounded border-border text-primary focus:ring-primary"
              />
            </div>
          </label>
        </CardContent>
      </Card>

      {/* Quiet Hours & Frequency */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-6">
          <div className="flex items-center gap-2">
            <Moon className="size-4 text-primary" />
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('settings.notifications.quietHours')}
            </h2>
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                Enable Quiet Hours
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.quietHoursDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-quiet-hours-toggle"
              checked={quietHours}
              onChange={(e) => setQuietHours(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          {quietHours && (
            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t('settings.notifications.quietStart')}
                </label>
                <Input
                  type="time"
                  data-testid="pref-quiet-start-input"
                  value={quietStart}
                  onChange={(e) => setQuietStart(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t('settings.notifications.quietEnd')}
                </label>
                <Input
                  type="time"
                  data-testid="pref-quiet-end-input"
                  value={quietEnd}
                  onChange={(e) => setQuietEnd(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5 pt-3 border-t border-border">
            <label className="text-xs font-semibold text-foreground">
              {t('settings.notifications.dailyLimit')}
            </label>
            <p className="text-xs text-foreground-soft">
              {t('settings.notifications.dailyLimitDesc')}
            </p>
            <Input
              type="number"
              min={1}
              max={50}
              data-testid="pref-daily-limit-input"
              value={dailyLimit}
              onChange={(e) => setDailyLimit(Number(e.target.value))}
              className="h-10 w-32 text-xs numeric-tabular mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Reminder Types */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-6">
          <h2 className="font-heading text-base font-bold text-foreground">
            {t('settings.notifications.remindersSection')}
          </h2>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {t('settings.notifications.studyReminders')}
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.studyRemindersDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-study-reminders-toggle"
              checked={studyReminders}
              onChange={(e) => setStudyReminders(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                Timetable Session Alerts
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.studyRemindersDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-timetable-reminders-toggle"
              checked={timetableReminders}
              onChange={(e) => setTimetableReminders(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {t('settings.notifications.revisionReminders')}
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.revisionRemindersDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-revision-reminders-toggle"
              checked={revisionReminders}
              onChange={(e) => setRevisionReminders(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {t('settings.notifications.goalReminders')}
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.goalRemindersDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-goal-reminders-toggle"
              checked={goalReminders}
              onChange={(e) => setGoalReminders(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {t('settings.notifications.gamificationReminders')}
              </span>
              <span className="text-xs text-foreground-soft">
                {t('settings.notifications.gamificationRemindersDesc')}
              </span>
            </div>
            <input
              type="checkbox"
              data-testid="pref-gamification-reminders-toggle"
              checked={gamificationReminders}
              onChange={(e) => setGamificationReminders(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
          </label>

          <div className="flex flex-col gap-3 pt-3 border-t border-border">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">
                  {t('settings.notifications.dailyDigest')}
                </span>
                <span className="text-xs text-foreground-soft">
                  {t('settings.notifications.dailyDigestDesc')}
                </span>
              </div>
              <input
                type="checkbox"
                data-testid="pref-daily-digest-toggle"
                checked={dailyDigest}
                onChange={(e) => setDailyDigest(e.target.checked)}
                className="size-4 rounded border-border text-primary focus:ring-primary"
              />
            </label>

            {dailyDigest && (
              <div className="flex items-center justify-between gap-4 pl-4 border-l-2 border-primary">
                <span className="text-xs text-foreground">
                  {t('settings.notifications.digestTime')}
                </span>
                <Input
                  type="time"
                  data-testid="pref-digest-time-input"
                  value={digestTime}
                  onChange={(e) => setDigestTime(e.target.value)}
                  className="h-9 w-32 text-xs"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          type="button"
          size="lg"
          data-testid="save-notification-prefs-btn"
          onClick={() => void handleSave()}
          leadingIcon={<Save className="size-4" />}
        >
          Save Preferences
        </Button>
      </div>
    </PageContainer>
  );
}
