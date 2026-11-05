import { AlertCircle } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export function FormDescription({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm leading-5 text-foreground-soft', className)} {...rest} />;
}

export function FormMessage({ className, children, id, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  if (!children) {
    return null;
  }

  return (
    <p
      id={id}
      aria-live="polite"
      className={cn('flex items-start gap-1.5 text-sm leading-5 text-danger', className)}
      {...rest}
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
