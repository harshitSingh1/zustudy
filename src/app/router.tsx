import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppLayout } from '@/app/layouts/AppLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AuthLayout } from '@/features/auth/layouts/AuthLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { SignupPage } from '@/features/auth/pages/SignupPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { VerifyEmailPage } from '@/features/auth/pages/VerifyEmailPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { OAuthCallbackPage } from '@/features/auth/pages/OAuthCallbackPage';
import { ModulePlaceholder } from '@/components/common/ModulePlaceholder';
import { NotFoundPage } from '@/components/common/NotFoundPage';
import { GuestRoute } from '@/components/auth/GuestRoute';
import { RequireSession } from '@/features/auth/components/RequireSession';
import { ConsistencyPage } from '@/features/consistency/pages/ConsistencyPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { FocusHistoryPage } from '@/features/focus/pages/FocusHistoryPage';
import { FocusPage } from '@/features/focus/pages/FocusPage';
import { AchievementsCollectionPage } from '@/features/gamification/pages/AchievementsCollectionPage';
import { AvatarStudioPage } from '@/features/gamification/pages/AvatarStudioPage';
import { BadgesShowcasePage } from '@/features/gamification/pages/BadgesShowcasePage';
import { GamificationHubPage } from '@/features/gamification/pages/GamificationHubPage';
import { RewardsVaultPage } from '@/features/gamification/pages/RewardsVaultPage';
import { SettingsPage } from '@/features/gamification/pages/SettingsPage';
import { StudentProfilePage } from '@/features/gamification/pages/StudentProfilePage';
import { StudyEnvironmentsPage } from '@/features/gamification/pages/StudyEnvironmentsPage';
import { GoalsPage } from '@/features/goals/pages/GoalsPage';
import { LandingPage } from '@/features/landing/pages/LandingPage';
import { MissionsPage } from '@/features/missions/pages/MissionsPage';
import { OnboardingPage } from '@/features/onboarding/pages/OnboardingPage';
import { StudyPlannerPage } from '@/features/planner/pages/StudyPlannerPage';
import { PracticeArenaPage } from '@/features/practice/pages/PracticeArenaPage';
import { PracticeHistoryPage } from '@/features/practice/pages/PracticeHistoryPage';
import { PracticeSubjectDiscoveryPage } from '@/features/practice/pages/PracticeSubjectDiscoveryPage';
import { QuizResultsPage } from '@/features/practice/pages/QuizResultsPage';
import { QuizSessionPage } from '@/features/practice/pages/QuizSessionPage';
import { ProgressDashboardPage } from '@/features/progress/pages/ProgressDashboardPage';
import { QuestionBankDashboardPage } from '@/features/question-bank/pages/QuestionBankDashboardPage';
import { QuestionEditorPage } from '@/features/question-bank/pages/QuestionEditorPage';
import { QuestionImportPage } from '@/features/question-bank/pages/QuestionImportPage';
import { QuestionReviewQueuePage } from '@/features/question-bank/pages/QuestionReviewQueuePage';
import { QuestionTaxonomyPage } from '@/features/question-bank/pages/QuestionTaxonomyPage';
import { DueRevisionPage } from '@/features/revision/pages/DueRevisionPage';
import { MistakeNotebookPage } from '@/features/revision/pages/MistakeNotebookPage';
import { RevisionCalendarPage } from '@/features/revision/pages/RevisionCalendarPage';
import { RevisionCentrePage } from '@/features/revision/pages/RevisionCentrePage';
import { RevisionInsightsPage } from '@/features/revision/pages/RevisionInsightsPage';
import { RevisionQuestionDetailPage } from '@/features/revision/pages/RevisionQuestionDetailPage';
import { SavedQuestionsPage } from '@/features/revision/pages/SavedQuestionsPage';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { HelpCentrePage } from '@/features/help/pages/HelpCentrePage';
import { ProductTourPage } from '@/features/tour/pages/ProductTourPage';
import { NotificationCentrePage } from '@/features/notifications/pages/NotificationCentrePage';
import { NotificationSettingsPage } from '@/features/notifications/pages/NotificationSettingsPage';
import { TimetablePage } from '@/features/timetable/pages/TimetablePage';
import { CommunityHubPage } from '@/features/community/pages/CommunityHubPage';
import { StudyCirclesPage } from '@/features/community/pages/StudyCirclesPage';
import { StudyCircleDetailPage } from '@/features/community/pages/StudyCircleDetailPage';
import { StudyRoomsPage } from '@/features/community/pages/StudyRoomsPage';
import { StudyRoomWorkspacePage } from '@/features/community/pages/StudyRoomWorkspacePage';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';

function placeholder(path: string, titleKey: TranslationKey): RouteObject {
  return { path, element: <ModulePlaceholder titleKey={titleKey} /> };
}

const authRoutes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      {
        element: <GuestRoute />,
        children: [
          { path: ROUTES.login, element: <LoginPage /> },
          { path: ROUTES.signup, element: <SignupPage /> },
          { path: ROUTES.forgotPassword, element: <ForgotPasswordPage /> },
          { path: ROUTES.verify, element: <VerifyEmailPage /> },
        ],
      },
      {
        element: <GuestRoute allowAuthenticatedRecovery />,
        children: [
          { path: ROUTES.resetPassword, element: <ResetPasswordPage /> },
        ],
      },
      {
        path: ROUTES.authCallback,
        element: <OAuthCallbackPage />,
      },
    ],
  },
];

const publicRoutes: RouteObject[] = [
  placeholder(ROUTES.features, 'page.features'),
  placeholder(ROUTES.howItWorks, 'page.howItWorks'),
  placeholder(ROUTES.about, 'page.about'),
  placeholder(ROUTES.help, 'nav.help'),
];

const applicationRoutes: RouteObject[] = [
  { index: true, element: <Navigate to={ROUTES.dashboard} replace /> },
  { path: ROUTES.dashboard, element: <DashboardPage /> },
  { path: ROUTES.timetable, element: <TimetablePage /> },
  { path: ROUTES.timetableDay, element: <TimetablePage /> },
  { path: ROUTES.timetableWeek, element: <TimetablePage /> },
  { path: ROUTES.timetableMonth, element: <TimetablePage /> },
  { path: ROUTES.planner, element: <StudyPlannerPage /> },
  { path: ROUTES.subjects, element: <SubjectsPage /> },
  { path: ROUTES.subjectDetail, element: <SubjectWorkspacePage /> },
  { path: ROUTES.focus, element: <FocusPage /> },
  { path: ROUTES.focusHistory, element: <FocusHistoryPage /> },
  { path: ROUTES.goals, element: <GoalsPage /> },
  { path: ROUTES.missions, element: <MissionsPage /> },
  { path: ROUTES.consistency, element: <ConsistencyPage /> },
  { path: ROUTES.adminQuestionBank, element: <QuestionBankDashboardPage /> },
  { path: ROUTES.adminQuestionNew, element: <QuestionEditorPage /> },
  { path: ROUTES.adminQuestionEdit, element: <QuestionEditorPage /> },
  { path: ROUTES.adminQuestionImport, element: <QuestionImportPage /> },
  { path: ROUTES.adminQuestionReview, element: <QuestionReviewQueuePage /> },
  { path: ROUTES.adminQuestionTaxonomy, element: <QuestionTaxonomyPage /> },
  { path: ROUTES.practice, element: <PracticeArenaPage /> },
  { path: ROUTES.practiceSetup, element: <PracticeArenaPage /> },
  { path: ROUTES.practiceHistory, element: <PracticeHistoryPage /> },
  { path: ROUTES.practiceSubjectDiscovery, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.practiceTopicDiscovery, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.practiceSession, element: <QuizSessionPage /> },
  { path: ROUTES.practiceResults, element: <QuizResultsPage /> },
  { path: ROUTES.practiceSubject, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.practiceTopic, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.quiz, element: <QuizSessionPage /> },
  { path: ROUTES.results, element: <QuizResultsPage /> },
  { path: ROUTES.revision, element: <RevisionCentrePage /> },
  { path: ROUTES.revisionNotebook, element: <MistakeNotebookPage /> },
  { path: ROUTES.revisionSaved, element: <SavedQuestionsPage /> },
  { path: ROUTES.revisionDue, element: <DueRevisionPage /> },
  { path: ROUTES.revisionCalendar, element: <RevisionCalendarPage /> },
  { path: ROUTES.revisionInsights, element: <RevisionInsightsPage /> },
  { path: ROUTES.revisionQuestionDetail, element: <RevisionQuestionDetailPage /> },
  { path: ROUTES.analytics, element: <ProgressDashboardPage /> },
  { path: ROUTES.progress, element: <ProgressDashboardPage /> },
  { path: ROUTES.progressDaily, element: <ProgressDashboardPage /> },
  { path: ROUTES.progressWeekly, element: <ProgressDashboardPage /> },
  { path: ROUTES.progressMonthly, element: <ProgressDashboardPage /> },
  { path: ROUTES.progressSubjects, element: <ProgressDashboardPage /> },
  { path: ROUTES.progressReports, element: <ProgressDashboardPage /> },
  { path: ROUTES.gamification, element: <GamificationHubPage /> },
  { path: ROUTES.gamificationAchievements, element: <AchievementsCollectionPage /> },
  { path: ROUTES.gamificationBadges, element: <BadgesShowcasePage /> },
  { path: ROUTES.gamificationRewards, element: <RewardsVaultPage /> },
  { path: ROUTES.gamificationAvatar, element: <AvatarStudioPage /> },
  { path: ROUTES.gamificationEnvironments, element: <StudyEnvironmentsPage /> },
  { path: ROUTES.achievements, element: <GamificationHubPage /> },
  { path: ROUTES.profile, element: <StudentProfilePage /> },
  { path: ROUTES.settings, element: <SettingsPage /> },
  { path: ROUTES.settingsNotifications, element: <NotificationSettingsPage /> },
  { path: ROUTES.notifications, element: <NotificationCentrePage /> },
  { path: ROUTES.tour, element: <ProductTourPage /> },
  { path: ROUTES.appHelp, element: <HelpCentrePage /> },
  { path: ROUTES.community, element: <CommunityHubPage /> },
  { path: ROUTES.communityDiscover, element: <CommunityHubPage /> },
  { path: ROUTES.communityFriends, element: <CommunityHubPage /> },
  { path: ROUTES.communityFriendsRequests, element: <CommunityHubPage /> },
  { path: ROUTES.communityCircles, element: <StudyCirclesPage /> },
  { path: ROUTES.communityCircleCreate, element: <StudyCirclesPage /> },
  { path: ROUTES.communityCircleDetail, element: <StudyCircleDetailPage /> },
  { path: ROUTES.communityCircleMembers, element: <StudyCircleDetailPage /> },
  { path: ROUTES.communityRooms, element: <StudyRoomsPage /> },
  { path: ROUTES.communityRoomCreate, element: <StudyRoomsPage /> },
  { path: ROUTES.communityRoomDetail, element: <StudyRoomWorkspacePage /> },
  { path: ROUTES.communityInvitations, element: <CommunityHubPage /> },
  { path: ROUTES.communityNotifications, element: <CommunityHubPage /> },
  { path: ROUTES.communityReports, element: <CommunityHubPage /> },
  { path: ROUTES.groups, element: <StudyCirclesPage /> },
  { path: ROUTES.focusRooms, element: <StudyRoomsPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const appRoutes: RouteObject[] = [
  { path: ROUTES.home, element: <LandingPage /> },
  ...authRoutes,
  {
    element: <PublicLayout />,
    children: publicRoutes,
  },
  {
    element: <RequireSession />,
    children: [
      { path: ROUTES.onboarding, element: <OnboardingPage /> },
      { path: ROUTES.app, element: <AppLayout />, children: applicationRoutes },
      {
        path: ROUTES.admin,
        element: <Navigate to={ROUTES.adminQuestionBank} replace />,
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const appRouter = createBrowserRouter(appRoutes);

