import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export function RadioGroup({ className, ...rest }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root className={cn('grid gap-3', className)} {...rest} />;
}

export function RadioGroupItem({ className, ...rest }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(
        'peer aspect-square size-5 shrink-0 rounded-full border border-border-input bg-surface',
        'transition-colors duration-micro ease-standard hover:border-primary/70',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
        'data-[state=checked]:border-primary',
        'aria-invalid:border-danger',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      <RadioGroupPrimitive.Indicator className="relative flex size-full items-center justify-center after:size-2 after:rounded-full after:bg-primary after:content-['']" />
    </RadioGroupPrimitive.Item>
  );
}
