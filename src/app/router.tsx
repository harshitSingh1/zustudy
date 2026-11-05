import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppLayout } from '@/app/layouts/AppLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AuthLayout } from '@/features/auth/layouts/AuthLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { SignupPage } from '@/features/auth/pages/SignupPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { VerifyEmailPage } from '@/features/auth/pages/VerifyEmailPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { ModulePlaceholder } from '@/components/common/ModulePlaceholder';
import { NotFoundPage } from '@/components/common/NotFoundPage';
import { RequireSession } from '@/features/auth/components/RequireSession';
import { LandingPage } from '@/features/landing/pages/LandingPage';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';

function placeholder(path: string, titleKey: TranslationKey): RouteObject {
  return { path, element: <ModulePlaceholder titleKey={titleKey} /> };
}

const authRoutes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.signup, element: <SignupPage /> },
      { path: ROUTES.forgotPassword, element: <ForgotPasswordPage /> },
      { path: ROUTES.verify, element: <VerifyEmailPage /> },
      { path: ROUTES.resetPassword, element: <ResetPasswordPage /> },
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
  placeholder(ROUTES.dashboard, 'nav.dashboard'),
  { path: ROUTES.timetable, element: <Navigate to={ROUTES.timetableDay} replace /> },
  placeholder(ROUTES.timetableDay, 'nav.timetable'),
  placeholder(ROUTES.timetableWeek, 'nav.timetable'),
  placeholder(ROUTES.timetableMonth, 'nav.timetable'),
  placeholder(ROUTES.subjects, 'nav.subjects'),
  placeholder(ROUTES.subjectDetail, 'nav.subjects'),
  placeholder(ROUTES.focus, 'nav.focus'),
  placeholder(ROUTES.practice, 'nav.practice'),
  placeholder(ROUTES.practiceSubject, 'nav.practice'),
  placeholder(ROUTES.practiceTopic, 'nav.practice'),
  placeholder(ROUTES.quiz, 'practice.quiz'),
  placeholder(ROUTES.results, 'practice.results'),
  placeholder(ROUTES.revision, 'nav.revision'),
  placeholder(ROUTES.analytics, 'nav.progress'),
  placeholder(ROUTES.achievements, 'nav.achievements'),
  placeholder(ROUTES.profile, 'nav.profile'),
  placeholder(ROUTES.settings, 'nav.settings'),
  placeholder(ROUTES.appHelp, 'nav.help'),
  placeholder(ROUTES.community, 'nav.community'),
  placeholder(ROUTES.groups, 'nav.groups'),
  placeholder(ROUTES.focusRooms, 'nav.focusRooms'),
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
      {
        element: <PublicLayout />,
        children: [placeholder(ROUTES.onboarding, 'onboarding.title')],
      },
      { path: ROUTES.app, element: <AppLayout />, children: applicationRoutes },
      placeholder(ROUTES.admin, 'nav.admin'),
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const appRouter = createBrowserRouter(appRoutes);
