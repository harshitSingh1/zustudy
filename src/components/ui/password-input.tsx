import { Eye, EyeOff, Lock } from 'lucide-react';
import { useState } from 'react';
import type { InputProps } from '@/components/ui/input';
import { InputGroup } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';

export function PasswordInput(props: Omit<InputProps, 'type'>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <InputGroup
      {...props}
      type={visible ? 'text' : 'password'}
      autoComplete={props.autoComplete ?? 'current-password'}
      leadingIcon={<Lock className="size-4" />}
      trailing={
        <button
          type="button"
          aria-label={visible ? t('ui.hidePassword') : t('ui.showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          className="inline-flex size-8 items-center justify-center rounded-md text-foreground-soft transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        </button>
      }
    />
  );
}
