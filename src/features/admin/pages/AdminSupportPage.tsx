import { useEffect, useState } from 'react';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/useTranslation';
import { listSupportRequests, updateSupportStatus, supportStatuses, type SupportRequest, type SupportStatus } from '@/features/help/supportService';

export function AdminSupportPage() {
  const { t } = useTranslation();
  const [rows,setRows] = useState<SupportRequest[]>([]);
  const [total,setTotal] = useState(0);
  const [page,setPage] = useState(0);
  const [filter,setFilter] = useState('all');
  const [refresh,setRefresh] = useState(0);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [selected,setSelected] = useState<SupportRequest|null>(null);
  const [nextStatus,setNextStatus] = useState<SupportStatus>('new');
  useEffect(()=>{
    let cancelled=false;
    setLoading(true); setError(''); setRows([]);
    listSupportRequests(filter,page).then(result=>{if(!cancelled){setRows(result.rows);setTotal(result.total);}}).catch(()=>{if(!cancelled)setError(t('support.inboxFailed'));}).finally(()=>{if(!cancelled)setLoading(false);});
    return ()=>{cancelled=true;};
  },[filter,page,refresh,t]);
  async function save() {
    if(!selected || saving)return;
    setSaving(true);setError('');
    try { await updateSupportStatus(selected.id,nextStatus);setSelected(null);setRefresh(n=>n+1); }
    catch {setError(t('support.updateFailed'));}
    finally {setSaving(false);}
  }
  return <div className="space-y-5 pb-12"><AdminHeaderNav/>
    <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
      <h2 className="font-heading text-xl font-bold">{t('support.inbox')}</h2>
      <div className="flex flex-wrap items-center gap-3"><label className="text-sm">{t('support.status')} <select className="rounded-lg border border-border bg-background p-2" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="all">{t('support.all')}</option>{supportStatuses.map(s=><option key={s} value={s}>{t('support.status.'+s)}</option>)}</select></label><Button variant="outline" size="sm" onClick={()=>setRefresh(n=>n+1)}>{t('support.refresh')}</Button><span className="text-sm text-foreground-soft">{total} {t('support.requests')}</span></div>
      {error && <p role="alert" className="text-danger text-sm">{error}</p>}
      {loading ? <p role="status">{t('support.loading')}</p> : rows.length===0 ? <p>{t('support.empty')}</p> : <div className="space-y-2">{rows.map(row=><button type="button" key={row.id} onClick={()=>{setSelected(row);setNextStatus(row.status as SupportStatus);}} className="w-full rounded-xl border border-border bg-background p-4 text-left hover:border-primary/50"><div className="flex flex-wrap justify-between gap-2"><strong className="break-all">{row.subject}</strong><span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">{t('support.status.'+row.status)}</span></div><p className="mt-1 break-all text-xs text-foreground-soft">{row.name} · {row.email} · {t('support.category.'+row.category)} · {new Date(row.created_at).toLocaleString()}</p></button>)}</div>}
      <div className="flex justify-between"><Button variant="outline" size="sm" disabled={page===0||loading} onClick={()=>setPage(p=>p-1)}>← {t('support.previous')}</Button><Button variant="outline" size="sm" disabled={loading||(page+1)*20>=total} onClick={()=>setPage(p=>p+1)}>{t('support.next')} →</Button></div>
    </section>
    <Dialog open={!!selected} onOpenChange={open=>{if(!open&&!saving)setSelected(null);}}>{selected&&<DialogContent size="lg"><DialogHeader><DialogTitle>{selected.subject}</DialogTitle><DialogDescription>{selected.name} · {selected.email}</DialogDescription></DialogHeader><p className="whitespace-pre-wrap break-words rounded-xl bg-background p-4 text-sm">{selected.message}</p><p className="text-xs text-foreground-soft break-all">{t('support.reference')}: {selected.id}</p><label className="text-sm">{t('support.status')} <select className="rounded-lg border border-border bg-background p-2" value={nextStatus} onChange={e=>setNextStatus(e.target.value as SupportStatus)}>{supportStatuses.map(s=><option key={s} value={s}>{t('support.status.'+s)}</option>)}</select></label>{error&&<p role="alert" className="text-danger">{error}</p>}<Button disabled={saving} onClick={()=>void save()}>{t('support.saveStatus')}</Button></DialogContent>}</Dialog>
  </div>;
}
