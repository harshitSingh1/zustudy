import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  /** Constrain content width for reading-heavy pages. */
  maxWidth?: 'default' | 'wide' | 'narrow' | 'full';
}

const maxWidthClass = {
  narrow: 'max-w-3xl',
  default: 'max-w-6xl',
  wide: 'max-w-[90rem]',
  full: 'max-w-[1720px]',
} as const;

export function PageContainer({
  children,
  className,
  maxWidth = 'default',
  ...rest
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8',
        maxWidthClass[maxWidth],
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
