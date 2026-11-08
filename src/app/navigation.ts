import {
  BookOpen,
  Brain,
  CalendarDays,
  ChartNoAxesCombined,
  Database,
  Flame,
  Gamepad2,
  House,
  ListChecks,
  Sparkles,
  Target,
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

export const primaryNavItems: NavItem[] = [
  { route: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: House, matchPrefix: '/app/dashboard' },
  { route: ROUTES.timetable, labelKey: 'nav.timetable', icon: CalendarDays, matchPrefix: '/app/timetable' },
  { route: ROUTES.subjects, labelKey: 'nav.subjects', icon: BookOpen, matchPrefix: '/app/subjects' },
  { route: ROUTES.practice, labelKey: 'nav.practice', icon: Gamepad2, matchPrefix: '/app/practice' },
  { route: ROUTES.progress, labelKey: 'nav.progress', icon: ChartNoAxesCombined, matchPrefix: '/app/progress' },
];

export const secondaryNavItems: NavItem[] = [
  { route: ROUTES.planner, labelKey: 'nav.planner', icon: Sparkles, matchPrefix: '/app/planner' },
  { route: ROUTES.goals, labelKey: 'nav.goals', icon: Target, matchPrefix: '/app/goals' },
  { route: ROUTES.missions, labelKey: 'nav.missions', icon: ListChecks, matchPrefix: '/app/missions' },
  { route: ROUTES.consistency, labelKey: 'nav.consistency', icon: Flame, matchPrefix: '/app/consistency' },
  { route: ROUTES.community, labelKey: 'nav.community', icon: Users, matchPrefix: '/app/community' },
  { route: ROUTES.adminQuestionBank, labelKey: 'nav.questionBank', icon: Database, matchPrefix: '/app/admin' },
  { route: ROUTES.revision, labelKey: 'nav.revision', icon: Brain, matchPrefix: '/app/revision' },
  { route: ROUTES.gamification, labelKey: 'nav.achievements', icon: Trophy, matchPrefix: '/app/gamification' },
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
  { route: ROUTES.progress, labelKey: 'nav.progress', icon: ChartNoAxesCombined, matchPrefix: '/app/progress' },
  { route: ROUTES.profile, labelKey: 'nav.profile', icon: UserRound, matchPrefix: '/app/profile' },
];

export const mobileMoreNavItems: NavItem[] = [
  { route: ROUTES.planner, labelKey: 'nav.planner', icon: Sparkles, matchPrefix: '/app/planner' },
  { route: ROUTES.goals, labelKey: 'nav.goals', icon: Target, matchPrefix: '/app/goals' },
  { route: ROUTES.missions, labelKey: 'nav.missions', icon: ListChecks, matchPrefix: '/app/missions' },
  { route: ROUTES.consistency, labelKey: 'nav.consistency', icon: Flame, matchPrefix: '/app/consistency' },
  { route: ROUTES.community, labelKey: 'nav.community', icon: Users, matchPrefix: '/app/community' },
  { route: ROUTES.adminQuestionBank, labelKey: 'nav.questionBank', icon: Database, matchPrefix: '/app/admin' },
  { route: ROUTES.subjects, labelKey: 'nav.subjects', icon: BookOpen, matchPrefix: '/app/subjects' },
  { route: ROUTES.revision, labelKey: 'nav.revision', icon: Brain, matchPrefix: '/app/revision' },
  { route: ROUTES.gamification, labelKey: 'nav.achievements', icon: Trophy, matchPrefix: '/app/gamification' },
  { route: ROUTES.settings, labelKey: 'nav.settings', icon: ChartNoAxesCombined, matchPrefix: '/app/settings' },
  { route: ROUTES.appHelp, labelKey: 'nav.help', icon: BookOpen, matchPrefix: '/app/help' },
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

