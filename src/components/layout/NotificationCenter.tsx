import {
  Bell,
  CheckCircle2,
  Clock,
  Flame,
  Megaphone,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils/cn';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { TranslationKey } from '@/i18n';
import type { NotificationItem } from '@/types/notification';

function interpolateParams(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatRelativeTime(iso: string, t: (key: TranslationKey) => string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) {
    return t('shell.notifications.justNow') || 'Just now';
  }
  if (minutes < 60) {
    const minText = t('shell.notifications.minutesAgo') || '{minutes}m ago';
    return minText.replace('{minutes}', String(minutes));
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const hrText = t('shell.notifications.hoursAgo') || '{hours}h ago';
    return hrText.replace('{hours}', String(hours));
  }
  return new Date(iso).toLocaleDateString();
}

function getCategoryIcon(item: NotificationItem) {
  if (item.category === 'admin_broadcast' || item.category === 'announcement') {
    return <Megaphone className="size-3.5 text-primary" />;
  }
  switch (item.category) {
    case 'revision_reminders':
      return <RotateCcw className="size-3.5 text-amber-500" />;
    case 'streaks_consistency':
      return <Flame className="size-3.5 text-orange-500" />;
    case 'xp_levels':
    case 'achievements_rewards':
      return <Sparkles className="size-3.5 text-emerald-500" />;
    case 'study_reminders':
    case 'timetable_updates':
      return <Clock className="size-3.5 text-blue-500" />;
    case 'practice_quizzes':
      return <CheckCircle2 className="size-3.5 text-purple-500" />;
    default:
      return <Bell className="size-3.5 text-foreground-soft" />;
  }
}

export function NotificationCenter() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const notifications = useNotificationStore((s) => s.notifications);
  const loadAll = useNotificationStore((s) => s.loadAll);
  const activeUserId = useAuthStore((s) => s.user?.id);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const clearAllNotifications = useNotificationStore((s) => s.clearAllNotifications);

  // Load existing notifications on mount without marking read
  useEffect(() => {
    void loadAll();
  }, [loadAll, activeUserId]);

  // Compute unread count strictly from actual unread items belonging to authenticated user
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  // Badge display formatting:
  // - 0: Hidden (null)
  // - 1-9: Exact number (1..9)
  // - > 9: '9+'
  const badgeDisplay = useMemo(() => {
    if (unreadCount <= 0) return null;
    if (unreadCount > 9) return '9+';
    return String(unreadCount);
  }, [unreadCount]);

  // Auto-mark notifications as read when explicitly opened by clicking the bell
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && unreadCount > 0) {
      void markAllAsRead();
    }
  };

  const handleNotificationClick = (item: NotificationItem) => {
    if (item.actionUrl && item.actionUrl.startsWith('/app/')) {
      setIsOpen(false);
      navigate(item.actionUrl);
    }
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    void clearAllNotifications();
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          data-tour="header-notifications"
          data-testid="navbar-notification-bell"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : t('shell.header.notifications') || 'Notifications'
          }
          className="relative text-foreground-soft hover:text-foreground"
        >
          <Bell aria-hidden="true" className="size-4" />
          {badgeDisplay !== null && (
            <span
              data-testid="navbar-notification-badge"
              className="absolute -right-0.5 -top-0.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white shadow-xs"
              aria-label={t('shell.notifications.unreadCount')?.replace('{count}', String(unreadCount)) || `${unreadCount} unread`}
            >
              {badgeDisplay}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 p-0 sm:w-96 shadow-lg border border-border bg-surface"
        data-testid="notification-panel"
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              {t('notifications.title') || 'Notifications'}
            </h2>
            {notifications.length > 0 && (
              <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[10px] font-medium text-foreground-muted">
                {notifications.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Link
              to="/app/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs font-medium text-primary hover:underline mr-1"
            >
              {t('shell.notifications.viewAll') || 'View all'}
            </Link>
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="xs"
                className="text-foreground-soft hover:text-danger"
                aria-label={t('shell.notifications.clearAll') || 'Clear all'}
                onClick={handleClearAll}
                title="Clear all"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
        <Separator />

        {/* Notification List */}
        {notifications.length === 0 ? (
          <div className="p-4" data-testid="notification-panel-empty">
            <EmptyState
              icon={<Bell className="size-6 text-foreground-muted" />}
              title={t('shell.notifications.empty') || 'No notifications'}
              description={
                t('shell.notifications.emptyDescription') ||
                'You are all caught up! Important updates will appear here.'
              }
              className="border-0 bg-transparent py-6"
            />
          </div>
        ) : (
          <ul
            className="max-h-80 overflow-y-auto divide-y divide-border/60"
            data-testid="notification-panel-list"
          >
            {notifications.slice(0, 20).map((item) => {
              // Resolve title and description from either direct string (admin broadcasts) or i18n key
              const rawTitle =
                item.title ||
                (item.titleKey ? interpolateParams(t(item.titleKey as TranslationKey) || item.titleKey, item.params) : '') ||
                'Notification';
              const rawMessage =
                item.message ||
                (item.descriptionKey ? interpolateParams(t(item.descriptionKey as TranslationKey) || item.descriptionKey, item.params) : '');

              const isClickable = Boolean(item.actionUrl && item.actionUrl.startsWith('/app/'));

              return (
                <li key={item.id}>
                  <div
                    onClick={() => handleNotificationClick(item)}
                    role={isClickable ? 'button' : undefined}
                    tabIndex={isClickable ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        handleNotificationClick(item);
                      }
                    }}
                    className={cn(
                      'flex items-start gap-2.5 px-4 py-3 transition-colors text-left w-full',
                      item.isRead ? 'bg-transparent' : 'bg-primary/5 dark:bg-primary/10',
                      isClickable && 'hover:bg-surface-hover cursor-pointer',
                    )}
                    data-testid={`notification-panel-item-${item.id}`}
                  >
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface-hover border border-border">
                      {getCategoryIcon(item)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-start justify-between gap-1.5">
                        <p
                          className={cn(
                            'text-xs font-semibold leading-tight text-foreground truncate',
                            !item.isRead && 'text-primary font-bold',
                          )}
                        >
                          {rawTitle}
                        </p>
                        {!item.isRead && (
                          <span
                            aria-hidden="true"
                            className="mt-1 size-1.5 shrink-0 rounded-full bg-primary"
                          />
                        )}
                      </div>
                      {rawMessage && (
                        <p className="text-xs leading-relaxed text-foreground-soft line-clamp-2">
                          {rawMessage}
                        </p>
                      )}
                      <div className="flex items-center gap-2 pt-0.5 text-[11px] text-foreground-muted">
                        <span>{formatRelativeTime(item.createdAt, t)}</span>
                        {item.senderAdminEmail && (
                          <span className="text-[10px] text-primary/80 font-medium">
                            • Admin ({item.senderAdminEmail.split('@')[0]})
                          </span>
                        )}
                        {item.actionUrl && (
                          <span className="text-[10px] text-primary underline underline-offset-2">
                            • View details
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
