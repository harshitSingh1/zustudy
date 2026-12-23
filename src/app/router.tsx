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
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { FocusHistoryPage } from '@/features/focus/pages/FocusHistoryPage';
import { FocusPage } from '@/features/focus/pages/FocusPage';
import { AchievementsCollectionPage } from '@/features/gamification/pages/AchievementsCollectionPage';
import { AvatarStudioPage } from '@/features/gamification/pages/AvatarStudioPage';
import { BadgesShowcasePage } from '@/features/gamification/pages/BadgesShowcasePage';
import { RewardsVaultPage } from '@/features/gamification/pages/RewardsVaultPage';
import { SettingsPage } from '@/features/gamification/pages/SettingsPage';
import { StudentProfilePage } from '@/features/gamification/pages/StudentProfilePage';
import { LandingPage } from '@/features/landing/pages/LandingPage';
import { PrivacyPolicyPage, TermsOfServicePage } from '@/features/landing/pages/LegalPage';
import { MissionsPage } from '@/features/missions/pages/MissionsPage';
import { OnboardingPage } from '@/features/onboarding/pages/OnboardingPage';
import { StudyPlannerPage } from '@/features/planner/pages/StudyPlannerPage';
import { PracticeArenaPage } from '@/features/practice/pages/PracticeArenaPage';
import { PracticeSubjectDiscoveryPage } from '@/features/practice/pages/PracticeSubjectDiscoveryPage';
import { QuizResultsPage } from '@/features/practice/pages/QuizResultsPage';
import { QuizSessionPage } from '@/features/practice/pages/QuizSessionPage';
import { ProgressDashboardPage } from '@/features/progress/pages/ProgressDashboardPage';
import { AdminWorkspaceLayout } from '@/features/admin/components/AdminWorkspaceLayout';
import { RequireAdmin } from '@/components/auth/RequireAdmin';
import { AdminOverviewPage } from '@/features/admin/pages/AdminOverviewPage';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminUserDetailPage } from '@/features/admin/pages/AdminUserDetailPage';
import { AdminAuditLogsPage } from '@/features/admin/pages/AdminAuditLogsPage';
import { AdminNotificationsPage } from '@/features/admin/pages/AdminNotificationsPage';
import { AdminLeaguePage } from '@/features/admin/pages/AdminLeaguePage';
import { AdminCommercePage } from '@/features/admin/pages/AdminCommercePage';
import { MembershipPage } from '@/features/commerce/pages/MembershipPage';
import { WalletPage } from '@/features/commerce/pages/WalletPage';
import { RewardsShopPage } from '@/features/commerce/pages/RewardsShopPage';
import { QuestionBankDashboardPage } from '@/features/question-bank/pages/QuestionBankDashboardPage';

import { QuestionEditorPage } from '@/features/question-bank/pages/QuestionEditorPage';
import { QuestionImportPage } from '@/features/question-bank/pages/QuestionImportPage';
import { QuestionTaxonomyPage } from '@/features/question-bank/pages/QuestionTaxonomyPage';
import { RevisionCalendarPage } from '@/features/revision/pages/RevisionCalendarPage';
import { RevisionCentrePage } from '@/features/revision/pages/RevisionCentrePage';
import { RevisionQuestionDetailPage } from '@/features/revision/pages/RevisionQuestionDetailPage';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { ContactPage } from '@/features/help/pages/ContactPage';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { HelpCentrePage } from '@/features/help/pages/HelpCentrePage';
import { ProductTourPage } from '@/features/tour/pages/ProductTourPage';
import { NotificationCentrePage } from '@/features/notifications/pages/NotificationCentrePage';
import { NotificationSettingsPage } from '@/features/notifications/pages/NotificationSettingsPage';
import { TimetablePage } from '@/features/timetable/pages/TimetablePage';
import { CommunityHubPage } from '@/features/community/pages/CommunityHubPage';
import { StudyRoomWorkspacePage } from '@/features/community/pages/StudyRoomWorkspacePage';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { PageRedirect } from './PageRedirect';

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
  placeholder(ROUTES.about, 'page.about'),
  { path: ROUTES.help, element: <HelpCentrePage /> },
  { path: ROUTES.contact, element: <ContactPage /> },
];

const applicationRoutes: RouteObject[] = [
  { index: true, element: <Navigate to={ROUTES.subjects} replace /> },
  { path: ROUTES.dashboard, element: <DashboardPage /> },
  { path: '/app/timetable/*', element: <PageRedirect to={ROUTES.progress} keepSubpath /> },
  { path: '/app/practice/*', element: <PageRedirect to={ROUTES.league} keepSubpath /> },
  { path: '/app/gamification/achievements', element: <PageRedirect to={ROUTES.achievements} /> },
  { path: '/app/gamification/*', element: <PageRedirect to={ROUTES.achievements} keepSubpath /> },
  { path: ROUTES.progress, element: <TimetablePage /> },
  { path: ROUTES.timetableDay, element: <TimetablePage /> },
  { path: ROUTES.timetableWeek, element: <TimetablePage /> },
  { path: ROUTES.timetableMonth, element: <TimetablePage /> },
  { path: ROUTES.planner, element: <StudyPlannerPage /> },
  { path: ROUTES.subjects, element: <SubjectsPage /> },
  { path: ROUTES.subjectDetail, element: <SubjectWorkspacePage /> },
  { path: ROUTES.subjectPractice, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.subjectTopicPractice, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.subjectPracticeHistory, element: <Navigate to="/app/revision?tab=knockout" replace /> },
  { path: ROUTES.subjectPracticeSession, element: <QuizSessionPage /> },
  { path: ROUTES.subjectPracticeResults, element: <QuizResultsPage /> },
  { path: ROUTES.focus, element: <FocusPage /> },
  { path: ROUTES.focusHistory, element: <FocusHistoryPage /> },
  { path: '/app/goals', element: <Navigate to={ROUTES.dashboard} replace /> },
  { path: ROUTES.missions, element: <MissionsPage /> },
  { path: ROUTES.consistency, element: <PageRedirect to={ROUTES.iqArena} /> },
  {
    element: <RequireAdmin />,
    children: [{ element: <AdminWorkspaceLayout />, children: [
      { path: ROUTES.admin, element: <AdminOverviewPage /> },
      { path: ROUTES.adminUsers, element: <AdminUsersPage /> },
      { path: ROUTES.adminUserDetail, element: <AdminUserDetailPage /> },
      { path: ROUTES.adminAuditLogs, element: <AdminAuditLogsPage /> },
      { path: ROUTES.adminQuestionBank, element: <QuestionBankDashboardPage /> },
      { path: ROUTES.adminQuestionNew, element: <QuestionEditorPage /> },
      { path: ROUTES.adminQuestionEdit, element: <QuestionEditorPage /> },
      { path: ROUTES.adminQuestionImport, element: <QuestionImportPage /> },
      { path: ROUTES.adminQuestionReview, element: <Navigate to={ROUTES.adminQuestionBank} replace /> },
      { path: ROUTES.adminQuestionTaxonomy, element: <QuestionTaxonomyPage /> },
      { path: ROUTES.adminNotifications, element: <AdminNotificationsPage /> },
      { path: ROUTES.adminLeague, element: <AdminLeaguePage /> },
      { path: ROUTES.adminCommerce, element: <AdminCommercePage /> },
      { path: ROUTES.adminSupport, element: <AdminSupportPage /> },
    ] }],

  },
  { path: ROUTES.league, element: <PracticeArenaPage /> },
  { path: ROUTES.practiceSetup, element: <PageRedirect to={ROUTES.league} /> },
  { path: ROUTES.practiceHistory, element: <Navigate to="/app/revision?tab=knockout" replace /> },
  { path: ROUTES.practiceSubjectDiscovery, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.practiceTopicDiscovery, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.practiceSession, element: <QuizSessionPage /> },
  { path: ROUTES.practiceResults, element: <QuizResultsPage /> },
  { path: ROUTES.practiceSubject, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.practiceTopic, element: <PracticeSubjectDiscoveryPage /> },
  { path: ROUTES.quiz, element: <QuizSessionPage /> },
  { path: ROUTES.results, element: <QuizResultsPage /> },
  { path: ROUTES.revision, element: <RevisionCentrePage /> },
  { path: ROUTES.revisionNotebook, element: <RevisionCentrePage /> },
  { path: ROUTES.revisionSaved, element: <RevisionCentrePage /> },
  { path: ROUTES.revisionDue, element: <Navigate to="/app/revision?tab=notebook" replace /> },
  { path: ROUTES.revisionCalendar, element: <RevisionCalendarPage /> },
  { path: ROUTES.revisionInsights, element: <RevisionCentrePage /> },
  { path: ROUTES.revisionQuestionDetail, element: <RevisionQuestionDetailPage /> },
  { path: ROUTES.analytics, element: <PageRedirect to={ROUTES.progress} /> },
  { path: ROUTES.iqArena, element: <ProgressDashboardPage /> },
  { path: ROUTES.progressDaily, element: <PageRedirect to={ROUTES.progress} /> },
  { path: ROUTES.progressWeekly, element: <PageRedirect to={ROUTES.progress} /> },
  { path: ROUTES.progressMonthly, element: <PageRedirect to={ROUTES.progress} /> },
  { path: ROUTES.progressSubjects, element: <PageRedirect to={ROUTES.progress} /> },
  { path: ROUTES.progressReports, element: <PageRedirect to={ROUTES.progress} /> },
  { path: ROUTES.gamificationBadges, element: <BadgesShowcasePage /> },
  { path: ROUTES.gamificationRewards, element: <RewardsVaultPage /> },
  { path: ROUTES.gamificationAvatar, element: <AvatarStudioPage /> },
  { path: ROUTES.gamificationEnvironments, element: <PageRedirect to={ROUTES.achievements} /> },
  { path: ROUTES.achievements, element: <AchievementsCollectionPage /> },
  { path: ROUTES.profile, element: <StudentProfilePage /> },
  { path: ROUTES.membership, element: <MembershipPage /> },
  { path: ROUTES.wallet, element: <WalletPage /> },
  { path: ROUTES.rewardsShop, element: <RewardsShopPage /> },
  { path: ROUTES.settings, element: <SettingsPage /> },
  { path: ROUTES.settingsNotifications, element: <NotificationSettingsPage /> },
  { path: ROUTES.notifications, element: <NotificationCentrePage /> },
  { path: ROUTES.tour, element: <ProductTourPage /> },
  { path: ROUTES.appHelp, element: <HelpCentrePage /> },
  { path: ROUTES.appContact, element: <ContactPage /> },
  { path: ROUTES.community, element: <CommunityHubPage /> },
  { path: ROUTES.communityDiscover, element: <CommunityHubPage /> },
  { path: ROUTES.communityFriends, element: <CommunityHubPage /> },
  { path: ROUTES.communityFriendsRequests, element: <CommunityHubPage /> },
  { path: ROUTES.communityCircles, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.communityCircleCreate, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.communityCircleDetail, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.communityCircleMembers, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.communityRooms, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.communityRoomCreate, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.communityRoomDetail, element: <StudyRoomWorkspacePage /> },
  { path: ROUTES.communityInvitations, element: <CommunityHubPage /> },
  { path: ROUTES.communityNotifications, element: <CommunityHubPage /> },
  { path: ROUTES.communityReports, element: <CommunityHubPage /> },
  { path: ROUTES.groups, element: <Navigate to={ROUTES.community} replace /> },
  { path: ROUTES.focusRooms, element: <Navigate to={ROUTES.community} replace /> },
  { path: '*', element: <NotFoundPage /> },
];

export const appRoutes: RouteObject[] = [
  { path: ROUTES.home, element: <LandingPage /> },
  { path: ROUTES.features, element: <LandingPage /> },
  { path: ROUTES.howItWorks, element: <LandingPage /> },
  { path: ROUTES.privacy, element: <PrivacyPolicyPage /> },
  { path: ROUTES.terms, element: <TermsOfServicePage /> },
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
        path: '/admin',
        element: <Navigate to={ROUTES.admin} replace />,
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const appRouter = createBrowserRouter(appRoutes);

