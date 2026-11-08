import { useRef, useState, type KeyboardEvent, type ClipboardEvent } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';

interface OTPInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}

export function OTPInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  invalid = false,
  className,
}: OTPInputProps) {
  const { t } = useTranslation();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  function handleChange(index: number, inputValue: string) {
    const digitsOnly = inputValue.replace(/\D/g, '');
    if (digitsOnly.length > 1) {
      // Autofill or multi-character insertion (e.g. mobile browser one-time-code autofill)
      const chars = Array.from({ length }, (_, i) => value[i] ?? '');
      for (let i = 0; i < digitsOnly.length && index + i < length; i++) {
        chars[index + i] = digitsOnly[i];
      }
      const next = chars.join('').slice(0, length);
      onChange(next);
      const nextFocus = Math.min(index + digitsOnly.length, length - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const digit = digitsOnly.slice(0, 1);
    const chars = Array.from({ length }, (_, i) => value[i] ?? '');
    chars[index] = digit;
    const next = chars.join('').slice(0, length);
    onChange(next);

    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
      event.preventDefault();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      event.preventDefault();
    }
    if (event.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      event.preventDefault();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (pasted) {
      onChange(pasted);
      const lastIndex = Math.min(pasted.length, length - 1);
      inputRefs.current[lastIndex]?.focus();
    }
  }

  return (
    <div
      className={cn('flex gap-2 sm:gap-3', className)}
      role="group"
      aria-label={t('auth.otp.description')}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${index + 1}`}
          aria-invalid={invalid || undefined}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={() => setFocusedIndex(index)}
          onBlur={() => setFocusedIndex(null)}
          className={cn(
            'size-12 rounded-lg border bg-surface text-center text-lg font-semibold text-foreground transition-[border-color,box-shadow] duration-micro ease-standard',
            'sm:size-14 sm:text-xl',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
            'disabled:cursor-not-allowed disabled:opacity-50',
            invalid
              ? 'border-danger'
              : focusedIndex === index
                ? 'border-primary'
                : digit
                  ? 'border-border-input'
                  : 'border-border-input',
          )}
        />
      ))}
    </div>
  );
}
