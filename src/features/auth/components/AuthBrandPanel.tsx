import { GraduationCap } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { CircularProgress } from '@/components/ui/circular-progress';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { ProgressBar } from '@/components/ui/progress';

const motivationalMessages = [
  'Build a streak. Build a habit. Build a future.',
  'Every focused minute brings you closer to your goal.',
  'Your study life, organized and gamified.',
];

export function AuthBrandPanel() {
  const { t } = useTranslation();

  return (
    <div className="relative flex flex-col justify-between overflow-hidden bg-surface p-8 lg:p-12">
      {/* Ambient gradient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 size-72 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-1/4 size-72 rounded-full bg-secondary/15 blur-3xl"
      />

      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-focus text-background shadow-glow-primary">
          <GraduationCap aria-hidden="true" className="size-6" />
        </span>
        <div className="flex flex-col leading-tight">
          <span className="font-heading text-xl font-bold text-foreground">{t('app.name')}</span>
          <span className="text-sm text-foreground-subtle">{t('shell.appSubtitle')}</span>
        </div>
      </div>

      {/* Center message + progress preview */}
      <div className="relative z-10 flex flex-col gap-8">
        <MotionReveal preset="fadeUp">
          <h2 className="font-heading text-2xl font-bold leading-tight text-foreground lg:text-3xl">
            {motivationalMessages[0]}
          </h2>
        </MotionReveal>

        <div className="flex items-center gap-6 rounded-xl border border-border bg-surface-elevated p-6">
          <CircularProgress value={68} label="Weekly progress" tone="primary" size={88} strokeWidth={7} />
          <div className="flex flex-1 flex-col gap-4">
            <ProgressBar label="Physics" value={42} max={60} tone="secondary" valueText="42/60" size="sm" />
            <ProgressBar label="Chemistry" value={28} max={40} tone="achievement" valueText="28/40" size="sm" />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 text-sm text-foreground-subtle">
        {t('app.tagline')}
      </div>
    </div>
  );
}
