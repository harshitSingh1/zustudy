import type { InputHTMLAttributes, ReactNode } from 'react';
import { fieldClassName } from '@/components/ui/field-styles';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  label?: ReactNode;
}

export function Input({ invalid, label, className, ...rest }: InputProps) {
  const inputElement = (
    <input
      aria-invalid={invalid || undefined}
      className={cn(fieldClassName, 'h-11 px-3.5 sm:h-10', className)}
      {...rest}
    />
  );
  if (label !== undefined && label !== null) {
    return (
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-foreground-soft">
        <span>{label}</span>
        {inputElement}
      </label>
    );
  }
  return inputElement;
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
