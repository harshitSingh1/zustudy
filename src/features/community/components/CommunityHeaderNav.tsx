import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Compass,
  DoorOpen,
  Flag,
  Mail,
  ShieldCheck,
  Users,
  UserPlus,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { useCommunityStore } from '../stores/useCommunityStore';

export const CommunityHeaderNav: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { incomingFriendRequests, circleInvitations } = useCommunityStore();

  const navTabs = [
    {
      path: ROUTES.community,
      label: t('community.tabs.hub'),
      icon: Users,
      exact: true,
    },
    {
      path: ROUTES.communityDiscover,
      label: t('community.tabs.discover'),
      icon: Compass,
      exact: false,
    },
    {
      path: ROUTES.communityFriends,
      label: t('community.tabs.friends'),
      icon: UserPlus,
      exact: false,
      badge: incomingFriendRequests.length,
    },
    {
      path: ROUTES.communityCircles,
      label: t('community.tabs.circles'),
      icon: ShieldCheck,
      exact: false,
    },
    {
      path: ROUTES.communityRooms,
      label: t('community.tabs.rooms'),
      icon: DoorOpen,
      exact: false,
    },
    {
      path: ROUTES.communityInvitations,
      label: t('community.tabs.invitations'),
      icon: Mail,
      exact: false,
      badge: circleInvitations.length,
    },
    {
      path: ROUTES.communityReports,
      label: t('community.tabs.reports'),
      icon: Flag,
      exact: false,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
      {navTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.exact
          ? location.pathname === tab.path
          : location.pathname.startsWith(tab.path);

        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              isActive
                ? 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
                : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
            {typeof tab.badge === 'number' && tab.badge > 0 && (
              <span className="ml-1 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-cyan-500/20 dark:text-cyan-300">
                {tab.badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
};
