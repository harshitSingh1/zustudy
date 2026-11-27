import React, {useId} from 'react';
import { DoorOpen, Users, Clock, BookOpen, Sparkles } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import type { CommunityOverviewMetrics } from '../types/community';
import './communityPremium.css';

export function CommunitySquadArtwork(){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const paint=(n:string)=>'url(#community-'+id+'-'+n+')';
 return <svg viewBox="0 0 320 180" className="community-squad-art" aria-hidden="true">
 <defs>{([['violet','#d8c7ff','#7958ed','#342080'],['blue','#b7f5ff','#4199ed','#20438c'],['gold','#fff0b6','#ffb74d','#a45d23']] as const).map(([n,a,b,c])=><linearGradient key={n} id={'community-'+id+'-'+n} x1="10%" y1="0%" x2="90%" y2="100%"><stop stopColor={a}/><stop offset=".48" stopColor={b}/><stop offset="1" stopColor={c}/></linearGradient>)}</defs>
 <g fill="none" stroke="#a5b4fc" opacity=".22"><ellipse cx="160" cy="140" rx="140" ry="28"/><ellipse cx="160" cy="140" rx="108" ry="19"/><path d="M53 140 160 73 267 140 160 166Z"/></g>
 <path d="M79 111 160 81 241 111V129L160 162 79 129Z" fill="#171e42" stroke="#818cf8"/><path d="m79 111 81-30 81 30-81 33Z" fill="#34336a" stroke="#b2a8ff"/>
 <path d="M58 77 160 50 262 77M58 77l102 45 102-45" fill="none" stroke="#c4b5fd" strokeDasharray="4 6" opacity=".6"/>
 {([['blue',58,79],['gold',262,79],['violet',160,55]] as const).map(([tone,x,y],i)=><g key={tone} transform={`translate(${x} ${y})`}><g className="community-art-float" style={{animationDelay:i*-1.4+'s'}}><rect x="-34" y="-34" width="68" height="68" rx="21" transform="translate(4 6)" fill="#11162c" stroke={paint(tone)}/><rect x="-34" y="-34" width="68" height="68" rx="21" fill={paint(tone)} stroke="#ffffff88" strokeWidth="1.5"/><rect x="-29" y="-29" width="58" height="58" rx="17" fill="none" stroke="#ffffff44"/><circle cy="-10" r="10" fill="#fff" opacity=".93"/><path d="M-19 20V13Q-19 0 0 0Q19 0 19 13V20Z" fill="#fff" opacity=".93"/></g></g>)}
 <g transform="translate(160 131)"><path d="M-25-12Q-10-16 0-7Q10-16 25-12V8Q10 5 0 14Q-10 5-25 8Z" fill="#e0e7ff" stroke="#8b83ff" strokeWidth="1.5"/><path d="M0-7V14" stroke="#6366f1" strokeWidth="2"/></g>
 {[[30,35],[291,44],[111,22],[211,25]].map(([x,y],i)=><path key={i} className="community-art-spark" style={{animationDelay:i*.6+'s'}} d={`M${x} ${y-6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`} fill={i%2?'#fde68a':'#a5f3fc'}/>)}
 </svg>;
}

interface CommunityHeaderProps {metrics: CommunityOverviewMetrics;}
export const CommunityHeader: React.FC<CommunityHeaderProps> = ({metrics})=>{
 const {t}=useTranslation();
 const items=[
 {Icon:DoorOpen,label:t('community.metrics.myRooms')||'My Rooms',sub:t('community.metrics.myRoomsSub')||'Hosted by you',value:metrics.createdRoomsCount,tone:'violet'},
 {Icon:Users,label:t('community.metrics.joined')||'Joined',sub:t('community.metrics.joinedSub')||'Active squads',value:metrics.joinedRoomsCount,tone:'blue'},
 {Icon:Clock,label:t('community.metrics.studyTime')||'Study Time',sub:t('community.metrics.studyTimeSub')||'In Study Rooms',value:metrics.totalRoomStudyMinutes+'m',tone:'green'},
 {Icon:BookOpen,label:t('community.metrics.subjects')||'Subjects',sub:t('community.metrics.subjectsSub')||'Distinct enrolled',value:metrics.distinctRoomSubjectsCount,tone:'gold'}
 ];
 return <section className="community-hero relative isolate overflow-hidden rounded-[24px] border border-indigo-400/20 p-4 text-white sm:p-6">
 <div className="community-hero-grid" aria-hidden="true"/>
 <div className="relative grid items-center gap-3 sm:grid-cols-[1fr_240px] lg:grid-cols-[1fr_280px]">
 <div className="min-w-0 space-y-2"><span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300/30 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-indigo-100"><Sparkles className="size-3.5"/>{t('community.badge')||'Study Community'}</span><h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl">{t('community.title')||'Find your study squad.'}</h1><p className="max-w-xl text-sm leading-relaxed text-indigo-100/85">{t('community.subtitle')||'Join multiplayer Pomodoro Study Rooms, synchronise your focus cycles, track real study minutes, and conquer exams together.'}</p></div>
 <div className="hidden sm:block"><CommunitySquadArtwork/></div>
 </div>
 <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">{items.map(({Icon,label,sub,value,tone})=><div key={tone} className="community-metric min-w-0 rounded-2xl border border-white/15 bg-white/5 p-2.5 sm:p-3"><div className="flex items-center gap-2"><span className={`community-gem community-gem-${tone}`}><Icon className="size-5"/></span><div className="min-w-0"><p className="break-words text-[11px] font-semibold text-indigo-100">{label}</p><p className="text-2xl font-black leading-tight tabular-nums text-white">{value}</p></div></div><p className="mt-2 text-[10px] text-indigo-200/90">{sub}</p></div>)}</div>
 </section>;
};
