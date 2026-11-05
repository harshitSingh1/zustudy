import type { ReactNode } from 'react';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { cn } from '@/lib/utils/cn';

interface AuthFormContainerProps {
  children: ReactNode;
  className?: string;
}

export function AuthFormContainer({ children, className }: AuthFormContainerProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-10 sm:px-10 lg:px-16', className)}>
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-end">
          <LanguageSelector />
        </div>
        <div className="flex flex-col gap-6">{children}</div>
      </div>
    </div>
  );
}
