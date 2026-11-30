import { Check, Languages } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import type { Language } from '@/types/common';

const languages: { value: Language; native: string }[] = [
  { value: 'en', native: 'English' },
  { value: 'hi', native: 'हिंदी' },
  { value: 'hinglish', native: 'Hinglish' },
];

export function LanguageSelector() {
  const { t, language } = useTranslation();
  const setInterfaceLanguage = usePreferenceStore((state) => state.setInterfaceLanguage);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t('shell.header.language')}
          className="text-foreground-soft hover:text-foreground"
        >
          <Languages aria-hidden="true" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={12} className="max-w-[calc(100vw-24px)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto overscroll-contain">
        <DropdownMenuLabel>{t('shell.language.label')}</DropdownMenuLabel>
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.value}
            onClick={() => void setInterfaceLanguage(lang.value)}
            className="justify-between"
          >
            <span className="flex items-center gap-2">
              {lang.native}
            </span>
            {language === lang.value && <Check aria-hidden="true" className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
