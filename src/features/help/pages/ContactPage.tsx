import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail, Send, ShieldCheck } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/store/useAuthStore';
import { ROUTES } from '@/lib/constants/routes';
import { submitSupportRequest, supportCategories, type ContactDraft } from '@/features/help/supportService';

export function ContactPage() {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const authenticated = useAuthStore(s => s.status === 'authenticated');
  const account = authenticated ? user : null;
  const location = useLocation();
  const inApp = location.pathname.startsWith('/app/');
  const [draft, setDraft] = useState<ContactDraft>({ name: '', email: '', category: 'other', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState('');
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const change = (key: keyof ContactDraft, value: string) => setDraft(previous => ({ ...previous, [key]: value }));
  const field = 'w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try { setTicket(await submitSupportRequest({ ...draft, name: account?.fullName ?? draft.name, email: account?.email ?? draft.email })); }
    catch (e) { setError(t(e instanceof Error && e.message === 'rate_limited' ? 'support.rate' : 'support.failed')); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <PageContainer className="mx-auto max-w-4xl space-y-6">
    <Link to={inApp ? ROUTES.appHelp : ROUTES.help} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft size={16}/>{t('help.article.backToList')}</Link>
    <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-surface to-secondary/10 p-6 sm:p-9">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg"><Mail size={28}/></div>
      <h1 className="font-heading text-3xl font-extrabold">{t('support.contact')}</h1><p className="mt-2 text-sm text-foreground-soft">{t('support.intro')}</p>
    </div>
    {ticket ? <section role="status" className="rounded-2xl border border-success/30 bg-surface p-8 text-center space-y-4"><CheckCircle2 className="mx-auto text-success" size={44}/><h2 className="text-xl font-bold">{t('support.sent')}</h2><p className="text-sm">{t('support.reference')}</p><p className="break-all font-mono text-sm">{ticket}</p><Button onClick={() => { setTicket(''); setDraft(d => ({ ...d, subject: '', message: '' })); }}>{t('support.another')}</Button></section> :
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-8 shadow-card">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-semibold">{t('support.name')}<input className={field} required minLength={2} maxLength={100} autoComplete="name" readOnly={Boolean(account)} value={account?.fullName ?? draft.name} onChange={e=>change('name',e.target.value)}/></label>
        <label className="space-y-2 text-sm font-semibold">{t('support.email')}<input className={field} type="email" required maxLength={254} autoComplete="email" readOnly={Boolean(account)} value={account?.email ?? draft.email} onChange={e=>change('email',e.target.value)}/></label>
      </div>
      <label className="block space-y-2 text-sm font-semibold">{t('support.category')}<select className={field} value={draft.category} onChange={e=>change('category',e.target.value)}>{supportCategories.map(c=><option key={c} value={c}>{t('support.category.'+c)}</option>)}</select></label>
      <label className="block space-y-2 text-sm font-semibold">{t('support.subject')}<input className={field} required minLength={3} maxLength={150} value={draft.subject} onChange={e=>change('subject',e.target.value)}/></label>
      <label className="block space-y-2 text-sm font-semibold">{t('support.message')}<textarea className={field+' min-h-40 resize-y'} required minLength={10} maxLength={4000} value={draft.message} onChange={e=>change('message',e.target.value)}/></label>
      <p className="text-right text-xs text-foreground-soft">{draft.message.length}/4000</p>
      <p className="flex items-start gap-2 text-xs text-foreground-soft"><ShieldCheck size={17} className="shrink-0 text-primary"/><span>{t('support.privacy')} <Link to={ROUTES.privacy} className="underline">{t('landing.footer.privacy')}</Link></span></p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={busy} leadingIcon={<Send size={17}/>}>{t(busy?'support.sending':'support.send')}</Button>
    </form>}
  </PageContainer>;
}
