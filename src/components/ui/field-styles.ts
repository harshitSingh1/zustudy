import { cn } from '@/lib/utils/cn';

export const fieldClassName = cn(
  'w-full rounded-md border border-border-input bg-surface text-sm text-foreground',
  'placeholder:text-foreground-subtle',
  'transition-[border-color,box-shadow,background-color] duration-micro ease-standard',
  'hover:border-foreground-subtle/60 hover:bg-surface-elevated',
  'focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-invalid:border-danger aria-invalid:ring-danger/30',
);
