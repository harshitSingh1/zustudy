import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentProps } from 'react';
import { DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';

export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;
export const DrawerTitle = DialogPrimitive.Title;
export const DrawerDescription = DialogPrimitive.Description;

type DrawerSide = 'left' | 'right' | 'bottom';

const sideClass: Record<DrawerSide, string> = {
  right:
    'inset-y-0 right-0 h-full w-64 max-w-[78vw] sm:w-72 border-l data-[state=open]:animate-sheet-in-right data-[state=closed]:animate-sheet-out-right',
  left: 'inset-y-0 left-0 h-full w-64 max-w-[78vw] sm:w-72 border-r data-[state=open]:animate-sheet-in-left data-[state=closed]:animate-sheet-out-left',
  bottom:
    'inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-t-xl border-t data-[state=open]:animate-sheet-in-bottom data-[state=closed]:animate-sheet-out-bottom',
};

export interface DrawerContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  side?: DrawerSide;
}

export function DrawerContent({ side = 'right', className, children, ...rest }: DrawerContentProps) {
  const { t } = useTranslation();
  return (
    <DialogPortal>
      <DialogOverlay className="bg-black/30 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 flex flex-col gap-5 overflow-y-auto border-border-strong bg-surface-elevated p-6 text-foreground shadow-raised outline-none',
          sideClass[side],
          className,
        )}
        {...rest}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={t('ui.close')}
          className="absolute right-3 top-3 inline-flex size-11 items-center justify-center rounded-full text-foreground-soft transition-colors duration-micro ease-standard hover:bg-surface-hover hover:text-foreground"
        >
          <X aria-hidden="true" className="size-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}
