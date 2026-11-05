import type { ReactNode } from 'react';
import { Separator } from '@/components/ui/separator';

interface ShowcaseSectionProps {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function ShowcaseSection({ id, title, description, children }: ShowcaseSectionProps) {
  return (
    <section aria-labelledby={`${id}-heading`} id={id} className="flex scroll-mt-24 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id={`${id}-heading`} className="heading-section">
          {title}
        </h2>
        <p className="max-w-prose text-sm leading-6 text-foreground-soft">{description}</p>
        <Separator className="mt-2" />
      </div>
      {children}
    </section>
  );
}
