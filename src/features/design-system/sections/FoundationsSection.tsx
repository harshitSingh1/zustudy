import { Flame, Target, Trophy } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CircularProgress } from '@/components/ui/circular-progress';
import { ProgressBar } from '@/components/ui/progress';
import { MotionReveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import { ShowcaseSection } from '@/features/design-system/components/ShowcaseSection';

const colorRamps = [
  { name: 'Background', swatches: [['bg-background', 'background'], ['bg-surface', 'surface'], ['bg-surface-elevated', 'surface-elevated'], ['bg-surface-hover', 'surface-hover']] },
  { name: 'Primary', swatches: [['bg-primary', 'primary'], ['bg-primary/20', 'primary 20%']] },
  { name: 'Secondary', swatches: [['bg-secondary', 'secondary'], ['bg-secondary/20', 'secondary 20%']] },
  { name: 'Success', swatches: [['bg-success', 'success']] },
  { name: 'Warning', swatches: [['bg-warning', 'warning']] },
  { name: 'Achievement', swatches: [['bg-achievement', 'achievement']] },
  { name: 'Danger', swatches: [['bg-danger', 'danger']] },
  { name: 'Accent', swatches: [['bg-accent-pink', 'accent pink']] },
] as const;

const typeScale = [
  { label: 'Display', className: 'heading-display', sample: 'Ready for today’s session' },
  { label: 'Page heading', className: 'heading-page', sample: 'Your study plan' },
  { label: 'Section heading', className: 'heading-section', sample: 'Upcoming revision' },
  { label: 'Card heading', className: 'heading-card', sample: 'Physics: Motion in a plane' },
  { label: 'Body', className: 'text-base leading-7 text-foreground', sample: 'Body text uses Inter at a comfortable 150% line height for long reading.' },
  { label: 'Hindi body', className: 'text-base leading-7 text-foreground font-sans', sample: 'आज की पढ़ाई पूरी करें और अपने लक्ष्य की ओर बढ़ें।', lang: 'hi' },
] as const;

const gradientSwatches = [
  ['primary', 'bg-gradient-primary'],
  ['secondary', 'bg-gradient-secondary'],
  ['achievement', 'bg-gradient-achievement'],
  ['focus', 'bg-gradient-focus'],
  ['gaming', 'bg-gradient-gaming'],
] as const;

const radii = ['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-full'] as const;
const shadows = ['shadow-card', 'shadow-floating', 'shadow-raised', 'shadow-glow-primary', 'shadow-glow-achievement'] as const;
const spacing = [1, 2, 3, 4, 6, 8, 12, 16] as const;

export function FoundationsSection() {
  return (
    <div className="flex flex-col gap-12">
      <ShowcaseSection id="colors" title="Color tokens" description="Semantic tokens defined once in the global stylesheet and exposed as Tailwind colors.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {colorRamps.map((ramp) => (
            <Card key={ramp.name} variant="minimal" className="flex flex-col gap-3 p-4">
              <p className="text-sm font-semibold text-foreground">{ramp.name}</p>
              <div className="flex flex-wrap gap-2">
                {ramp.swatches.map(([className, label]) => (
                  <div key={label} className="flex flex-col gap-1.5">
                    <span className={`block h-12 w-20 rounded-md border border-border-strong ${className}`} />
                    <span className="text-xs text-foreground-soft">{label}</span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="typography" title="Typography" description="Manrope for headings, Inter for interface text, Noto Sans Devanagari for Hindi.">
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface px-5 sm:px-6">
          {typeScale.map((row) => (
            <div key={row.label} className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-8">
              <span className="w-36 shrink-0 text-xs font-semibold uppercase tracking-wide text-foreground-soft">{row.label}</span>
              <p className={row.className} lang={'lang' in row ? row.lang : undefined}>
                {row.sample}
              </p>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-6 py-5">
            <span className="w-36 shrink-0 text-xs font-semibold uppercase tracking-wide text-foreground-soft">Metrics</span>
            <span className="metric text-3xl text-foreground">12,480 XP</span>
            <span className="numeric-tabular text-lg text-foreground-soft">00:25:00 · 1,111,111</span>
          </div>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="spacing" title="Spacing, radii and shadows" description="A 4px base scale, five radii plus pills, and restrained elevation.">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
            <p className="text-sm font-semibold text-foreground">Spacing (4px base)</p>
            {spacing.map((unit) => (
              <div key={unit} className="flex items-center gap-3 text-xs text-foreground-soft">
                <span className="w-16 numeric-tabular">{unit * 4}px</span>
                <span className="h-2 rounded-full bg-primary" style={{ width: `${unit * 4}px` }} />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
            <p className="text-sm font-semibold text-foreground">Radii</p>
            <div className="flex flex-wrap gap-3">
              {radii.map((radius) => (
                <div key={radius} className="flex flex-col items-center gap-1.5">
                  <span className={`size-14 border border-primary/60 bg-primary/10 ${radius}`} />
                  <span className="text-xs text-foreground-soft">{radius.replace('rounded-', '')}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
            <p className="text-sm font-semibold text-foreground">Shadows</p>
            <div className="grid grid-cols-2 gap-4">
              {shadows.map((shadow) => (
                <div key={shadow} className={`flex h-16 items-center justify-center rounded-lg bg-surface-elevated text-xs text-foreground-soft ${shadow}`}>
                  {shadow.replace('shadow-', '')}
                </div>
              ))}
            </div>
          </div>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="gradients" title="Gradients" description="A small set of named gradients, used on hero moments and key highlights only.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {gradientSwatches.map(([name, className]) => (
            <div key={name} className="flex flex-col gap-2">
              <div className={`h-20 rounded-lg ${className}`} />
              <span className="text-xs text-foreground-soft">{name}</span>
            </div>
          ))}
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="motion" title="Motion" description="Entrance reveals and staggered groups respect the reduced-motion preference.">
        <div className="grid gap-6 md:grid-cols-2">
          <MotionReveal preset="fadeUp" className="flex items-center gap-4 rounded-lg border border-border bg-surface p-5">
            <Flame aria-hidden="true" className="size-6 text-achievement" />
            <p className="text-sm text-foreground-soft">MotionReveal with the fadeUp preset.</p>
          </MotionReveal>
          <StaggerGroup className="grid gap-3 rounded-lg border border-border bg-surface p-5">
            {['Maths drill', 'Chemistry recap', 'Biology notes'].map((item) => (
              <StaggerItem key={item}>
                <Badge variant="outline">{item}</Badge>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="progress-preview" title="Progress and metrics" description="Quick look at how metrics and progress read together.">
        <Card variant="highlighted" className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <CircularProgress value={72} label="Weekly goal" tone="primary" />
          <div className="flex flex-col gap-4">
            <CardHeader>
              <CardTitle>Weekly goal</CardTitle>
              <CardDescription>Keep the streak going to unlock the next badge.</CardDescription>
            </CardHeader>
            <ProgressBar label="Practice questions" value={36} max={50} tone="secondary" valueText="36 of 50" />
            <CardContent className="flex flex-wrap gap-3 p-0">
              <Badge variant="achievement" icon={<Trophy className="size-3.5" aria-hidden="true" />}>
                Consistency
              </Badge>
              <Badge variant="success" icon={<Target className="size-3.5" aria-hidden="true" />}>
                On target
              </Badge>
            </CardContent>
          </div>
        </Card>
      </ShowcaseSection>
    </div>
  );
}
