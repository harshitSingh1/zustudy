import {
  BarChart3,
  BookOpenCheck,
  CalendarRange,
  CheckCircle2,
  Flame,
  LaptopMinimal,
  Layers,
  RotateCcw,
  Timer,
  Users,
} from 'lucide-react';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';

function PlannerVectorIllustration() {
  return (
    <svg
      viewBox="0 0 460 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient id="feat-plan-bg" x1="20" y1="20" x2="440" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="feat-plan-bar-1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id="feat-plan-bar-2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
        <linearGradient id="feat-plan-bar-3" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      {/* Architectural Grid Frame */}
      <rect x="20" y="20" width="420" height="240" rx="20" fill="url(#feat-plan-bg)" stroke="#3B82F6" strokeOpacity="0.3" />
      <line x1="20" y1="68" x2="440" y2="68" stroke="#3B82F6" strokeOpacity="0.2" />
      <line x1="115" y1="68" x2="115" y2="260" stroke="#3B82F6" strokeOpacity="0.2" strokeDasharray="4 4" />

      {/* Top View Switcher Dots & Horizon */}
      <circle cx="48" cy="44" r="6" fill="#3B82F6" />
      <circle cx="68" cy="44" r="6" fill="#8B5CF6" fillOpacity="0.6" />
      <circle cx="88" cy="44" r="6" fill="#10B981" fillOpacity="0.6" />
      <rect x="310" y="34" width="106" height="20" rx="10" fill="#3B82F6" fillOpacity="0.2" />
      <circle cx="324" cy="44" r="4" fill="#60A5FA" />
      <line x1="336" y1="44" x2="400" y2="44" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />

      {/* Time Axis Nodes */}
      <circle cx="68" cy="104" r="5" fill="#60A5FA" />
      <line x1="68" y1="109" x2="68" y2="152" stroke="#60A5FA" strokeOpacity="0.4" strokeWidth="2" />
      <circle cx="68" cy="158" r="5" fill="#A78BFA" />
      <line x1="68" y1="163" x2="68" y2="206" stroke="#A78BFA" strokeOpacity="0.4" strokeWidth="2" />
      <circle cx="68" cy="212" r="5" fill="#34D399" />

      {/* Timeline Study Blocks */}
      <rect x="136" y="86" width="240" height="36" rx="10" fill="url(#feat-plan-bar-1)" fillOpacity="0.9" />
      <circle cx="156" cy="104" r="7" fill="#EFF6FF" fillOpacity="0.9" />
      <path d="M153 104 L155.5 106.5 L160 101.5" stroke="#1D4ED8" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="174" y1="104" x2="296" y2="104" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />

      <rect x="166" y="140" width="244" height="36" rx="10" fill="url(#feat-plan-bar-2)" fillOpacity="0.9" />
      <circle cx="186" cy="158" r="7" fill="#F5F3FF" fillOpacity="0.9" />
      <line x1="204" y1="158" x2="342" y2="158" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />

      {/* Catch-up Rebalancing Curve */}
      <rect x="136" y="194" width="210" height="36" rx="10" fill="url(#feat-plan-bar-3)" fillOpacity="0.9" />
      <circle cx="156" cy="212" r="7" fill="#ECFDF5" fillOpacity="0.9" />
      <line x1="174" y1="212" x2="288" y2="212" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />

      {/* Exam Target Beacon */}
      <circle cx="394" cy="212" r="18" fill="#F59E0B" fillOpacity="0.2" stroke="#F59E0B" strokeWidth="2" />
      <polygon points="394,202 399,212 394,222 389,212" fill="#FBBF24" />
      <path d="M346 212 H376" stroke="#F59E0B" strokeWidth="2" strokeDasharray="3 3" />
    </svg>
  );
}

function FocusTimerVectorIllustration() {
  return (
    <svg
      viewBox="0 0 460 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient id="feat-focus-ring" x1="130" y1="40" x2="330" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>

      {/* Outer Ambient Pulse Rings */}
      <circle cx="230" cy="140" r="112" stroke="#6366F1" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="6 6" />
      <circle cx="230" cy="140" r="92" stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="2" />

      {/* Main Chronometer Track */}
      <circle cx="230" cy="140" r="72" fill="#0F172A" fillOpacity="0.55" stroke="#334155" strokeWidth="10" />
      <path
        d="M230 68 A72 72 0 1 1 162 164"
        stroke="url(#feat-focus-ring)"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* Chronometer Hands & Center */}
      <line x1="230" y1="140" x2="230" y2="96" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
      <line x1="230" y1="140" x2="262" y2="156" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="230" cy="140" r="6" fill="#38BDF8" />

      {/* 3 Mode Nodes (Pomodoro, Countdown, Stopwatch) */}
      <g>
        <rect x="40" y="54" width="76" height="44" rx="12" fill="#1E293B" stroke="#38BDF8" strokeOpacity="0.5" />
        <circle cx="62" cy="76" r="8" fill="#38BDF8" fillOpacity="0.25" />
        <circle cx="62" cy="76" r="4" fill="#38BDF8" />
        <line x1="78" y1="72" x2="102" y2="72" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
        <line x1="78" y1="81" x2="94" y2="81" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <g>
        <rect x="40" y="182" width="76" height="44" rx="12" fill="#1E293B" stroke="#8B5CF6" strokeOpacity="0.5" />
        <polygon points="62,196 69,210 55,210" fill="#A78BFA" />
        <line x1="78" y1="200" x2="102" y2="200" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
        <line x1="78" y1="209" x2="96" y2="209" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Session Shield & History Node */}
      <g>
        <rect x="344" y="114" width="78" height="52" rx="14" fill="#1E293B" stroke="#10B981" strokeOpacity="0.55" />
        <path
          d="M368 130 L382 125 L396 130 V141 C396 149 382 155 382 155 C382 155 368 149 368 141 Z"
          fill="#10B981"
          fillOpacity="0.25"
          stroke="#34D399"
          strokeWidth="2"
        />
        <path d="M377 140 L381 144 L388 136" stroke="#ECFDF5" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function FeaturesSection() {
  const { t } = useTranslation();

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative scroll-mt-20 border-b border-border/60 py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* Section Header */}
        <MotionReveal className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <Layers aria-hidden="true" className="size-3.5" />
            {t('landing.features.eyebrow')}
          </p>
          <h2
            id="features-heading"
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            {t('landing.features.title')}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-foreground-soft sm:text-lg">
            {t('landing.features.subtitle')}
          </p>
        </MotionReveal>

        {/* Tier 1: Dual Primary Architectural Showcases (Planner & Focus Timer) */}
        <div className="mt-16 space-y-10">
          {/* Feature 1: Smart Study Planner & Timetable */}
          <MotionReveal className="grid items-center gap-8 rounded-3xl border border-border bg-surface/60 p-6 shadow-card backdrop-blur-sm md:p-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-primary">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <CalendarRange aria-hidden="true" className="size-4" />
                </span>
                {t('landing.features.planner.tag')}
              </div>
              <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t('landing.features.planner.title')}
              </h3>
              <p className="text-base leading-relaxed text-foreground-soft">
                {t('landing.features.planner.desc')}
              </p>
              <ul className="space-y-2.5 pt-1 text-sm font-medium text-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{t('landing.features.planner.bullet1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{t('landing.features.planner.bullet2')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{t('landing.features.planner.bullet3')}</span>
                </li>
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-background/70 p-3">
              <PlannerVectorIllustration />
            </div>
          </MotionReveal>

          {/* Feature 2: Multi-Mode Focus Timer */}
          <MotionReveal className="grid items-center gap-8 rounded-3xl border border-border bg-surface/60 p-6 shadow-card backdrop-blur-sm md:p-10 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
            <div className="order-2 overflow-hidden rounded-2xl border border-border/80 bg-background/70 p-3 lg:order-1">
              <FocusTimerVectorIllustration />
            </div>
            <div className="order-1 space-y-5 lg:order-2">
              <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-secondary">
                <span className="flex size-8 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                  <Timer aria-hidden="true" className="size-4" />
                </span>
                {t('landing.features.focus.tag')}
              </div>
              <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t('landing.features.focus.title')}
              </h3>
              <p className="text-base leading-relaxed text-foreground-soft">
                {t('landing.features.focus.desc')}
              </p>
              <ul className="space-y-2.5 pt-1 text-sm font-medium text-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-secondary" />
                  <span>{t('landing.features.focus.bullet1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-secondary" />
                  <span>{t('landing.features.focus.bullet2')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-secondary" />
                  <span>{t('landing.features.focus.bullet3')}</span>
                </li>
              </ul>
            </div>
          </MotionReveal>
        </div>

        {/* Tier 2: Asymmetric Bento Showcase (Analytics, Goals/Streaks, Practice Arena, Smart Revision) */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Feature 3: Progress Analytics (7 cols) */}
          <MotionReveal className="flex flex-col justify-between rounded-3xl border border-border bg-surface/60 p-6 shadow-card md:p-8 lg:col-span-7">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-accent">
                <span className="flex size-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <BarChart3 aria-hidden="true" className="size-4" />
                </span>
                {t('landing.features.analytics.tag')}
              </div>
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                {t('landing.features.analytics.title')}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                {t('landing.features.analytics.desc')}
              </p>
            </div>

            {/* Custom Vector Analytics Wave */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-background/70 p-4">
              <svg viewBox="0 0 420 110" fill="none" aria-hidden="true" className="h-24 w-full">
                <path
                  d="M12 88 Q70 42 128 64 T244 36 T360 44 L408 20"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M12 96 Q82 70 148 78 T276 58 T408 42"
                  stroke="#818CF8"
                  strokeWidth="2.5"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
                <circle cx="128" cy="64" r="4.5" fill="#38BDF8" />
                <circle cx="244" cy="36" r="4.5" fill="#38BDF8" />
                <circle cx="408" cy="20" r="5.5" fill="#10B981" />
              </svg>
            </div>
          </MotionReveal>

          {/* Feature 4: Goals, Missions & Streaks (5 cols) */}
          <MotionReveal className="flex flex-col justify-between rounded-3xl border border-border bg-surface/60 p-6 shadow-card md:p-8 lg:col-span-5">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-warning">
                <span className="flex size-8 items-center justify-center rounded-lg bg-warning/15 text-warning">
                  <Flame aria-hidden="true" className="size-4" />
                </span>
                {t('landing.features.goals.tag')}
              </div>
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                {t('landing.features.goals.title')}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                {t('landing.features.goals.desc')}
              </p>
            </div>

            {/* Streak & XP Progression Vector */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-background/70 p-4">
              <svg viewBox="0 0 300 90" fill="none" aria-hidden="true" className="h-20 w-full">
                <line x1="28" y1="45" x2="272" y2="45" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
                <line x1="28" y1="45" x2="210" y2="45" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
                <circle cx="48" cy="45" r="11" fill="#F59E0B" />
                <circle cx="118" cy="45" r="11" fill="#F59E0B" />
                <circle cx="188" cy="45" r="14" fill="#FBBF24" stroke="#FEF08A" strokeWidth="3" />
                <circle cx="256" cy="45" r="11" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
              </svg>
            </div>
          </MotionReveal>

          {/* Feature 5: Practice Arena (5 cols) */}
          <MotionReveal className="flex flex-col justify-between rounded-3xl border border-border bg-surface/60 p-6 shadow-card md:p-8 lg:col-span-5">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-success">
                <span className="flex size-8 items-center justify-center rounded-lg bg-success/15 text-success">
                  <BookOpenCheck aria-hidden="true" className="size-4" />
                </span>
                {t('landing.features.practice.tag')}
              </div>
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                {t('landing.features.practice.title')}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                {t('landing.features.practice.desc')}
              </p>
            </div>

            {/* Practice Arena Accuracy Vector */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-background/70 p-4">
              <svg viewBox="0 0 300 90" fill="none" aria-hidden="true" className="h-20 w-full">
                <rect x="18" y="18" width="160" height="22" rx="6" fill="#10B981" fillOpacity="0.22" stroke="#10B981" />
                <circle cx="32" cy="29" r="5" fill="#10B981" />
                <line x1="46" y1="29" x2="148" y2="29" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
                <rect x="18" y="50" width="160" height="22" rx="6" fill="#3B82F6" fillOpacity="0.14" stroke="#3B82F6" strokeOpacity="0.4" />
                <circle cx="32" cy="61" r="5" fill="#60A5FA" />
                <line x1="46" y1="61" x2="126" y2="61" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
                <circle cx="242" cy="45" r="28" stroke="#10B981" strokeWidth="5" />
                <path d="M234 45 L240 51 L252 39" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
          </MotionReveal>

          {/* Feature 6: Smart Revision & Mistake Notebook (7 cols) */}
          <MotionReveal className="flex flex-col justify-between rounded-3xl border border-border bg-surface/60 p-6 shadow-card md:p-8 lg:col-span-7">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-primary">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <RotateCcw aria-hidden="true" className="size-4" />
                </span>
                {t('landing.features.revision.tag')}
              </div>
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                {t('landing.features.revision.title')}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                {t('landing.features.revision.desc')}
              </p>
            </div>

            {/* Spaced Repetition Curve Vector */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-background/70 p-4">
              <svg viewBox="0 0 420 90" fill="none" aria-hidden="true" className="h-20 w-full">
                <path
                  d="M20 22 Q65 76 115 78 L115 24 Q180 68 245 70 L245 24 Q325 54 398 56"
                  stroke="#F59E0B"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="22" r="5" fill="#F43F5E" />
                <circle cx="115" cy="24" r="5" fill="#F59E0B" />
                <circle cx="245" cy="24" r="5" fill="#38BDF8" />
                <circle cx="398" cy="56" r="6" fill="#10B981" />
              </svg>
            </div>
          </MotionReveal>
        </div>

        {/* Tier 3: Twin Horizon Panels (Community & Focus Rooms + PWA & Cross-Device Readiness) */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Feature 7: Student Community & Focus Rooms */}
          <MotionReveal className="rounded-3xl border border-border bg-surface/60 p-6 shadow-card md:p-8">
            <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-secondary">
              <span className="flex size-8 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                <Users aria-hidden="true" className="size-4" />
              </span>
              {t('landing.features.community.tag')}
            </div>
            <h3 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
              {t('landing.features.community.title')}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground-soft sm:text-base">
              {t('landing.features.community.desc')}
            </p>
          </MotionReveal>

          {/* Feature 8: Installable PWA & Cross-Device Readiness */}
          <MotionReveal className="rounded-3xl border border-border bg-surface/60 p-6 shadow-card md:p-8">
            <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-primary">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <LaptopMinimal aria-hidden="true" className="size-4" />
              </span>
              {t('landing.features.offline.tag')}
            </div>
            <h3 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
              {t('landing.features.offline.title')}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground-soft sm:text-base">
              {t('landing.features.offline.desc')}
            </p>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
