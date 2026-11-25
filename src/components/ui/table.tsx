import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

interface TableProps extends HTMLAttributes<HTMLTableElement> {
  regionLabel: string;
}

export function Table({ regionLabel, className, children, ...rest }: TableProps) {
  return (
    <div
      role="region"
      aria-label={regionLabel}
      tabIndex={0}
      className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-border bg-surface shadow-card"
    >
      <table className={cn('w-full border-collapse text-left text-sm text-foreground', className)} {...rest}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('bg-surface-elevated', className)} {...rest} />;
}

export function TableBody({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-border', className)} {...rest} />;
}

export function TableRow({ className, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn('transition-colors duration-micro ease-standard hover:bg-surface-hover', className)}
      {...rest}
    />
  );
}

export function TableHead({ className, scope = 'col', ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope={scope}
      className={cn('whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-foreground-soft', className)}
      {...rest}
    />
  );
}

export function TableCell({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-4 py-3 align-middle text-foreground', className)} {...rest} />;
}
