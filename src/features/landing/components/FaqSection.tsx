import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { cn } from '@/lib/utils/cn';

interface FaqItem {
  id: string;
  questionKey: TranslationKey;
  answerKey: TranslationKey;
}

export const FAQ_ITEMS: FaqItem[] = [
  { id: 'faq-1', questionKey: 'landing.faq.q1', answerKey: 'landing.faq.a1' },
  { id: 'faq-2', questionKey: 'landing.faq.q2', answerKey: 'landing.faq.a2' },
  { id: 'faq-3', questionKey: 'landing.faq.q3', answerKey: 'landing.faq.a3' },
  { id: 'faq-4', questionKey: 'landing.faq.q4', answerKey: 'landing.faq.a4' },
  { id: 'faq-5', questionKey: 'landing.faq.q5', answerKey: 'landing.faq.a5' },
  { id: 'faq-6', questionKey: 'landing.faq.q6', answerKey: 'landing.faq.a6' },
  { id: 'faq-7', questionKey: 'landing.faq.q7', answerKey: 'landing.faq.a7' },
  { id: 'faq-8', questionKey: 'landing.faq.q8', answerKey: 'landing.faq.a8' },
  { id: 'faq-9', questionKey: 'landing.faq.q9', answerKey: 'landing.faq.a9' },
  { id: 'faq-10', questionKey: 'landing.faq.q10', answerKey: 'landing.faq.a10' },
];

export function FaqSection() {
  const { t } = useTranslation();
  const [openId, setOpenId] = useState<string | null>('faq-1');
  const prefersReducedMotion = useReducedMotion();

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative scroll-mt-20 border-b border-border/60 py-20 md:py-28"
    >
      <div className="mx-auto max-w-4xl px-4 md:px-6">
        <MotionReveal className="text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <HelpCircle aria-hidden="true" className="size-3.5" />
            {t('landing.faq.eyebrow')}
          </p>
          <h2
            id="faq-heading"
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            {t('landing.faq.title')}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-foreground-soft sm:text-lg">
            {t('landing.faq.subtitle')}
          </p>
        </MotionReveal>

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openId === item.id;
            const panelId = `${item.id}-panel`;
            const buttonId = `${item.id}-button`;

            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-2xl border transition-colors duration-micro',
                  isOpen
                    ? 'border-primary/40 bg-surface shadow-card'
                    : 'border-border bg-surface/50 hover:border-border-strong hover:bg-surface/80',
                )}
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-6 sm:py-5 sm:text-lg"
                  >
                    <span className="flex items-start gap-3">
                      <span className="mt-0.5 text-xs font-bold tabular-nums text-primary">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{t(item.questionKey)}</span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        'size-5 shrink-0 text-foreground-soft transition-transform duration-200',
                        isOpen && 'rotate-180 text-primary',
                      )}
                    />
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-border/60 px-5 pb-5 pt-3.5 text-sm leading-relaxed text-foreground-soft sm:px-6 sm:pb-6 sm:pl-14 sm:text-base">
                        {t(item.answerKey)}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
