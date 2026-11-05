import * as SwitchPrimitive from '@radix-ui/react-switch';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export function Switch({ className, ...rest }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-border-input bg-surface-hover p-0.5',
        'transition-colors duration-micro ease-standard',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      <SwitchPrimitive.Thumb className="block size-5 rounded-full bg-foreground shadow-card transition-transform duration-micro ease-standard data-[state=checked]:translate-x-5 data-[state=checked]:bg-background" />
    </SwitchPrimitive.Root>
  );
}
