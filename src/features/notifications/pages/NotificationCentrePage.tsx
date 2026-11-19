import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  RotateCcw,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { useNotificationStore } from '@/store/useNotificationStore';
import { ROUTES } from '@/lib/constants/routes';
import { DailyDigestModal } from '@/features/notifications/components/DailyDigestModal';
import type { NotificationItem } from '@/types/notification';

export function NotificationCentrePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    notifications,
    loadAll,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    openDailyDigestModal,
    closeDailyDigestModal,
    activeDailyDigest,
    isDailyDigestModalOpen,
  } = useNotificationStore();

  const [activeTab, setActiveTab] = useState<
    'all' | 'unread' | 'reminders' | 'digests' | 'achievements'
  >('all');

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (activeTab === 'unread') return !item.isRead;
      if (activeTab === 'reminders')
        return (
          item.category === 'study_reminders' ||
          item.category === 'timetable_updates' ||
          item.category === 'revision_reminders'
        );
      if (activeTab === 'digests') return item.category === 'daily_digest';
      if (activeTab === 'achievements')
        return (
          item.category === 'achievements_rewards' ||
          item.category === 'xp_levels' ||
          item.category === 'streaks_consistency'
        );
      return true;
    });
  }, [notifications, activeTab]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  function renderCategoryIcon(category: NotificationItem['category']) {
    switch (category) {
      case 'revision_reminders':
        return <RotateCcw className="size-4 text-primary" />;
      case 'streaks_consistency':
        return <Flame className="size-4 text-amber-500" />;
      case 'study_reminders':
      case 'timetable_updates':
        return <Clock className="size-4 text-secondary" />;
      case 'xp_levels':
      case 'achievements_rewards':
        return <Sparkles className="size-4 text-emerald-500" />;
      default:
        return <Bell className="size-4 text-primary" />;
    }
  }

  return (
    <PageContainer
      data-testid="notification-centre-page"
      className="flex flex-col gap-6 max-w-4xl"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2">
            <h1 className="font-heading text-2xl font-extrabold text-foreground">
              {t('notifications.title')}
            </h1>
            {unreadCount > 0 && (
              <Badge data-testid="notification-unread-count-badge" variant="outline" className="text-primary border-primary/30">
                {unreadCount} unread
              </Badge>
            )}
          </div>
          <p className="text-sm text-foreground-soft">
            {t('notifications.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            data-testid="notification-settings-btn"
            onClick={() => navigate(ROUTES.settingsNotifications)}
            leadingIcon={<Settings className="size-4" />}
          >
            {t('notifications.settingsLink')}
          </Button>

          {unreadCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-testid="notification-mark-all-btn"
              onClick={() => void markAllAsRead()}
              leadingIcon={<CheckCircle2 className="size-4" />}
            >
              {t('notifications.markAllAsRead')}
            </Button>
          )}

          {notifications.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-testid="notification-clear-all-btn"
              onClick={() => void clearAllNotifications()}
              className="text-destructive hover:bg-destructive/10"
              leadingIcon={<Trash2 className="size-4" />}
            >
              {t('notifications.clearAll')}
            </Button>
          )}
        </div>
      </div>

      {/* Daily Digest Quick Banner */}
      <div
        data-tour-target="notifications.digest"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="size-5" />
          </span>
          <div>
            <h3 className="font-heading text-sm font-bold text-foreground">
              {t('digest.daily.title')}
            </h3>
            <p className="text-xs text-foreground-soft">
              {t('digest.daily.subtitle')}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          data-testid="open-daily-digest-btn"
          onClick={() => openDailyDigestModal()}
        >
          {t('digest.viewSummary')}
        </Button>
      </div>

      {/* Filter Tabs */}
      <div
        data-tour-target="notifications.filters"
        className="flex flex-wrap gap-2 border-b border-border pb-2"
      >
        {(['all', 'unread', 'reminders', 'digests', 'achievements'] as const).map(
          (tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                data-testid={`notification-tab-${tab}`}
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground'
                }`}
              >
                {t(`notifications.tab.${tab}` as TranslationKey)}
              </button>
            );
          },
        )}
      </div>

      {/* Notifications List */}
      <div data-tour-target="notifications.list" className="flex flex-col gap-3">
        {filteredNotifications.length === 0 ? (
          <div
            data-testid="notifications-empty-state"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border p-12 text-center"
          >
            <Bell className="size-10 text-foreground-subtle" />
            <h3 className="font-heading text-base font-bold text-foreground">
              {t('notifications.emptyState')}
            </h3>
            <p className="text-xs text-foreground-soft max-w-sm">
              {t('notifications.emptyDescription')}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => (
            <Card
              key={notif.id}
              data-testid={`notification-item-${notif.id}`}
              className={`transition-colors ${
                notif.isRead
                  ? 'bg-surface opacity-85'
                  : 'border-primary/40 bg-surface shadow-xs'
              }`}
            >
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background border border-border">
                    {renderCategoryIcon(notif.category)}
                  </span>

                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-heading text-sm font-bold text-foreground">
                        {notif.title ||
                          (notif.titleKey
                            ? t(notif.titleKey as TranslationKey, notif.params)
                            : '') ||
                          'Notification'}
                      </h4>
                      {!notif.isRead && (
                        <span className="size-2 rounded-full bg-primary" />
                      )}
                      <span className="text-[10px] text-foreground-subtle">
                        {new Date(notif.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-foreground-soft">
                      {notif.message ||
                        (notif.descriptionKey
                          ? t(notif.descriptionKey as TranslationKey, notif.params)
                          : '')}
                    </p>


                    {notif.actionUrl && (
                      <div className="mt-2 flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => {
                            void markAsRead(notif.id);
                            navigate(notif.actionUrl!);
                          }}
                          leadingIcon={<ExternalLink className="size-3" />}
                        >
                          {notif.actionLabelKey
                            ? t(notif.actionLabelKey as TranslationKey)
                            : t('reminders.action.open')}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {!notif.isRead && (
                    <button
                      type="button"
                      data-testid={`mark-read-btn-${notif.id}`}
                      aria-label="Mark as read"
                      onClick={() => void markAsRead(notif.id)}
                      className="rounded-lg p-1.5 text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
                    >
                      <CheckCircle2 className="size-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid={`delete-notif-btn-${notif.id}`}
                    aria-label="Delete notification"
                    onClick={() => void deleteNotification(notif.id)}
                    className="rounded-lg p-1.5 text-foreground-subtle hover:bg-surface-hover hover:text-destructive"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Daily Digest Modal */}
      <DailyDigestModal
        digest={activeDailyDigest}
        open={isDailyDigestModalOpen}
        onClose={closeDailyDigestModal}
      />
    </PageContainer>
  );
}
