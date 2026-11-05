import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface PageContainerProps {
  children: ReactNode;
  className?: string;
  /** Constrain content width for reading-heavy pages. */
  maxWidth?: 'default' | 'wide' | 'narrow';
}

const maxWidthClass = {
  narrow: 'max-w-3xl',
  default: 'max-w-6xl',
  wide: 'max-w-[90rem]',
} as const;

export function PageContainer({ children, className, maxWidth = 'default' }: PageContainerProps) {
  return (
    <div className={cn('mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8', maxWidthClass[maxWidth], className)}>
      {children}
    </div>
  );
}
