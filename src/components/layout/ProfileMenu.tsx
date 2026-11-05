import { ChevronDown, HelpCircle, LogOut, Settings, UserRound } from 'lucide-react';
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ROUTES } from '@/lib/constants/routes';
import { getInitials } from '@/lib/utils/initials';

export function ProfileMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const demoName = t('shell.profile.demoName');
  const demoEmail = t('shell.profile.demoEmail');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          aria-label={t('shell.header.profile')}
        >
          <Avatar size="sm">
            <AvatarFallback>{getInitials(demoName)}</AvatarFallback>
          </Avatar>
          <ChevronDown aria-hidden="true" className="size-3.5 text-foreground-soft hidden sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <div className="flex flex-col gap-0.5">
            <span className="normal-case text-sm font-semibold text-foreground">{demoName}</span>
            <span className="normal-case text-xs font-normal text-foreground-subtle">{demoEmail}</span>
            <span className="mt-1 inline-flex w-fit items-center rounded-full border border-primary/30 bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary normal-case">
              {t('shell.profile.demoMode')}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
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
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => navigate(ROUTES.home)}>
          <LogOut aria-hidden="true" />
          {t('shell.profile.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
