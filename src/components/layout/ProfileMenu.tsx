import {
  ChevronDown,
  Cloud,
  GraduationCap,
  HardDrive,
  HelpCircle,
  LogIn,
  LogOut,
  Settings,
  Trophy,
  UserRound,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function ProfileMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onboardingDisplayName = useOnboardingStore((s) => s.profile.displayName);
  const personalization = useGamificationStore((s) => s.profile);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);

  const authUser = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const signOut = useAuthStore((s) => s.signOut);

  const isAuthenticated = authStatus === 'authenticated' && Boolean(authUser?.id);

  const displayName =
    personalization.displayName.trim() ||
    onboardingDisplayName.trim() ||
    authUser?.fullName?.trim() ||
    t('shell.profile.demoName');

  const emailLabel = isAuthenticated && authUser?.email
    ? authUser.email
    : t('shell.profile.demoEmail');

  async function handleSignOut() {
    await signOut();
    navigate(ROUTES.home);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          aria-label={t('shell.header.profile')}
        >
          <StudentAvatarRenderer config={personalization.avatar} size="xs" />
          <ChevronDown aria-hidden="true" className="size-3.5 text-foreground-soft hidden sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <div className="flex flex-col gap-0.5">
            <span className="normal-case text-sm font-semibold text-foreground">{displayName}</span>
            <span className="normal-case text-xs font-normal text-foreground-subtle">{emailLabel}</span>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex w-fit items-center rounded-full border border-primary/30 bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary normal-case">
                Lv. {levelSnapshot.currentLevel} • {levelSnapshot.rank.name}
              </span>
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 normal-case dark:bg-slate-800 dark:text-slate-300">
                {isAuthenticated ? (
                  <>
                    <Cloud className="size-2.5 text-emerald-500" />
                    Cloud Account
                  </>
                ) : (
                  <>
                    <HardDrive className="size-2.5 text-sky-500" />
                    Local Mode
                  </>
                )}
              </span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(ROUTES.gamification)}>
          <Trophy aria-hidden="true" />
          {t('nav.achievements')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(`${ROUTES.onboarding}?mode=edit`)}>
          <GraduationCap aria-hidden="true" />
          {t('onboarding.completedBanner.editProfile')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(ROUTES.profile)}>
          <UserRound aria-hidden="true" />
          {t('shell.profile.viewProfile')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(ROUTES.settings)}>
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
        <DropdownMenuItem variant="destructive" onSelect={() => void handleSignOut()}>
          <LogOut aria-hidden="true" />
          {t('shell.profile.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
