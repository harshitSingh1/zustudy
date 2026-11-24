import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getSupabaseClient } from '@/lib/supabase/client';

type Template = { template_id: string; subject_code: string; difficulty: string; topic_code: string; estimated_seconds: number };
type Config = { enabled: boolean; disabled_templates: string[]; updated_at: string; templates: Template[] };
type Preview = { statement_en: string; statement_hi: string; options_json: { letter: string; text_en: string; text_hi: string }[]; correct_option: string; explanation_en: string; explanation_hi: string };
async function request<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Server connection unavailable');
  const rpc = client.rpc.bind(client) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
  const { data, error } = await rpc(name, args);
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Empty server response');
  return data as T;
}
export function AdminDynamicKnockoutSection() {
  const [config, setConfig] = useState<Config | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [disabled, setDisabled] = useState<string[]>([]);
  const [subject, setSubject] = useState('SM');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewId, setPreviewId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const apply = (c: Config) => { setConfig(c); setEnabled(c.enabled); setDisabled(c.disabled_templates); };
  const reload = async () => {
    setBusy(true); setError(''); setMessage('');
    try { apply(await request<Config>('admin_get_knockout_v2_config')); }
    catch(e) { setError(e instanceof Error ? e.message : 'Unable to load configuration'); }
    finally { setBusy(false); }
  };
  useEffect(() => { void reload(); }, []);
  const save = async () => {
    if (!config || busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      apply(await request<Config>('admin_set_knockout_v2_config', { p_enabled: enabled, p_disabled: disabled, p_expected_updated_at: config.updated_at }));
      setMessage('Saved. Changes apply to new matches only.');
    } catch(e) { setError(e instanceof Error ? e.message : 'Save failed'); }
    finally { setBusy(false); }
  };
  const showPreview = async (id: string) => {
    setBusy(true); setError(''); setPreview(null); setPreviewId(id);
    try { setPreview(await request<Preview>('admin_preview_knockout_v2', { p_template: id })); }
    catch(e) { setError(e instanceof Error ? e.message : 'Preview failed'); }
    finally { setBusy(false); }
  };
  const quota = (code: string) => code === 'SM' ? 5 : code === 'QA' ? 6 : 4;
  const remaining = (t: Template) => config?.templates.filter(x => x.subject_code === t.subject_code && x.difficulty === t.difficulty && !disabled.includes(x.template_id)).length ?? 0;
  const changed = config && (enabled !== config.enabled || [...disabled].sort().join(',') !== [...config.disabled_templates].sort().join(','));
  return <Card className="space-y-4 border border-border bg-surface p-5" data-testid="admin-dynamic-knockout">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="font-black">Dynamic Knockout Question Engine</h3><p className="text-xs text-text-secondary">Server-owned configuration · 15 questions · 120 seconds · 5 Speed Maths / 6 Quant / 4 Reasoning</p></div>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => void reload()}>Reload</Button>
    </div>
    {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
    {message && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{message}</p>}
    {config && <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={enabled} disabled={busy} onChange={e => setEnabled(e.target.checked)} /> Enable dynamic questions for new matches</label>
        <span className="text-sm">{config.enabled ? 'Server: enabled' : 'Server: disabled'}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {[['SM','Speed Maths'],['QA','Quantitative Aptitude'],['VR','Reasoning']].map(([code,label]) => <Button key={code} size="sm" variant={subject === code ? 'primary' : 'outline'} onClick={() => setSubject(code)}>{label} ({config.templates.filter(t => t.subject_code === code && !disabled.includes(t.template_id)).length})</Button>)}
      </div>
      <div className="max-h-80 overflow-y-auto rounded-lg border border-border">
        {config.templates.filter(t => t.subject_code === subject).map(t => {
          const active = !disabled.includes(t.template_id);
          return <div key={t.template_id} className="flex items-center justify-between gap-2 border-b border-border p-2 text-sm">
            <label className="flex min-w-0 items-center gap-2"><input type="checkbox" checked={active} disabled={busy || (active && remaining(t) <= quota(t.subject_code))} onChange={e => setDisabled(prev => e.target.checked ? prev.filter(id => id !== t.template_id) : [...prev,t.template_id])}/><span>{t.template_id.replace(/_/g,' ')}<span className="block text-xs text-text-secondary">{t.topic_code} · {t.difficulty} · {t.estimated_seconds}s</span></span></label>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void showPreview(t.template_id)}>Preview</Button>
          </div>;
        })}
      </div>
      <p className="text-xs text-text-secondary">Minimum template counts are enforced by the database for every subject and difficulty. Previews never use a real match's seed or questions.</p>
      {preview && <div className="space-y-2 rounded-lg border border-border p-3">
        <div className="flex justify-between gap-2"><h4 className="font-semibold">{previewId.replace(/_/g,' ')}</h4><Button size="sm" variant="outline" disabled={busy} onClick={() => void showPreview(previewId)}>New variant</Button></div>
        <p>{preview.statement_en}</p><p>{preview.statement_hi}</p>
        {preview.options_json.map(o => <p key={o.letter} className={o.letter === preview.correct_option ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-sm'}>{o.letter}. {o.text_en}{o.text_hi !== o.text_en ? ' / ' + o.text_hi : ''}</p>)}
        <p className="text-sm">{preview.explanation_en}</p><p className="text-sm">{preview.explanation_hi}</p>
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm">{config.templates.length-disabled.length}/{config.templates.length} active templates</p><Button disabled={!changed || busy} onClick={() => void save()}>{busy ? 'Working…' : 'Save configuration'}</Button></div>
    </>}
  </Card>;
}
