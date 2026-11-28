import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSupabaseClientForTesting, type TypedSupabaseClient } from '@/lib/supabase/client';
import { submitSupportRequest, listSupportRequests, updateSupportStatus } from '@/features/help/supportService';
import { readFileSync } from 'node:fs';
const draft={name:' Test Student ',email:'student@example.com',category:'technical',subject:'Login issue',message:'Unable to open the dashboard.'};
afterEach(()=>setSupabaseClientForTesting(null));
describe('support backend integration',()=>{
  it('submits through the guarded RPC and returns only the actual backend receipt',async()=>{
    const rpc=vi.fn().mockResolvedValue({data:'ticket-1',error:null});
    setSupabaseClientForTesting({rpc} as unknown as TypedSupabaseClient);
    expect(await submitSupportRequest(draft)).toBe('ticket-1');
    expect(rpc).toHaveBeenCalledWith('submit_support_request',{p_name:'Test Student',p_email:draft.email,p_category:draft.category,p_subject:draft.subject,p_message:draft.message});
  });
  it('rejects failed or throttled submissions rather than faking a success',async()=>{
    const rpc=vi.fn().mockResolvedValue({data:null,error:{code:'P0001'}});
    setSupabaseClientForTesting({rpc} as unknown as TypedSupabaseClient);
    await expect(submitSupportRequest(draft)).rejects.toThrow('rate_limited');
  });
  it('loads a paginated filtered inbox and persists status changes',async()=>{
    const query={select:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),range:vi.fn().mockResolvedValue({data:[{id:'ticket-1'}],count:21,error:null}),update:vi.fn().mockReturnThis(),single:vi.fn().mockResolvedValue({data:{id:'ticket-1'},error:null})};
    setSupabaseClientForTesting({from:vi.fn().mockReturnValue(query)} as unknown as TypedSupabaseClient);
    expect(await listSupportRequests('new',1)).toEqual({rows:[{id:'ticket-1'}],total:21});
    expect(query.eq).toHaveBeenCalledWith('status','new');
    expect(query.range).toHaveBeenCalledWith(20,39);
    await updateSupportStatus('ticket-1','resolved');
    expect(query.update).toHaveBeenCalledWith({status:'resolved'});
  });
  it('restricts inbox reads and writes to admins at the database boundary',()=>{
    const sql=readFileSync('supabase/migrations/20261128000001_support_requests.sql','utf8');
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('FOR SELECT TO authenticated USING (public.is_admin())');
    expect(sql).toContain('FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())');
    expect(sql).toContain('GRANT SELECT, UPDATE(status)');
    expect(sql).toContain('pg_advisory_xact_lock');
    expect(sql).toContain('v_user uuid:=auth.uid()');
  });
});
