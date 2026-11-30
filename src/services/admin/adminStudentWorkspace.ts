import { getSupabaseClient } from '@/lib/supabase/client';
export type StudentWorkspaceSection='identity'|'practice'|'study'|'matches'|'leagues'|'rating'|'orders'|'payments'|'coins'|'membership'|'security';
export type WorkspaceResult={profile?:Record<string,unknown>|null;avatar?:unknown;rating?:Record<string,unknown>|null;summary?:Record<string,unknown>|null;rows?:Record<string,unknown>[]};
export async function readStudentWorkspace(userId:string,section:StudentWorkspaceSection,offset=0):Promise<WorkspaceResult>{
 const client=getSupabaseClient();if(!client)throw new Error('Cloud connection required');
 const before=await client.auth.getUser();if(before.error||!before.data.user)throw new Error('Sign in required');
 const rpc=client.rpc.bind(client) as unknown as (name:string,args:Record<string,unknown>)=>Promise<{data:unknown;error:{message:string}|null}>;
 const {data,error}=await rpc('admin_student_workspace',{p_user_id:userId,p_section:section,p_offset:offset});
 if(error||!data||typeof data!=='object')throw new Error(error?.message??'Workspace unavailable');
 const after=await client.auth.getUser();if(after.error||after.data.user?.id!==before.data.user.id)throw new Error('Account changed');
 return data as WorkspaceResult;
}
