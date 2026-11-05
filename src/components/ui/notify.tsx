import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { toast as sonnerToast, type ExternalToast } from 'sonner';
import { cn } from '@/lib/utils/cn';

export interface NotifyOptions {
  description?: string;
  action?: { label: string; onClick: () => void };
  duration?: number;
  id?: string | number;
}

const iconClass = 'size-5';

function toExternal(options: NotifyOptions | undefined, defaultDuration: number): ExternalToast {
  return {
    id: options?.id,
    description: options?.description,
    action: options?.action,
    duration: options?.duration ?? defaultDuration,
  };
}

export const notify = {
  success(title: string, options?: NotifyOptions) {
    return sonnerToast.success(title, {
      ...toExternal(options, 4000),
      icon: <CheckCircle2 aria-hidden="true" className={cn(iconClass, 'text-success')} />,
    });
  },
  info(title: string, options?: NotifyOptions) {
    return sonnerToast.info(title, {
      ...toExternal(options, 4000),
      icon: <Info aria-hidden="true" className={cn(iconClass, 'text-primary')} />,
    });
  },
  warning(title: string, options?: NotifyOptions) {
    return sonnerToast.warning(title, {
      ...toExternal(options, 6000),
      icon: <AlertTriangle aria-hidden="true" className={cn(iconClass, 'text-warning')} />,
    });
  },
  error(title: string, options?: NotifyOptions) {
    return sonnerToast.error(title, {
      ...toExternal(options, Infinity),
      icon: <XCircle aria-hidden="true" className={cn(iconClass, 'text-danger')} />,
    });
  },
  dismiss(id?: string | number) {
    sonnerToast.dismiss(id);
  },
};
