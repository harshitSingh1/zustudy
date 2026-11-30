import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, LibraryBig, Trophy, CreditCard, Megaphone, LifeBuoy, History, ShieldCheck, Menu, X, ArrowLeft } from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { cn } from '@/lib/utils/cn';
export const ADMIN_GROUPS = [
 {label:'Workspace',items:[{to:ROUTES.admin,label:'Overview',icon:LayoutDashboard},{to:ROUTES.adminUsers,label:'Student management',icon:Users}]},
 {label:'Learning',items:[{to:ROUTES.adminQuestionBank,label:'Academic content',icon:LibraryBig},{to:ROUTES.adminLeague,label:'Competitions',icon:Trophy}]},
 {label:'Business',items:[{to:ROUTES.adminCommerce,label:'Commerce',icon:CreditCard},{to:ROUTES.adminNotifications,label:'Notifications',icon:Megaphone},{to:ROUTES.adminSupport,label:'Support inbox',icon:LifeBuoy}]},
 {label:'Governance',items:[{to:ROUTES.adminAuditLogs,label:'Audit trail',icon:History}]},
] as const;
export function AdminWorkspaceLayout(){
 const location=useLocation();const email=useAdminStore(s=>s.adminEmail);const [open,setOpen]=useState(false);
 const content=location.pathname.startsWith('/app/admin/questions/')||location.pathname.startsWith(ROUTES.adminQuestionBank);
 return <div className="grid min-w-0 gap-5 xl:grid-cols-[220px_minmax(0,1fr)]">
 <aside className="min-w-0 xl:sticky xl:top-20 xl:self-start"><div className="rounded-2xl border border-border bg-surface p-3 shadow-sm">
 <div className="flex items-center gap-2 px-2 py-3"><div className="rounded-xl bg-indigo-600 p-2 text-white"><ShieldCheck className="size-5"/></div><div className="min-w-0 flex-1"><p className="font-black">ZUSTUDY</p><p className="text-xs text-foreground-muted">Admin workspace</p></div><button type="button" aria-label="Toggle admin navigation" aria-expanded={open} onClick={()=>setOpen(!open)} className="p-2 xl:hidden">{open?<X className="size-5"/>:<Menu className="size-5"/>}</button></div>
 <nav aria-label="Admin Center Navigation" className={cn('space-y-4',!open&&'hidden xl:block')}>{ADMIN_GROUPS.map(group=><div key={group.label}><p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-foreground-muted">{group.label}</p>{group.items.map(({to,label,icon:Icon})=>{const active=to===ROUTES.admin?location.pathname===to:to===ROUTES.adminQuestionBank?content:location.pathname.startsWith(to);return <NavLink key={to} to={to} end={to===ROUTES.admin} onClick={()=>setOpen(false)} aria-current={active?'page':undefined} className={cn('flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold',active?'bg-indigo-600 text-white':'text-foreground-soft hover:bg-surface-hover')}><Icon className="size-4 shrink-0"/>{label}</NavLink>})}</div>)}<div className="border-t border-border pt-3"><p className="truncate px-2 text-xs text-foreground-muted" title={email??''}>{email}</p><NavLink to={ROUTES.dashboard} className="flex items-center gap-2 px-2 py-2 text-xs font-semibold"><ArrowLeft className="size-4"/> Student dashboard</NavLink></div></nav>
 </div></aside><main className="min-w-0"><Outlet/></main></div>;
}
