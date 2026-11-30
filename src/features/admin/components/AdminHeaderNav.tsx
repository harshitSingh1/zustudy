import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '@/lib/constants/routes';
import { ADMIN_GROUPS } from './AdminWorkspaceLayout';
import { cn } from '@/lib/utils/cn';
export function AdminHeaderNav(){
 const {pathname}=useLocation();const content=pathname.startsWith(ROUTES.adminQuestionBank)||pathname.startsWith('/app/admin/questions/');
 const active=ADMIN_GROUPS.flatMap(g=>[...g.items]).find(item=>item.to!==ROUTES.admin&&pathname.startsWith(item.to));
 return <header className="space-y-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">Administration</p><h1 className="text-2xl font-black tracking-tight">{content?'Academic content':active?.label??'Platform overview'}</h1></div>{content&&<nav aria-label="Academic content navigation" className="flex flex-wrap gap-2 border-b border-border pb-3">{[{to:ROUTES.adminQuestionBank,label:'Question library'},{to:ROUTES.adminQuestionTaxonomy,label:'Subjects, topics & exams'},{to:ROUTES.adminQuestionImport,label:'Bulk import'},{to:ROUTES.adminQuestionNew,label:'Add question'}].map(item=><Link key={item.to} to={item.to} aria-current={pathname===item.to?'page':undefined} className={cn('rounded-lg px-3 py-2 text-xs font-bold',pathname===item.to?'bg-indigo-600 text-white':'border border-border bg-surface hover:bg-surface-hover')}>{item.label}</Link>)}</nav>}</header>;
}
