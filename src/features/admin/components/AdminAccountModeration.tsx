import { useEffect, useState } from 'react';
import { Ban, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getAccountModerationStatus, moderateAccount, type AccountModerationStatus, type ModerationAction } from '@/services/admin/adminUserModerationService';

export function AdminAccountModeration({ userId, name, onChanged }: { userId: string; name: string; onChanged: (deleted: boolean) => void }) {
  const [status, setStatus] = useState<AccountModerationStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<ModerationAction | null>(null);
  const [reason, setReason] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus(null); setLoading(true); setError('');
    void getAccountModerationStatus(userId).then(value => { if (active) setStatus(value); })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : 'Unable to check account status.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId, refresh]);
  function open(next: ModerationAction) {
    setReason(''); setConfirmation(''); setError(''); setNotice(''); setAction(next);
  }
  async function submit() {
    if (!action || !status || status.protectedAccount || busy || reason.trim().length < 3 || (action === 'delete' && confirmation !== 'DELETE')) return;
    setBusy(true); setError('');
    try {
      const result = await moderateAccount(userId, action, reason.trim(), confirmation);
      setAction(null);
      setNotice(result.auditWarning ? 'Account changed, but final audit logging failed. Review the requested audit entry.' : 'Account updated successfully.');
      if (action === 'delete') setStatus(null);
      else setRefresh(n => n + 1);
      onChanged(action === 'delete');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account operation failed.');
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Account moderation</h3>
        {status && <span className={status.banned ? 'text-xs font-semibold text-rose-600' : 'text-xs font-semibold text-teal-600'}>{status.banned ? 'Banned' : 'Not banned'}</span>}
      </div>
      {loading && <p className="text-xs text-foreground-soft">Checking account status…</p>}
      {status?.protectedAccount && <p className="text-xs text-foreground-soft">Protected administrator account.</p>}
      {status && !status.protectedAccount && <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={busy} onClick={() => open(status.banned ? 'unban' : 'ban')}>{status.banned ? <ShieldCheck className="size-4"/> : <Ban className="size-4"/>}{status.banned ? 'Unban user' : 'Ban user'}</Button>
        <Button variant="destructive" size="sm" disabled={busy} onClick={() => open('delete')}><Trash2 className="size-4"/>Delete user</Button>
      </div>}
      {!action && error && <p role="alert" className="text-xs text-rose-600">{error} <button type="button" className="underline" onClick={() => setRefresh(n => n + 1)}>Retry</button></p>}
      {notice && <p role="status" className="text-xs text-foreground-soft">{notice}</p>}
      <Dialog open={action !== null} onOpenChange={value => { if (!value && !busy) setAction(null); }}>
        <DialogContent hideClose={busy}>
          <DialogHeader>
            <DialogTitle>{action === 'delete' ? 'Permanently delete' : action === 'ban' ? 'Ban' : 'Unban'} {name}</DialogTitle>
            <DialogDescription>{action === 'delete' ? 'This permanently deletes the cloud authentication account and may remove linked student records. It cannot be undone. Existing payment or database constraints may prevent deletion.' : action === 'ban' ? 'Blocks future sign-ins and refreshes while the ban remains active. Previously issued access tokens may remain valid until expiry. Study data is retained.' : 'Allows this account to sign in again.'}</DialogDescription>
          </DialogHeader>
          <label className="space-y-1 text-sm">Administrative reason<textarea className="block w-full rounded-lg border border-border bg-background p-3" value={reason} maxLength={500} rows={3} onChange={e => setReason(e.target.value)} disabled={busy}/></label>
          {action === 'delete' && <label className="space-y-1 text-sm">Type DELETE to confirm<input className="block w-full rounded-lg border border-border bg-background p-3" value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={busy}/></label>}
          {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Cancel</Button>
            <Button variant={action === 'unban' ? 'primary' : 'destructive'} loading={busy} disabled={reason.trim().length < 3 || (action === 'delete' && confirmation !== 'DELETE')} onClick={() => void submit()}>Confirm {action}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
