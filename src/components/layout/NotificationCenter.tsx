import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils/cn';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type { TranslationKey } from '@/i18n';

interface AppNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string; // ISO
  read: boolean;
}

const defaultWelcomeNotification: AppNotification = {
  id: 'welcome-n1',
  title: 'Welcome to ZUSTUDY',
  description:
    'Your study space is ready. Complete your profile or add your first subject to get started.',
  timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  read: false,
};

function interpolateParams(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatRelativeTime(iso: string, t: (key: TranslationKey) => string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) {
    return t('shell.notifications.justNow');
  }
  if (minutes < 60) {
    return t('shell.notifications.minutesAgo').replace('{minutes}', String(minutes));
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return t('shell.notifications.hoursAgo').replace('{hours}', String(hours));
  }
  return new Date(iso).toLocaleDateString();
}

export function NotificationCenter() {
  const { t } = useTranslation();
  const status = useConsistencyStore((s) => s.status);
  const storedNotifications = useConsistencyStore((s) => s.notifications);
  const loadConsistencyModule = useConsistencyStore((s) => s.loadConsistencyModule);
  const markAllNotificationsRead = useConsistencyStore(
    (s) => s.markAllNotificationsRead,
  );
  const clearAllNotifications = useConsistencyStore((s) => s.clearAllNotifications);

  const [welcomeCleared, setWelcomeCleared] = useState(false);
  const [welcomeRead, setWelcomeRead] = useState(false);

  useEffect(() => {
    if (status === 'idle') {
      void loadConsistencyModule();
    }
  }, [status, loadConsistencyModule]);

  const notifications = useMemo<AppNotification[]>(() => {
    const mapped = storedNotifications.map((item) => ({
      id: item.id,
      title: interpolateParams(
        t(item.titleKey as TranslationKey),
        item.params,
      ),
      description: interpolateParams(
        t(item.descriptionKey as TranslationKey),
        item.params,
      ),
      timestamp: item.timestamp,
      read: item.read,
    }));

    if (mapped.length > 0) {
      return mapped;
    }

    if (welcomeCleared) {
      return [];
    }

    return [{ ...defaultWelcomeNotification, read: welcomeRead }];
  }, [storedNotifications, t, welcomeCleared, welcomeRead]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setWelcomeRead(true);
    void markAllNotificationsRead();
  };

  const handleClearAll = () => {
    setWelcomeCleared(true);
    void clearAllNotifications();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          data-tour="header-notifications"
          aria-label={t('shell.header.notifications')}
          className="relative text-foreground-soft hover:text-foreground"
        >
          <Bell aria-hidden="true" className="size-4" />
          {unreadCount > 0 && (
            <span
              className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-background"
              aria-label={t('shell.notifications.unreadCount').replace('{count}', String(unreadCount))}
            >
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 sm:w-96">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">{t('shell.notifications.title')}</h2>
          <div className="flex items-center gap-1">
            <Link
              to="/app/notifications"
              className="text-xs font-medium text-primary hover:underline mr-1"
            >
              View all
            </Link>
              <Button
                variant="ghost"
                size="xs"
                className="text-foreground-soft"
                aria-label={t('shell.notifications.markAllRead')}
                onClick={handleMarkAllRead}
              >
                <CheckCheck aria-hidden="true" className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                className="text-foreground-soft"
                aria-label={t('shell.notifications.clearAll')}
                onClick={handleClearAll}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
        </div>
        <Separator />
        {notifications.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Bell className="size-6" />}
              title={t('shell.notifications.empty')}
              description={t('shell.notifications.emptyDescription')}
              className="border-0 bg-transparent py-6"
            />
          </div>
        ) : (
          <ul className="max-h-80 overflow-y-auto">
            {notifications.map((notification) => (
              <li key={notification.id}>
                <div
                  className={cn(
                    'flex flex-col gap-1 px-4 py-3 transition-colors',
                    notification.read ? 'bg-transparent' : 'bg-primary/8',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{notification.title}</p>
                    {!notification.read && (
                      <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </div>
                  <p className="text-xs leading-5 text-foreground-soft">{notification.description}</p>
                  <p className="text-xs text-foreground-subtle">{formatRelativeTime(notification.timestamp, t)}</p>
                </div>
                <Separator />
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
