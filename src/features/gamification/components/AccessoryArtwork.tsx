import { useId } from 'react';
import type { StudentAvatarConfig } from '@/types/domain';

type Props = {kind:'glasses';item:StudentAvatarConfig['glasses']} | {kind:'headwear';item:StudentAvatarConfig['headwear']} | {kind:'accessory';item:StudentAvatarConfig['accessory']};

/** Lightweight, dimensional collectible thumbnails. Labels remain on the parent button for accessibility. */
export function AccessoryArtwork({kind,item}:Props){
 const id='acc-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const p=(name:string)=>'url(#'+id+'-'+name+')';
 const gold=p('gold'), steel=p('steel'), blue=p('blue'), purple=p('purple'), green=p('green'), glass=p('glass');
 const star='M60 17 68 37 90 39 73 54 78 75 60 63 42 75 47 54 30 39 52 37Z';
 return <svg viewBox="0 0 120 96" aria-hidden="true" className="h-10 w-12 shrink-0 sm:h-11 sm:w-14 overflow-visible drop-shadow-md transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105 motion-reduce:transform-none">
 <defs>
 {([['gold','#fff5bd','#f6b93d','#925016'],['steel','#a8b9d4','#475569','#101827'],['blue','#a5f3fc','#0ea5e9','#164e9b'],['purple','#e9d5ff','#a855f7','#4c1d95'],['green','#bbf7d0','#22c55e','#065f46'],['glass','#e0f2fe','#7dd3fc','#e0f2fe'],['ruby','#ffe4e6','#e11d48','#881337'],['pearl','#ffffff','#cbd5e1','#64748b']] as const).map(([n,a,b,c])=><linearGradient key={n} id={id+'-'+n} x1="0%" y1="0%" x2="85%" y2="100%"><stop stopColor={a}/><stop offset=".45" stopColor={b}/><stop offset="1" stopColor={c}/></linearGradient>)}
 <radialGradient id={id+'-shadow'}><stop stopColor="#111827" stopOpacity=".25"/><stop offset="1" stopColor="#111827" stopOpacity="0"/></radialGradient>
 </defs>
 <ellipse cx="60" cy="83" rx="45" ry="9" fill={p('shadow')}/>
 {item==='none' ? <g><circle cx="60" cy="43" r="27" fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="4"/><path d="M41 24 79 62" stroke="currentColor" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round"/></g> :
 kind==='glasses' ? <g strokeLinecap="round" strokeLinejoin="round">
 <path d="M13 39 5 29 11 27 M107 39 115 29 109 27" fill="none" stroke={steel} strokeWidth="5"/>
 <path d="M50 43 Q60 34 70 43" stroke={item==='scholar_gold'?gold:steel} strokeWidth="5" fill="none"/>
 {[32,88].map(cx=><g key={cx}>{item==='round_frames'||item==='scholar_gold'?<ellipse cx={cx} cy="45" rx="20" ry="21" fill={glass} fillOpacity=".24" stroke={item==='scholar_gold'?gold:steel} strokeWidth="5"/>:<rect x={cx-23} y="29" width="46" height="32" rx={item==='blue_light_shield'?10:5} fill={glass} fillOpacity={item==='blue_light_shield'?'.55':'.22'} stroke={item==='blue_light_shield'?blue:steel} strokeWidth="5"/>}<path d={`M${cx-13} 36 Q${cx-5} 28 ${cx+4} 33`} stroke="#fff" opacity=".85" strokeWidth="2.4" fill="none"/></g>)}</g> :
 kind==='headwear' ? item==='focus_headphones'?<g><path d="M24 49V41a36 36 0 0 1 72 0v8" fill="none" stroke={steel} strokeWidth="12"/><path d="M28 37Q60 1 92 37" fill="none" stroke={blue} strokeWidth="5"/>{[17,80].map(x=><g key={x}><rect x={x} y="40" width="23" height="36" rx="10" fill={steel}/><rect x={x+4} y="45" width="12" height="24" rx="6" fill={blue}/></g>)}</g>:
 item==='scholar_cap'?<g><path d="M32 39v23q28 20 56 0V39" fill={steel}/><path d="M8 32 60 10 112 32 60 54Z" fill={steel} stroke="#64748b" strokeWidth="1.5"/><path d="m61 32 40 8v28" fill="none" stroke={gold} strokeWidth="3"/><path d="M97 66h8l3 12H94Z" fill={gold}/></g>:
 item==='warm_beanie'?<g><path d="M23 61Q20 20 60 19Q100 20 97 61Z" fill={gold}/><circle cx="60" cy="17" r="9" fill={gold}/>{[37,48,60,72,83].map(x=><path key={x} d={`M60 25 Q${x} 34 ${x} 60`} stroke="#92400e" strokeOpacity=".35" fill="none" strokeWidth="2"/>)}<rect x="19" y="55" width="82" height="18" rx="7" fill={gold}/>{Array.from({length:12},(_,i)=><path key={i} d={`M${27+i*6} 58v12`} stroke="#92400e" strokeOpacity=".4"/>)}</g>:
 <g><path d="M20 34Q24 70 60 72Q96 70 100 34" fill="none" stroke={gold} strokeWidth="4"/>{[0,1,2,3,4].map(i=><g key={i}>{[1,-1].map(sign=><ellipse key={sign} cx={60+sign*(10+i*7)} cy={67-i*8} rx="5" ry="12" transform={`rotate(${sign*(48-i*7)} ${60+sign*(10+i*7)} ${67-i*8})`} fill={green}/>)}</g>)}<circle cx="60" cy="71" r="6" fill={gold}/></g> :
 item==='fountain_pen'?<g transform="rotate(32 60 45)"><rect x="51" y="18" width="18" height="51" rx="7" fill={steel}/><rect x="51" y="18" width="18" height="11" rx="5" fill={gold}/><path d="M51 66 60 84 69 66Z" fill={gold}/><path d="M60 70v10M65 31v21" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round"/></g>:
 item==='star_pin'?<g><path d={star} transform="translate(0 5)" fill="#93501c"/><path d={star} fill={gold} stroke="#ffedb0" strokeWidth="2"/><path d="M60 17v31L30 39 52 37Z" fill="#fff" opacity=".3"/></g>:
 item==='compass_badge'?<g><circle cx="60" cy="48" r="34" fill={gold}/><circle cx="60" cy="44" r="29" fill={blue} stroke="#dff8ff" strokeWidth="2"/><circle cx="60" cy="44" r="23" fill="none" stroke="#fff" strokeDasharray="2 5"/><path d="m60 18 9 26-9 26-9-26Z" fill="#fff4d4"/><path d="m60 18 9 26-9 3Z" fill="#ef4444"/><circle cx="60" cy="44" r="4" fill={gold}/></g>:
 item==='owl_emblem'?<g><path d="M27 20 43 29Q60 18 77 29L93 20 88 56Q81 77 60 78Q39 77 32 56Z" fill={gold} stroke="#fff0b0" strokeWidth="2"/>{[46,74].map(x=><g key={x}><circle cx={x} cy="44" r="13" fill={steel}/><circle cx={x} cy="44" r="7" fill="#fff4ce"/><circle cx={x} cy="44" r="3.5" fill="#172033"/></g>)}<path d="m60 49-7 8h14Z" fill="#8b4513"/></g>:
 item==='grandmaster_crest'?<g><path d="m60 11 34 14-5 35-29 23-29-23-5-35Z" fill={gold} stroke="#fff0b0" strokeWidth="2"/><path d="m60 22 23 10-4 23-19 17-19-17-4-23Z" fill={steel}/><path d="m44 37 8 8 8-14 8 14 8-8-4 19H48Z" fill={gold}/></g>:
 item==='royal_scholar_brooch'?<g><path d="M60 9 68 24 84 18 86 36 102 44 86 52 84 70 68 64 60 81 52 64 36 70 34 52 18 44 34 36 36 18 52 24Z" fill={gold} stroke="#fff0b0" strokeWidth="1.8"/><circle cx="60" cy="44" r="23" fill={purple} stroke="#fde68a" strokeWidth="2"/><path d="M60 22 78 37 71 59 49 59 42 37Z" fill={p('ruby')}/><path d="M60 22 60 43 42 37Z" fill="#fff" opacity=".55"/><path d="M60 43 78 37 71 59Z" fill="#4c0519" opacity=".5"/><path d="M60 12v6M60 70v7M23 44h7M90 44h7" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></g>:
 item==='starlight_particles'?<g><path d="M60 13 66 33 87 38 66 44 60 65 54 44 33 38 54 33Z" fill={p('pearl')} stroke="#f8fafc" strokeWidth="1.5"/><path d="M60 13 60 38 33 38 54 33Z" fill="#fff"/><path d="M60 38 87 38 66 44 60 65Z" fill={blue}/>{[[24,19,10],[93,24,12],[26,65,8],[89,71,9]].map(([x,y,r],i)=><path key={i} d={`M${x} ${y-r}l${r*.25} ${r*.75} ${r*.75} ${r*.25} -${r*.75} ${r*.25} -${r*.25} ${r*.75} -${r*.25} -${r*.75} -${r*.75} -${r*.25} ${r*.75} -${r*.25}Z`} fill={i%2?purple:gold}/>)}</g>:
 <g><circle cx="60" cy="44" r="27" fill={purple} stroke="#c4b5fd" strokeWidth="1.5"/><path d="M38 29Q60 15 80 33Q63 27 41 45Z" fill="#fff" opacity=".3"/><ellipse cx="60" cy="44" rx="48" ry="13" transform="rotate(-25 60 44)" stroke={blue} strokeWidth="5" fill="none"/><ellipse cx="60" cy="44" rx="45" ry="13" transform="rotate(-25 60 44)" stroke="#e0f2fe" strokeWidth="1" fill="none"/><circle cx="99" cy="25" r="7" fill={p('pearl')}/><circle cx="24" cy="63" r="5" fill={gold}/></g>}

 </svg>;
}
