import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, GraduationCap, Hand, Languages } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ROUTES } from '@/lib/constants/routes';
import { getSupabaseClient } from '@/lib/supabase/client';
import { onboardingRepository } from '@/services/repositories';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import type { Language } from '@/types/common';

const options: { value: Language; title: string; detail: string; glyph: string }[] = [
  { value: 'en', title: 'English', detail: 'Continue in English', glyph: 'A' },
  { value: 'hi', title: 'हिंदी', detail: 'हिंदी में आगे बढ़ें', glyph: 'अ' },
  { value: 'hinglish', title: 'Hinglish', detail: 'Hindi + English', glyph: 'A/अ' },
];
const memory = new Map<string, Language>();
const key = (id: string) => 'zustudy.first-language.v1.' + id;
function localChoice(id: string): Language | null {
  const cached = memory.get(id);
  if (cached) return cached;
  try {
    const value = window.localStorage.getItem(key(id));
    return options.some(o => o.value === value) ? value as Language : null;
  } catch { return null; }
}

export function FirstLoginLanguageGuide({ children }: { children: ReactNode }) {
  const user = useAuthStore(s => s.user);
  const status = useAuthStore(s => s.status);
  const navigate = useNavigate();
  const [decision, setDecision] = useState<{ id: string; show: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const userId = status === 'authenticated' ? user?.id : undefined;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setBusy(false);
    setError(false);
    async function check(id: string) {
      if (localChoice(id)) return false;
      const client = getSupabaseClient();
      // Existing completed profiles must not be interrupted on another device.
      const local = await onboardingRepository.getProfile(id).catch(() => null);
      if (local?.userId === id && local.onboardingCompleted) return false;
      if (!client) return false;
      try {
        const { data, error } = await client.auth.getUser();
        if (error || data.user?.id !== id) return false;
        const chosen = data.user.user_metadata?.zustudy_first_language;
        if (options.some(o => o.value === chosen)) return false;
        const result = await client.from('academic_profiles').select('onboarding_completed')
          .eq('user_id', id).maybeSingle<{ onboarding_completed: boolean }>();
        if (result.error || result.data?.onboarding_completed) return false;
      } catch { return false; }
      return true;
    }
    void check(userId).then(show => {
      if (!cancelled && useAuthStore.getState().user?.id === userId) setDecision({ id: userId, show });
    }).catch(() => {
      if (!cancelled) setDecision({ id: userId, show: false });
    });
    return () => { cancelled = true; };
  }, [userId]);

  async function choose(language: Language) {
    if (!userId || busy) return;
    const id = userId;
    setBusy(true);
    setError(false);
    try {
      await usePreferenceStore.getState().setInterfaceLanguage(language);
      if (useAuthStore.getState().user?.id !== id) return;
      memory.set(id, language);
      try { window.localStorage.setItem(key(id), language); } catch { /* session fallback */ }
      setDecision({ id, show: false });
      navigate(ROUTES.onboarding, { replace: true });
      const client = getSupabaseClient();
      if (client) {
        // User metadata is only a UX marker, never used for authorization.
        void client.auth.updateUser({ data: { zustudy_first_language: language } }).catch(() => undefined);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  // Do not mount other automatic tours until the first-login decision is made.
  if (userId && decision?.id !== userId && !localChoice(userId)) {
    return <div role="status" className="flex min-h-dvh items-center justify-center bg-background text-sm text-foreground-soft">Preparing your academy…</div>;
  }
  const show = Boolean(userId && decision?.id === userId && decision.show);
  if (!show) return <>{children}</>;
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background">
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-primary/15 via-background to-violet-500/10" />
      <Dialog open>
        <DialogContent hideClose onEscapeKeyDown={e => e.preventDefault()} onInteractOutside={e => e.preventDefault()}
          className="gap-4 border-primary/30 sm:max-w-lg sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-primary">
            <span className="inline-flex items-center gap-2"><GraduationCap className="size-4" /> ZUSTUDY ACADEMY</span>
            <span>01 / 02</span>
          </div>
          <div className="h-1.5 rounded-full bg-primary/10"><div className="h-full w-1/2 rounded-full bg-primary" /></div>
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Languages className="size-6" /></span>
            <div>
              <DialogTitle className="text-xl font-bold">Choose your language</DialogTitle>
              <DialogDescription>अपनी भाषा चुनें · Start your personalized study journey.</DialogDescription>
            </div>
          </div>
          <div className="relative rounded-2xl border border-primary/40 bg-primary/5 p-2 ring-2 ring-primary/15">
            <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold text-primary">
              <Hand aria-hidden="true" className="size-5 motion-safe:animate-bounce" /> Tap your preferred language
            </div>
            <div className="grid gap-2">
              {options.map(option => (
                <button key={option.value} type="button" disabled={busy} onClick={() => void choose(option.value)}
                  className="group flex min-h-14 items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-left transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">{option.glyph}</span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{option.title}</span><span className="block text-xs text-foreground-soft">{option.detail}</span></span>
                  <ArrowRight aria-hidden="true" className="size-4 text-primary" />
                </button>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-danger">Unable to save your language. Please try again. / कृपया फिर कोशिश करें।</p>}
          <p className="text-xs text-foreground-soft">Next: Complete your Academy profile. You can change your language later in Settings.</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
