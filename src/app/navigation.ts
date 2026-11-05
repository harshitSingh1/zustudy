import {
  BookOpen,
  Brain,
  CalendarDays,
  ChartNoAxesCombined,
  Gamepad2,
  House,
  Trophy,
  UserRound,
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

export const primaryNavItems: NavItem[] = [
  { route: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: House, matchPrefix: '/app/dashboard' },
  { route: ROUTES.timetable, labelKey: 'nav.timetable', icon: CalendarDays, matchPrefix: '/app/timetable' },
  { route: ROUTES.subjects, labelKey: 'nav.subjects', icon: BookOpen, matchPrefix: '/app/subjects' },
  { route: ROUTES.practice, labelKey: 'nav.practice', icon: Gamepad2, matchPrefix: '/app/practice' },
  { route: ROUTES.analytics, labelKey: 'nav.progress', icon: ChartNoAxesCombined, matchPrefix: '/app/analytics' },
];

export const secondaryNavItems: NavItem[] = [
  { route: ROUTES.revision, labelKey: 'nav.revision', icon: Brain, matchPrefix: '/app/revision' },
  { route: ROUTES.achievements, labelKey: 'nav.achievements', icon: Trophy, matchPrefix: '/app/achievements' },
  { route: ROUTES.profile, labelKey: 'nav.profile', icon: UserRound, matchPrefix: '/app/profile' },
];

export const footerNavItems: NavItem[] = [
  { route: ROUTES.settings, labelKey: 'nav.settings', icon: ChartNoAxesCombined, matchPrefix: '/app/settings' },
  { route: ROUTES.appHelp, labelKey: 'nav.help', icon: BookOpen, matchPrefix: '/app/help' },
];

export const mobileBottomNavItems: NavItem[] = [
  { route: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: House, matchPrefix: '/app/dashboard' },
  { route: ROUTES.timetable, labelKey: 'nav.timetable', icon: CalendarDays, matchPrefix: '/app/timetable' },
  { route: ROUTES.practice, labelKey: 'nav.practice', icon: Gamepad2, matchPrefix: '/app/practice' },
  { route: ROUTES.analytics, labelKey: 'nav.progress', icon: ChartNoAxesCombined, matchPrefix: '/app/analytics' },
  { route: ROUTES.profile, labelKey: 'nav.profile', icon: UserRound, matchPrefix: '/app/profile' },
];

export const mobileMoreNavItems: NavItem[] = [
  { route: ROUTES.subjects, labelKey: 'nav.subjects', icon: BookOpen, matchPrefix: '/app/subjects' },
  { route: ROUTES.revision, labelKey: 'nav.revision', icon: Brain, matchPrefix: '/app/revision' },
  { route: ROUTES.achievements, labelKey: 'nav.achievements', icon: Trophy, matchPrefix: '/app/achievements' },
  { route: ROUTES.settings, labelKey: 'nav.settings', icon: ChartNoAxesCombined, matchPrefix: '/app/settings' },
  { route: ROUTES.appHelp, labelKey: 'nav.help', icon: BookOpen, matchPrefix: '/app/help' },
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.route) {
    return true;
  }
  return pathname.startsWith(item.matchPrefix + '/') || pathname === item.matchPrefix;
}
