import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CircleCheckBig,
  CircleHelp,
  LayoutDashboard,
  ListChecks,
  Repeat,
  ShieldCheck,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';

export interface NavItem {
  route: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  /** Pattern prefix used for active-state matching: `/app/timetable` matches `/app/timetable/week`. */
  matchPrefix: string;
}

export const adminNavItem: NavItem = {
  route: ROUTES.admin,
  labelKey: 'nav.admin',
  icon: ShieldCheck,
  matchPrefix: '/app/admin',
};

export const primaryNavItems: NavItem[] = [
  { route: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: LayoutDashboard, matchPrefix: '/app/dashboard' },
  { route: ROUTES.timetable, labelKey: 'nav.timetable', icon: CalendarDays, matchPrefix: '/app/timetable' },
  { route: ROUTES.subjects, labelKey: 'nav.subjects', icon: BookOpen, matchPrefix: '/app/subjects' },
  { route: ROUTES.practice, labelKey: 'nav.practice', icon: CircleCheckBig, matchPrefix: '/app/practice' },
  { route: ROUTES.progress, labelKey: 'nav.progress', icon: BarChart3, matchPrefix: '/app/progress' },
];

export const secondaryNavItems: NavItem[] = [
  { route: ROUTES.planner, labelKey: 'nav.planner', icon: CalendarCheck, matchPrefix: '/app/planner' },
  { route: ROUTES.missions, labelKey: 'nav.missions', icon: ListChecks, matchPrefix: '/app/missions' },
  { route: ROUTES.community, labelKey: 'nav.community', icon: Users, matchPrefix: '/app/community' },
  { route: ROUTES.revision, labelKey: 'nav.revision', icon: Repeat, matchPrefix: '/app/revision' },
  { route: ROUTES.gamification, labelKey: 'nav.achievements', icon: Trophy, matchPrefix: '/app/gamification' },
  { route: ROUTES.profile, labelKey: 'nav.profile', icon: UserRound, matchPrefix: '/app/profile' },
];

export const footerNavItems: NavItem[] = [
  { route: ROUTES.appHelp, labelKey: 'nav.help', icon: CircleHelp, matchPrefix: '/app/help' },
];

export const mobileBottomNavItems: NavItem[] = [
  { route: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: LayoutDashboard, matchPrefix: '/app/dashboard' },
  { route: ROUTES.timetable, labelKey: 'nav.timetable', icon: CalendarDays, matchPrefix: '/app/timetable' },
  { route: ROUTES.practice, labelKey: 'nav.practice', icon: CircleCheckBig, matchPrefix: '/app/practice' },
  { route: ROUTES.progress, labelKey: 'nav.progress', icon: BarChart3, matchPrefix: '/app/progress' },
  { route: ROUTES.profile, labelKey: 'nav.profile', icon: UserRound, matchPrefix: '/app/profile' },
];

export const mobileMoreNavItems: NavItem[] = [
  ...primaryNavItems,
  ...secondaryNavItems,
  ...footerNavItems,
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.route) {
    return true;
  }
  if (
    item.labelKey === 'nav.progress' &&
    (pathname === '/app/analytics' || pathname.startsWith('/app/analytics/'))
  ) {
    return true;
  }
  if (
    item.labelKey === 'nav.practice' &&
    (pathname.startsWith('/app/quiz/') || pathname.startsWith('/app/results/'))
  ) {
    return true;
  }
  if (
    item.labelKey === 'nav.achievements' &&
    (pathname === '/app/achievements' || pathname.startsWith('/app/gamification'))
  ) {
    return true;
  }
  return pathname.startsWith(item.matchPrefix + '/') || pathname === item.matchPrefix;
}
