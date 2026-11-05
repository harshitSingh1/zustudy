import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface AuthPrototypeNoticeProps {
  children: ReactNode;
  className?: string;
}

export function AuthPrototypeNotice({ children, className }: AuthPrototypeNoticeProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm leading-6 text-foreground-soft',
        className,
      )}
    >
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
      <span>{children}</span>
    </div>
  );
}
