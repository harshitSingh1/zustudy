import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils/cn';

export const buttonVariants = cva(
  [
    'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold',
    'transition-[background-color,color,border-color,box-shadow,transform,filter] duration-micro ease-standard',
    'active:scale-[0.98] motion-reduce:active:scale-100',
    'disabled:pointer-events-none disabled:opacity-50',
    'aria-disabled:pointer-events-none aria-disabled:opacity-50',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-card hover:bg-primary/90',
        gradient:
          'border border-primary/30 bg-gradient-brand text-white shadow-arcade hover:-translate-y-0.5 hover:brightness-105 hover:shadow-arcade-hover',
        secondary: 'border border-primary/60 bg-primary/10 text-primary hover:bg-primary/15',
        outline: 'border border-border-input bg-surface/60 text-foreground hover:border-border-strong hover:bg-surface-hover',
        ghost: 'bg-transparent text-foreground-soft hover:bg-surface-hover hover:text-foreground',
        destructive: 'border border-danger/60 bg-danger/10 text-danger hover:bg-danger/20',
        link: 'h-auto px-0 text-primary underline-offset-4 hover:underline active:scale-100',
        gaming: 'border border-secondary/60 bg-secondary/20 text-foreground shadow-glow-primary hover:bg-secondary/30',
        achievement: 'bg-achievement text-background shadow-glow-achievement hover:bg-achievement/90',
      },
      size: {
        compact: 'h-8 px-2.5 text-xs',
        xs: 'h-8 px-3 text-sm',
        sm: 'h-9 px-3.5 text-sm',
        md: 'h-10 px-4 text-sm',
        default: 'h-11 px-4 text-sm sm:h-10',
        lg: 'h-12 px-6 text-base',
        icon: 'size-11 p-0 sm:size-10',
        'icon-sm': 'size-8 p-0',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
      fullWidth: false,
    },
  },
);

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    ButtonVariantProps {
  ref?: Ref<HTMLButtonElement>;
  children?: ReactNode;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

export function Button({
  ref,
  variant,
  size,
  fullWidth,
  loading = false,
  leadingIcon,
  trailingIcon,
  children,
  className,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isInert = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isInert}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      {...rest}
    >
      {loading && <Spinner size="sm" className="absolute inset-0 m-auto" />}
      <span className={cn('inline-flex items-center gap-2', loading && 'invisible')}>
        {leadingIcon && <span aria-hidden="true" className="inline-flex shrink-0">{leadingIcon}</span>}
        {children}
        {trailingIcon && <span aria-hidden="true" className="inline-flex shrink-0">{trailingIcon}</span>}
      </span>
    </button>
  );
}
