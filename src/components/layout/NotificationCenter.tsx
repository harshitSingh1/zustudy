import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils/cn';

interface AppNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string; // ISO
  read: boolean;
}

// Local sample notifications for development. Replace with real stored notifications later.
const sampleNotifications: AppNotification[] = [
  {
    id: 'n1',
    title: 'Welcome to Studyverse',
    description: 'Your study space is ready. Add your first subject to get started.',
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    read: false,
  },
  {
    id: 'n2',
    title: 'Streak milestone',
    description: 'You have maintained a 3-day study streak. Keep it going!',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    read: false,
  },
  {
    id: 'n3',
    title: 'Revision reminder',
    description: 'Physics: Motion in a plane is due for revision tomorrow.',
    timestamp: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    read: true,
  },
];

function formatRelativeTime(iso: string, t: (key: import('@/i18n').TranslationKey) => string): string {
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
  const notifications = useMemo(() => sampleNotifications, []);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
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
          {notifications.length > 0 && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="xs" className="text-foreground-soft" aria-label={t('shell.notifications.markAllRead')}>
                <CheckCheck aria-hidden="true" className="size-4" />
              </Button>
              <Button variant="ghost" size="xs" className="text-foreground-soft" aria-label={t('shell.notifications.clearAll')}>
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
          )}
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
