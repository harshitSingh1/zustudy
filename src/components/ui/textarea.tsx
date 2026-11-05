import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';
import { fieldClassName } from '@/components/ui/field-styles';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function Textarea({ invalid, className, ...rest }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(fieldClassName, 'min-h-24 resize-y px-3.5 py-2.5 leading-6', className)}
      {...rest}
    />
  );
}
