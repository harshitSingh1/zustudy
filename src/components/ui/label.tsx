import type { LabelHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export function Label({ className, ...rest }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        'text-sm font-semibold leading-5 text-foreground peer-disabled:opacity-50',
        className,
      )}
      {...rest}
    />
  );
}
