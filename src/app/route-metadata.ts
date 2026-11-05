import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';

export interface RouteMeta {
  path: string;
  titleKey: TranslationKey;
  descriptionKey?: TranslationKey;
  /** Breadcrumb segments from app root to this page. */
  breadcrumbKey?: TranslationKey;
}

export const routeMetadata: RouteMeta[] = [
  { path: ROUTES.dashboard, titleKey: 'nav.dashboard', descriptionKey: 'routeMeta.dashboard.description', breadcrumbKey: 'nav.dashboard' },
  { path: ROUTES.timetable, titleKey: 'nav.timetable', descriptionKey: 'routeMeta.timetable.description', breadcrumbKey: 'nav.timetable' },
  { path: ROUTES.timetableDay, titleKey: 'nav.timetable', breadcrumbKey: 'nav.timetable' },
  { path: ROUTES.timetableWeek, titleKey: 'nav.timetable', breadcrumbKey: 'nav.timetable' },
  { path: ROUTES.timetableMonth, titleKey: 'nav.timetable', breadcrumbKey: 'nav.timetable' },
  { path: ROUTES.subjects, titleKey: 'nav.subjects', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectDetail, titleKey: 'nav.subjects', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.focus, titleKey: 'nav.focus', breadcrumbKey: 'nav.focus' },
  { path: ROUTES.practice, titleKey: 'nav.practice', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceSubject, titleKey: 'nav.practice', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceTopic, titleKey: 'nav.practice', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.quiz, titleKey: 'practice.quiz', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.results, titleKey: 'practice.results', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.revision, titleKey: 'nav.revision', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.analytics, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.achievements, titleKey: 'nav.achievements', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.profile, titleKey: 'nav.profile', breadcrumbKey: 'nav.profile' },
  { path: ROUTES.settings, titleKey: 'nav.settings', breadcrumbKey: 'nav.settings' },
  { path: ROUTES.appHelp, titleKey: 'nav.help', breadcrumbKey: 'nav.help' },
  { path: ROUTES.community, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.groups, titleKey: 'nav.groups', breadcrumbKey: 'nav.groups' },
  { path: ROUTES.focusRooms, titleKey: 'nav.focusRooms', breadcrumbKey: 'nav.focusRooms' },
];

/**
 * Resolve route metadata for a given pathname.
 * Handles parameterized routes (e.g. `/app/subjects/:subjectId`) by matching
 * against the segment-count + static prefix.
 */
export function resolveRouteMeta(pathname: string): RouteMeta | null {
  // Try exact match first.
  const exact = routeMetadata.find((m) => m.path === pathname);
  if (exact) {
    return exact;
  }

  // Try parameterized match: compare segment counts and static prefix.
  const pathSegments = pathname.split('/').filter(Boolean);

  for (const meta of routeMetadata) {
    const metaSegments = meta.path.split('/').filter(Boolean);
    if (metaSegments.length !== pathSegments.length) {
      continue;
    }
    const isMatch = metaSegments.every((seg, i) => {
      if (seg.startsWith(':')) {
        return true;
      }
      return seg === pathSegments[i];
    });
    if (isMatch) {
      return meta;
    }
  }

  return null;
}
