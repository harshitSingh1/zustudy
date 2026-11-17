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
  { path: ROUTES.planner, titleKey: 'nav.planner', descriptionKey: 'routeMeta.planner.description', breadcrumbKey: 'nav.planner' },
  { path: ROUTES.subjects, titleKey: 'nav.subjects', descriptionKey: 'routeMeta.subjects.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectDetail, titleKey: 'nav.subjects', descriptionKey: 'routeMeta.subjects.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectPractice, titleKey: 'nav.subjects', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectTopicPractice, titleKey: 'nav.subjects', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectPracticeHistory, titleKey: 'practice.history.title', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectPracticeSession, titleKey: 'practice.quiz', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.subjectPracticeResults, titleKey: 'practice.results', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.subjects' },
  { path: ROUTES.focus, titleKey: 'nav.focus', descriptionKey: 'routeMeta.focus.description', breadcrumbKey: 'nav.focus' },
  { path: ROUTES.focusHistory, titleKey: 'focus.nav.history', descriptionKey: 'routeMeta.focus.description', breadcrumbKey: 'focus.nav.history' },
  { path: ROUTES.missions, titleKey: 'nav.missions', descriptionKey: 'routeMeta.missions.description', breadcrumbKey: 'nav.missions' },
  { path: ROUTES.practice, titleKey: 'nav.practice', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceSetup, titleKey: 'practice.setup.title', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceHistory, titleKey: 'practice.history.title', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceSubjectDiscovery, titleKey: 'nav.practice', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceTopicDiscovery, titleKey: 'nav.practice', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceSession, titleKey: 'practice.quiz', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceResults, titleKey: 'practice.results', descriptionKey: 'routeMeta.practice.description', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceSubject, titleKey: 'nav.practice', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.practiceTopic, titleKey: 'nav.practice', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.quiz, titleKey: 'practice.quiz', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.results, titleKey: 'practice.results', breadcrumbKey: 'nav.practice' },
  { path: ROUTES.revision, titleKey: 'revision.title', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.revisionNotebook, titleKey: 'revision.nav.notebook', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.revisionSaved, titleKey: 'revision.nav.saved', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.revisionDue, titleKey: 'revision.nav.due', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.revisionCalendar, titleKey: 'revision.nav.calendar', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.revisionInsights, titleKey: 'revision.nav.insights', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.revisionQuestionDetail, titleKey: 'revision.nav.notebook', descriptionKey: 'revision.subtitle', breadcrumbKey: 'nav.revision' },
  { path: ROUTES.analytics, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.progress, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.progressDaily, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.progressWeekly, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.progressMonthly, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.progressSubjects, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.progressReports, titleKey: 'nav.progress', descriptionKey: 'routeMeta.analytics.description', breadcrumbKey: 'nav.progress' },
  { path: ROUTES.gamification, titleKey: 'gamification.hub.title', descriptionKey: 'gamification.hub.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.gamificationAchievements, titleKey: 'gamification.achievements.title', descriptionKey: 'gamification.achievements.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.gamificationBadges, titleKey: 'gamification.badges.title', descriptionKey: 'gamification.badges.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.gamificationRewards, titleKey: 'gamification.rewards.title', descriptionKey: 'gamification.rewards.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.gamificationAvatar, titleKey: 'gamification.avatar.title', descriptionKey: 'gamification.avatar.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.gamificationEnvironments, titleKey: 'gamification.nav.environments', descriptionKey: 'gamification.hub.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.achievements, titleKey: 'gamification.hub.title', descriptionKey: 'gamification.hub.subtitle', breadcrumbKey: 'nav.achievements' },
  { path: ROUTES.profile, titleKey: 'gamification.profile.title', descriptionKey: 'gamification.profile.subtitle', breadcrumbKey: 'nav.profile' },
  { path: ROUTES.settings, titleKey: 'gamification.settings.title', descriptionKey: 'gamification.settings.subtitle', breadcrumbKey: 'nav.settings' },
  { path: ROUTES.appHelp, titleKey: 'nav.help', breadcrumbKey: 'nav.help' },
  { path: ROUTES.community, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityDiscover, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityFriends, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityFriendsRequests, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityCircles, titleKey: 'nav.groups', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityCircleCreate, titleKey: 'nav.groups', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityCircleDetail, titleKey: 'nav.groups', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityCircleMembers, titleKey: 'nav.groups', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityRooms, titleKey: 'nav.focusRooms', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityRoomCreate, titleKey: 'nav.focusRooms', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityRoomDetail, titleKey: 'nav.focusRooms', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityInvitations, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityNotifications, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.communityReports, titleKey: 'nav.community', breadcrumbKey: 'nav.community' },
  { path: ROUTES.groups, titleKey: 'nav.groups', breadcrumbKey: 'nav.groups' },
  { path: ROUTES.focusRooms, titleKey: 'nav.focusRooms', breadcrumbKey: 'nav.focusRooms' },
  { path: ROUTES.adminQuestionBank, titleKey: 'nav.questionBank', descriptionKey: 'routeMeta.questionBank.description', breadcrumbKey: 'nav.questionBank' },
  { path: ROUTES.adminQuestionNew, titleKey: 'questionBank.tabs.create', descriptionKey: 'routeMeta.questionEditor.description', breadcrumbKey: 'nav.questionBank' },
  { path: ROUTES.adminQuestionEdit, titleKey: 'questionBank.editor.editTitle', descriptionKey: 'routeMeta.questionEditor.description', breadcrumbKey: 'nav.questionBank' },
  { path: ROUTES.adminQuestionImport, titleKey: 'questionBank.tabs.import', descriptionKey: 'routeMeta.questionImport.description', breadcrumbKey: 'nav.questionBank' },
  { path: ROUTES.adminQuestionReview, titleKey: 'questionBank.tabs.review', descriptionKey: 'routeMeta.questionReview.description', breadcrumbKey: 'nav.questionBank' },
  { path: ROUTES.adminQuestionTaxonomy, titleKey: 'questionBank.tabs.taxonomy', descriptionKey: 'routeMeta.questionTaxonomy.description', breadcrumbKey: 'nav.questionBank' },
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
