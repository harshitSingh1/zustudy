import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

const cardVariants = cva('rounded-2xl border text-foreground', {
  variants: {
    variant: {
      default: 'border-border bg-surface shadow-card',
      elevated: 'border-border bg-surface-elevated shadow-floating',
      interactive:
        'border-border bg-surface shadow-card transition-[background-color,border-color,box-shadow,transform] duration-standard ease-standard hover:-translate-y-0.5 hover:border-border-strong hover:bg-surface-hover hover:shadow-card-hover motion-reduce:hover:translate-y-0',
      highlighted: 'border-primary/40 bg-surface shadow-card ring-1 ring-primary/20',
      statistic: 'border-border bg-surface shadow-card',
      progress: 'border-primary/30 bg-surface shadow-card',
      reward: 'border-achievement/45 bg-surface shadow-glow-achievement',
      arcade:
        'border-border-arcade bg-surface shadow-arcade transition-[transform,box-shadow,border-color] duration-standard ease-standard hover:-translate-y-0.5 hover:shadow-arcade-hover motion-reduce:hover:translate-y-0',
      empty: 'border-dashed border-border-strong bg-surface/60',
      glass: 'border-border bg-surface/85 shadow-card backdrop-blur-md',
      achievement: 'border-achievement/40 bg-achievement/5 shadow-glow-achievement',
      minimal: 'border-transparent bg-transparent',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface CardProps extends HTMLAttributes<HTMLElement>, VariantProps<typeof cardVariants> {
  as?: 'div' | 'article' | 'section' | 'li';
}

export function Card({ as: Element = 'div', variant, className, ...rest }: CardProps) {
  return <Element className={cn(cardVariants({ variant }), className)} {...rest} />;
}

export function CardHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1.5 p-5 pb-0 sm:p-6 sm:pb-0', className)} {...rest} />;
}

export function CardTitle({ className, children, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('heading-card', className)} {...rest}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-foreground-soft', className)} {...rest} />;
}

export function CardContent({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 sm:p-6', className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-wrap items-center gap-3 p-5 pt-0 sm:p-6 sm:pt-0', className)}
      {...rest}
    />
  );
}
