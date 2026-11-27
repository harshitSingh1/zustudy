import { Toaster as SonnerToaster } from 'sonner';
import { useTranslation } from '@/hooks/useTranslation';

const toastBase =
  'group pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-border-strong bg-surface-elevated p-4 pr-12 text-foreground shadow-floating';

export function Toaster() {
  const { t } = useTranslation();
  return (
    <SonnerToaster
      position="bottom-right"
      duration={4000}
      closeButton
      gap={8}
      visibleToasts={4}
      offset={16}
      mobileOffset={16}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: t('ui.dismissNotification'),
        classNames: {
          toast: toastBase,
          title: 'text-sm font-semibold text-foreground',
          description: 'text-sm leading-6 text-foreground-soft',
          actionButton:
            'ml-auto inline-flex min-h-9 shrink-0 items-center rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:brightness-110',
          cancelButton:
            'ml-auto inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm font-medium text-foreground-soft hover:bg-surface-hover',
          closeButton:
            'absolute right-2 top-2 inline-flex size-9 items-center justify-center rounded-full border-0 bg-transparent text-foreground-soft transition-colors hover:bg-surface-hover hover:text-foreground',
          content: 'flex min-w-0 flex-1 flex-col gap-1',
          icon: 'mt-0.5 shrink-0',
        },
      }}
    />
  );
}
