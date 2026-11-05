import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { User } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

const sizeClass = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-lg',
  xl: 'size-20 text-2xl',
} as const;

export type AvatarSize = keyof typeof sizeClass;

export function Avatar({ size = 'md', className, ...rest }: ComponentProps<typeof AvatarPrimitive.Root> & { size?: AvatarSize }) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative inline-flex shrink-0 overflow-hidden rounded-full border border-border-strong bg-surface-hover align-middle',
        sizeClass[size],
        className,
      )}
      {...rest}
    />
  );
}

export function AvatarImage({ className, alt = '', ...rest }: ComponentProps<typeof AvatarPrimitive.Image>) {
  return <AvatarPrimitive.Image alt={alt} className={cn('aspect-square size-full object-cover', className)} {...rest} />;
}

export function AvatarFallback({ className, children, ...rest }: ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      className={cn(
        'flex size-full items-center justify-center bg-surface-hover font-semibold text-foreground ring-1 ring-inset ring-primary/30',
        className,
      )}
      {...rest}
    >
      {children ?? <User aria-hidden="true" className="size-[45%]" />}
    </AvatarPrimitive.Fallback>
  );
}

interface AvatarGroupProps {
  children: ReactNode;
  max?: number;
  size?: AvatarSize;
  className?: string;
}

export function AvatarGroup({ children, max, size = 'md', className }: AvatarGroupProps) {
  const items = Array.isArray(children) ? children : [children];
  const visible = max === undefined ? items : items.slice(0, max);
  const hiddenCount = items.length - visible.length;

  return (
    <div className={cn('flex items-center -space-x-2', className)}>
      {visible.map((child, index) => (
        <span key={index} className="rounded-full ring-2 ring-background">
          {child}
        </span>
      ))}
      {hiddenCount > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-surface-elevated font-semibold text-foreground-soft ring-2 ring-background',
            sizeClass[size],
          )}
        >
          +{hiddenCount}
        </span>
      )}
    </div>
  );
}
