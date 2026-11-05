import type { InputHTMLAttributes, ReactNode } from 'react';
import { fieldClassName } from '@/components/ui/field-styles';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function Input({ invalid, className, ...rest }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(fieldClassName, 'h-11 px-3.5 sm:h-10', className)}
      {...rest}
    />
  );
}

export interface InputGroupProps extends InputProps {
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
  wrapperClassName?: string;
}

export function InputGroup({ leadingIcon, trailing, wrapperClassName, className, ...inputProps }: InputGroupProps) {
  return (
    <div className={cn('relative flex w-full items-center', wrapperClassName)}>
      {leadingIcon && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 inline-flex text-foreground-subtle"
        >
          {leadingIcon}
        </span>
      )}
      <Input
        className={cn(leadingIcon && 'pl-10', trailing && 'pr-11', className)}
        {...inputProps}
      />
      {trailing && <div className="absolute right-1.5 inline-flex items-center">{trailing}</div>}
    </div>
  );
}
