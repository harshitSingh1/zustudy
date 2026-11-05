import { ArrowRight, CalendarDays, Flame, Sparkles, Target, TrendingUp, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CircularProgress } from '@/components/ui/circular-progress';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import type { TranslationKey } from '@/i18n';
import { cn } from '@/lib/utils/cn';
import type { ProgressTone } from '@/components/ui/progress';

const SUBJECT_STORIES: { key: TranslationKey; initials: string; tone: ProgressTone; value: number }[] = [
  { key: 'landing.subject.quant', initials: 'Q', tone: 'primary', value: 72 },
  { key: 'landing.subject.reasoning', initials: 'R', tone: 'secondary', value: 58 },
  { key: 'landing.subject.english', initials: 'E', tone: 'success', value: 84 },
  { key: 'landing.subject.gk', initials: 'GK', tone: 'warning', value: 41 },
  { key: 'landing.subject.speed', initials: 'SM', tone: 'accent', value: 66 },
];

const PLAN_ITEMS: { time: string; key: TranslationKey; status: 'done' | 'next' | 'planned'; bar: string }[] = [
  { time: '7:00 AM', key: 'landing.subject.quant', status: 'done', bar: 'bg-primary' },
  { time: '8:15 AM', key: 'landing.subject.reasoning', status: 'next', bar: 'bg-secondary' },
  { time: '9:30 AM', key: 'landing.subject.english', status: 'planned', bar: 'bg-success' },
];

const STATUS_CLASS = {
  done: 'bg-success/15 text-success',
  next: 'bg-primary/15 text-primary',
  planned: 'bg-surface-hover text-foreground-soft',
} as const;

const STATUS_KEY = {
  done: 'landing.preview.statusDone',
  next: 'landing.preview.statusNext',
  planned: 'landing.preview.statusPlanned',
} as const;

export function HeroPreview() {
  const { t } = useTranslation();

  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div aria-hidden="true" className="absolute -inset-6 rounded-[2rem] bg-gradient-focus opacity-20 blur-3xl" />
      <Card variant="glass" className="relative overflow-hidden p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar size="md">
              <AvatarFallback>AS</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">{t('landing.preview.greeting')}</p>
              <p className="text-xs text-foreground-soft">{t('landing.preview.subtitle')}</p>
            </div>
          </div>
          <span className="rounded-full border border-border-strong px-2.5 py-1 text-[11px] font-medium text-foreground-soft">
            {t('landing.preview.label')}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-[auto_1fr] items-center gap-5 rounded-xl border border-border bg-background/60 p-4">
          <CircularProgress value={69} size={88} strokeWidth={8} tone="primary" label={t('landing.preview.dailyGoal')}>
            <span className="text-sm font-bold">69%</span>
          </CircularProgress>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-foreground-soft">{t('landing.preview.dailyGoal')}</p>
            <p className="text-lg font-bold">{t('landing.preview.dailyGoalValue')}</p>
            <p className="flex items-center gap-1.5 text-xs text-foreground-soft">
              <Timer aria-hidden="true" className="size-3.5" />
              {t('landing.preview.focusLabel')}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-foreground-soft">
            {t('landing.preview.storiesTitle')}
          </p>
          <ul className="grid grid-cols-5 gap-2">
            {SUBJECT_STORIES.map((subject) => (
              <li key={subject.initials} className="flex flex-col items-center gap-1.5">
                <CircularProgress value={subject.value} size={52} strokeWidth={4} tone={subject.tone} label={t(subject.key)}>
                  <span className="text-[11px] font-bold">{subject.initials}</span>
                </CircularProgress>
                <span className="truncate text-[11px] text-foreground-soft">{t(subject.key)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground-soft">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {t('landing.preview.planTitle')}
          </p>
          <ul className="space-y-2">
            {PLAN_ITEMS.map((item) => (
              <li key={item.time} className="flex items-center gap-3 rounded-lg border border-border bg-background/60 px-3 py-2.5">
                <span className="w-16 text-xs tabular-nums text-foreground-soft">{item.time}</span>
                <span className={cn('h-8 w-1 rounded-full', item.bar)} aria-hidden="true" />
                <span className="flex-1 text-sm font-medium">{t(item.key)}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', STATUS_CLASS[item.status])}>
                  {t(STATUS_KEY[item.status])}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 flex items-center gap-2 text-sm text-foreground-soft">
          <Sparkles aria-hidden="true" className="size-4 shrink-0 text-achievement" />
          {t('landing.preview.motivation')}
        </p>
      </Card>

      <div className="absolute -right-2 -top-4 hidden items-center gap-1.5 rounded-full border border-achievement/40 bg-surface px-3 py-1.5 text-xs font-semibold text-achievement shadow-card sm:flex">
        <TrendingUp aria-hidden="true" className="size-3.5" />
        {t('landing.preview.xpChip')}
      </div>
      <div className="absolute -bottom-4 -left-2 hidden items-center gap-1.5 rounded-full border border-warning/40 bg-surface px-3 py-1.5 text-xs font-semibold text-warning shadow-card sm:flex">
        <Flame aria-hidden="true" className="size-3.5" />
        {t('landing.preview.streakChip')}
      </div>
    </div>
  );
}

export function HeroSection() {
  const { t } = useTranslation();

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-96 max-w-4xl bg-gradient-focus opacity-10 blur-3xl" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 md:px-6 md:pb-24 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <MotionReveal className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Target aria-hidden="true" className="size-3.5" />
            {t('landing.hero.eyebrow')}
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">
            {t('landing.hero.titleStart')}{' '}
            <span className="bg-gradient-focus bg-clip-text text-transparent">{t('landing.hero.titleHighlight')}</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-foreground-soft sm:text-lg">{t('landing.hero.body')}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to={ROUTES.signup} className={buttonVariants({ size: 'lg' })}>
              {t('landing.hero.primaryCta')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a href="#how-it-works" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              {t('landing.hero.secondaryCta')}
            </a>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-foreground-soft">
            <li>{t('landing.hero.benefit1')}</li>
            <li>{t('landing.hero.benefit2')}</li>
            <li>{t('landing.hero.benefit3')}</li>
          </ul>
        </MotionReveal>

        <MotionReveal preset="scaleIn">
          <HeroPreview />
        </MotionReveal>
      </div>
    </section>
  );
}
