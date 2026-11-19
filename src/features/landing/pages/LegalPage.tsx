import { useEffect } from 'react';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { useDocumentHeadSeo } from '@/hooks/useDocumentHeadSeo';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';

interface LegalSectionItem {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
}

const PRIVACY_SECTIONS: LegalSectionItem[] = [
  { titleKey: 'landing.privacy.s1.title', bodyKey: 'landing.privacy.s1.body' },
  { titleKey: 'landing.privacy.s2.title', bodyKey: 'landing.privacy.s2.body' },
  { titleKey: 'landing.privacy.s3.title', bodyKey: 'landing.privacy.s3.body' },
  { titleKey: 'landing.privacy.s4.title', bodyKey: 'landing.privacy.s4.body' },
];

const TERMS_SECTIONS: LegalSectionItem[] = [
  { titleKey: 'landing.terms.s1.title', bodyKey: 'landing.terms.s1.body' },
  { titleKey: 'landing.terms.s2.title', bodyKey: 'landing.terms.s2.body' },
  { titleKey: 'landing.terms.s3.title', bodyKey: 'landing.terms.s3.body' },
  { titleKey: 'landing.terms.s4.title', bodyKey: 'landing.terms.s4.body' },
];

function LegalDocumentLayout({
  titleKey,
  subtitleKey,
  sections,
  icon,
}: {
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
  sections: LegalSectionItem[];
  icon: 'privacy' | 'terms';
}) {
  const { t } = useTranslation();
  useDocumentHeadSeo(icon === 'privacy' ? 'Privacy Policy' : 'Terms of Service');

  useEffect(() => {
    try {
      window.scrollTo?.({ top: 0, behavior: 'auto' });
    } catch {
      // Ignore in test environments where scrollTo is not implemented
    }
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        {t('landing.skip')}
      </a>
      <LandingHeader />

      <main id="main-content" className="flex-1 py-14 md:py-20">
        <div className="mx-auto max-w-3xl px-4 md:px-6">
          <div className="mb-8">
            <Link
              to={ROUTES.home}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t('landing.legal.backHome')}
            </Link>
          </div>

          <div className="rounded-3xl border border-border bg-surface/70 p-6 shadow-card sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {icon === 'privacy' ? (
                <ShieldCheck aria-hidden="true" className="size-3.5" />
              ) : (
                <FileText aria-hidden="true" className="size-3.5" />
              )}
              {t('landing.legal.noticeBadge')}
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t(titleKey)}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-foreground-soft">
              {t(subtitleKey)}
            </p>
            <p className="mt-4 rounded-xl border border-border bg-background/60 p-3.5 text-xs leading-relaxed text-foreground-soft">
              {t('landing.legal.noticeText')}
            </p>

            <div className="mt-8 space-y-6 border-t border-border pt-8">
              {sections.map((section) => (
                <section key={section.titleKey} className="space-y-2">
                  <h2 className="text-lg font-bold text-foreground sm:text-xl">
                    {t(section.titleKey)}
                  </h2>
                  <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                    {t(section.bodyKey)}
                  </p>
                </section>
              ))}

              {/* Draft Commerce, Payments & Z-Coins Legal Section */}
              <section
                data-testid="legal-draft-commerce-section"
                className="space-y-4 rounded-2xl border border-amber-500/35 bg-amber-500/[0.06] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-foreground sm:text-lg">
                    {icon === 'terms'
                      ? 'Draft Terms: ZUSTUDY Pro Membership, One-Time Payments, Refunds & Z-Coins'
                      : 'Draft Notice: Billing, DPDP Readiness, Student Safety & Data Rights'}
                  </h2>
                  <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                    DRAFT - PENDING LEGAL & TAX APPROVAL
                  </span>
                </div>

                {icon === 'terms' ? (
                  <div className="space-y-3 text-xs leading-relaxed text-foreground-soft sm:text-sm">
                    <p>
                      <strong className="text-foreground">
                        1. One-Time Prepaid Plans Only:
                      </strong>{' '}
                      ZUSTUDY Pro memberships (Monthly, Quarterly, Annual) are
                      offered strictly as one-time prepaid durations calculated
                      in UTC calendar months. No recurring auto-debit or UPI
                      autopay mandates are created.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        2. Transparent Regional Pricing & Price History:
                      </strong>{' '}
                      India accounts are billed in INR and international accounts
                      in USD once international checkout is enabled. Crossed-out
                      comparison prices and percentage discounts are displayed
                      only when backed by verifiable 30-day lowest prior charged
                      price history in compliance with India Consumer Protection
                      (E-Commerce) guidelines.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        3. Digital Access & Refund Policy (Draft):
                      </strong>{' '}
                      Because digital Pro access is activated immediately upon
                      verified Razorpay payment confirmation, duplicate charges
                      or verified technical billing errors will be refunded to
                      the original payment method within 5 to 7 business days.
                      Final cancellation, grievance officer contact details, and
                      GST invoicing terms must be approved by the platform owner
                      and qualified legal/tax counsel before enabling live
                      payments.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        4. Z-Coins Closed-Loop Study Tokens:
                      </strong>{' '}
                      Z-Coins are non-monetary, closed-loop study reward tokens
                      earned exclusively through verified learning milestones,
                      League participation, and qualified referrals. Z-Coins are
                      never sold for money, have zero cash or monetary value,
                      cannot be transferred between users, cannot be withdrawn,
                      and do not expire. Cosmetics unlocked with Z-Coins remain
                      permanently owned on the student account. Pro subscription
                      redemption with Z-Coins remains disabled by default until
                      legal and tax review is completed.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        5. Community Safety & Fair Competition:
                      </strong>{' '}
                      Students participating in Study Rooms, 1v1 Knockouts, and
                      ZUSTUDY Leagues must uphold respectful conduct and honest
                      academic effort. Harassment, impersonation, automated
                      answer scripts, or multi-account referral abuse may result
                      in moderation action or account suspension.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs leading-relaxed text-foreground-soft sm:text-sm">
                    <p>
                      <strong className="text-foreground">
                        1. Payment Processor Handling:
                      </strong>{' '}
                      When live payments are enabled, card, UPI, and netbanking
                      credentials are collected and processed directly by
                      Razorpay. ZUSTUDY stores only order references, payment
                      status, currency, minor-unit totals, and webhook
                      verification metadata.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        2. Auditability & Anti-Abuse:
                      </strong>{' '}
                      Z-Coin ledger entries, coupon redemptions, and referral
                      qualifications are recorded in immutable append-only
                      ledgers to prevent duplicate payouts and ensure fair
                      competition across all Leagues.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        3. Under-18 Students & DPDP Act 2023 Readiness:
                      </strong>{' '}
                      ZUSTUDY serves Indian students including minors preparing
                      for school and competitive exams. ZUSTUDY avoids third-party
                      behavioral ad tracking and profiles students strictly for
                      their chosen study schedule and revision insights.
                      Verifiable parental consent workflows aligned with the
                      Digital Personal Data Protection Act, 2023 and DPDP Rules,
                      2025 are tracked prior to mandatory May 2027 enforcement.
                    </p>
                    <p>
                      <strong className="text-foreground">
                        4. Cookies, Local Storage & Data Portability:
                      </strong>{' '}
                      ZUSTUDY uses browser localStorage, IndexedDB, and PWA cache
                      storage strictly for offline study functionality, theme and
                      language preferences, and Supabase authentication sessions.
                      Students can export a complete JSON backup of their study
                      records from Settings at any time. Permanent cloud account
                      deletion workflows are being finalized via dedicated
                      server-side deletion services.
                    </p>
                  </div>
                )}
              </section>

              {/* Legal Entity & Grievance Officer Placeholders (must be completed by operator before live payments) */}
              <section
                data-testid="legal-operator-disclosure-placeholders"
                className="space-y-2 rounded-2xl border border-border bg-background/70 p-5 text-xs leading-relaxed text-foreground-soft sm:text-sm"
              >
                <h2 className="text-sm font-bold text-foreground sm:text-base">
                  Operator Disclosure & Grievance Redressal (To Be Completed Before Live Launch)
                </h2>
                <p>
                  <strong className="text-foreground">Platform Operator:</strong>{' '}
                  [LEGAL_ENTITY_NAME_PENDING_CONFIRMATION]
                </p>
                <p>
                  <strong className="text-foreground">Registered Address:</strong>{' '}
                  [REGISTERED_BUSINESS_ADDRESS_PENDING_CONFIRMATION]
                </p>
                <p>
                  <strong className="text-foreground">Support & Grievance Officer:</strong>{' '}
                  [GRIEVANCE_OFFICER_NAME_PENDING] | Email: [SUPPORT_AND_GRIEVANCE_EMAIL_PENDING]
                </p>
                <p>
                  <strong className="text-foreground">Tax / GST Registration:</strong>{' '}
                  [GSTIN_PENDING_CA_CONFIRMATION_IF_APPLICABLE]
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalDocumentLayout
      titleKey="landing.privacy.title"
      subtitleKey="landing.privacy.subtitle"
      sections={PRIVACY_SECTIONS}
      icon="privacy"
    />
  );
}

export function TermsOfServicePage() {
  return (
    <LegalDocumentLayout
      titleKey="landing.terms.title"
      subtitleKey="landing.terms.subtitle"
      sections={TERMS_SECTIONS}
      icon="terms"
    />
  );
}
