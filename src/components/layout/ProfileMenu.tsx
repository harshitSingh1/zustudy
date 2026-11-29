import {
  ChevronDown,
  GraduationCap,
  HelpCircle,
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
  Trophy,
  UserRound,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProfileCompletionAvatar } from '@/components/profile/ProfileCompletionAvatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  calculateAcademicProfileCompletion,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminStore } from '@/store/useAdminStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function ProfileMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const isAdmin = useAdminStore((s) => s.isAdmin);
  const onboardingProfile = useOnboardingStore((s) => s.profile);
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const personalization = useGamificationStore((s) => s.profile);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);

  const authUser = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const signOut = useAuthStore((s) => s.signOut);
  const isPro = useMembershipStore((s) => s.isHydrated && !s.isLoading && s.record.userId === authUser?.id && s.entitlements.isPro && !s.entitlements.isDevOverrideActive);

  const isAuthenticated =
    authStatus === 'authenticated' && Boolean(authUser?.id);

  const displayName = resolveStudentDisplayName({
    personalizationDisplayName: personalization.displayName,
    onboardingDisplayName: onboardingProfile.displayName,
    onboardingFullName: onboardingProfile.fullName,
    authFullName: authUser?.fullName,
    fallback: t('shell.profile.demoName'),
  });

  const emailLabel = isAuthenticated && authUser?.email ? authUser.email : '';

  const completionSummary = calculateAcademicProfileCompletion(
    onboardingProfile,
    completedSteps,
  );
  const completionPercent = completionSummary.percent;

  async function handleSignOut() {
    await signOut();
    navigate(ROUTES.home);
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-full p-0.5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          aria-label={t('shell.header.profile')}
          data-testid="header-profile-menu-trigger"
        >
          <ProfileCompletionAvatar
            config={personalization.avatar}
            completionPercent={completionPercent}
            size="xs"
            showProBadge={isPro}
          />
          <ChevronDown
            aria-hidden="true"
            className="hidden size-3.5 text-foreground-soft sm:block"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={12} className="w-72 max-w-[calc(100vw-24px)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto overscroll-contain">
        <DropdownMenuLabel className="p-3">
          <div className="flex flex-col gap-3">
            {/* 1. User avatar + circular progress ring + saved display name + 2. Email */}
            <div className="flex items-center gap-3">
              <ProfileCompletionAvatar
                config={personalization.avatar}
                completionPercent={completionPercent}
                size="sm"
                showProBadge={isPro}
              />
              <div className="min-w-0 flex-1">
                <p
                  data-testid="profile-menu-display-name"
                  className="truncate text-sm font-semibold normal-case text-foreground"
                >
                  {displayName}
                </p>
                {emailLabel && (
                  <p
                    data-testid="profile-menu-email"
                    className="truncate text-xs font-normal normal-case text-foreground-subtle"
                  >
                    {emailLabel}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex w-fit items-center rounded-full border border-primary/30 bg-primary/15 px-2 py-0.5 text-[11px] font-medium normal-case text-primary">
                    Lv. {levelSnapshot.currentLevel} · {levelSnapshot.rank.name}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Profile completion status */}
            <button
              type="button"
              onClick={() =>
                navigate(
                  completionSummary.isComplete
                    ? `${ROUTES.onboarding}?mode=edit`
                    : completionSummary.nextIncompleteStepId
                      ? `${ROUTES.onboarding}?step=${completionSummary.nextIncompleteStepId}`
                      : ROUTES.onboarding,
                )
              }
              data-testid="profile-menu-completion-status"
              className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium normal-case text-foreground-soft">
                  {t('shell.profile.completionStatus', {
                    percent: completionPercent,
                  })}
                </span>
                <span className="font-bold numeric-tabular normal-case text-primary">
                  {completionPercent}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </button>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {/* 4. View / Edit Profile & Academic Profile */}
        <DropdownMenuItem onSelect={() => navigate(ROUTES.profile)}>
          <UserRound aria-hidden="true" />
          {t('shell.profile.viewProfile')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
        >
          <GraduationCap aria-hidden="true" />
          {t('shell.profile.editAcademicProfile')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(ROUTES.gamification)}>
          <Trophy aria-hidden="true" />
          {t('nav.achievements')}
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem
            data-testid="profile-menu-admin-item"
            onSelect={() => navigate(ROUTES.admin)}
            className="font-medium text-primary hover:text-primary"
          >
            <ShieldCheck aria-hidden="true" className="text-primary" />
            {t('admin.title') || 'Admin Center'}
          </DropdownMenuItem>
        )}

        {/* 5. Settings (moved into Profile section) */}
        <DropdownMenuItem
          data-testid="profile-menu-settings-item"
          onSelect={() => navigate(ROUTES.settings)}
        >
          <Settings aria-hidden="true" />
          {t('shell.profile.settings')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(ROUTES.appHelp)}>
          <HelpCircle aria-hidden="true" />
          {t('shell.profile.help')}
        </DropdownMenuItem>

        {!isAuthenticated && (
          <DropdownMenuItem onSelect={() => navigate(ROUTES.login)}>
            <LogIn aria-hidden="true" />
            {t('auth.login.signIn')}
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        {/* 6. Sign Out */}
        <DropdownMenuItem
          variant="destructive"
          data-testid="profile-menu-signout-item"
          onSelect={() => void handleSignOut()}
        >
          <LogOut aria-hidden="true" />
          {t('shell.profile.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
