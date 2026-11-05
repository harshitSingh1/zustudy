import { Search, X } from 'lucide-react';
import { InputGroup, type InputProps } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';

export interface SearchInputProps extends Omit<InputProps, 'type'> {
  onClear?: () => void;
}

export function SearchInput({ onClear, value, onChange, className, ...rest }: SearchInputProps) {
  const { t } = useTranslation();
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value);

  return (
    <InputGroup
      type="search"
      leadingIcon={<Search className="size-4" />}
      value={value}
      onChange={onChange}
      className={className}
      trailing={
        onClear && hasValue ? (
          <button
            type="button"
            aria-label={t('ui.clearSearch')}
            onClick={onClear}
            className="inline-flex size-8 items-center justify-center rounded-md text-foreground-soft transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : undefined
      }
      {...rest}
    />
  );
}
