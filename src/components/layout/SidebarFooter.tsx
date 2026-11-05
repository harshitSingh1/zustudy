import { useTranslation } from '@/hooks/useTranslation';
import { SidebarNavItem } from '@/components/layout/SidebarNavItem';
import { footerNavItems } from '@/app/navigation';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils/cn';

interface SidebarFooterProps {
  collapsed: boolean;
  className?: string;
}

export function SidebarFooter({ collapsed, className }: SidebarFooterProps) {
  const { t } = useTranslation();

  return (
    <div className={cn('flex flex-col gap-1', className)} aria-label={t('shell.sidebar.footerSection')}>
      <Separator className="mb-2" />
      {footerNavItems.map((item) => (
        <SidebarNavItem key={item.route} item={item} collapsed={collapsed} />
      ))}
    </div>
  );
}
