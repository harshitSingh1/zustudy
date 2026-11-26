import {useId} from 'react';

export function KnockoutLobbyArtwork({hindi=false}:{hindi?:boolean}){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const p=(name:string)=>'url(#arena-'+id+'-'+name+')';
 const shield='M0 -62 49 -40 45 15 Q40 48 0 69 Q-40 48 -45 15L-49 -40Z';
 return <div className="ko-art" aria-hidden="true">
 <div className="ko-grid"/><div className="ko-halo"/>
 <svg viewBox="0 0 480 340" className="ko-battle-svg" fill="none">
 <defs>
 {([['blue','#b5f5ff','#398af6','#26245e'],['gold','#fff5b3','#ffad36','#a43d16'],['metal','#faf6ff','#b0b5ef','#37375b'],['floor','#2a2f63','#11182e','#080d1b']] as const).map(([n,a,b,c])=><linearGradient key={n} id={'arena-'+id+'-'+n} x1="10%" y1="0%" x2="90%" y2="100%"><stop stopColor={a}/><stop offset=".45" stopColor={b}/><stop offset="1" stopColor={c}/></linearGradient>)}
 <radialGradient id={'arena-'+id+'-glow'}><stop stopColor="#7f74ff" stopOpacity=".6"/><stop offset="1" stopColor="#7f74ff" stopOpacity="0"/></radialGradient>
 </defs>
 <ellipse cx="240" cy="178" rx="220" ry="152" fill={p('glow')}/>
 <g stroke="#818cf8" opacity=".28"><ellipse cx="240" cy="252" rx="211" ry="62" strokeWidth="1.2" strokeDasharray="8 12"/><ellipse cx="240" cy="252" rx="185" ry="46"/><path d="M29 252H451M240 190V314M78 212 402 292M402 212 78 292"/></g>
 <path d="M33 250Q240 337 447 250v16Q240 355 33 266Z" fill="#0c1125" stroke="#424777"/>
 <ellipse cx="240" cy="249" rx="207" ry="56" fill={p('floor')} stroke="#676fc7" strokeWidth="1.5"/>
 <ellipse cx="240" cy="249" rx="188" ry="43" stroke="#7c83ff" strokeOpacity=".4"/>
 {([['blue',123,-9,'Σ×'],['gold',357,9,'√%']] as const).map(([theme,x,rotation,label],i)=><g key={theme} transform={`translate(${x} 174)`}>
 <ellipse cy="85" rx="63" ry="16" fill={i?'#ffb13d':'#45c8ff'} opacity=".17"/>
 <path d="M-58 70 0 91 58 70V87L0 109-58 87Z" fill="#141b38" stroke={p(theme)} strokeWidth="1.8"/>
 <path d="m-58 70 58-22 58 22-58 22Z" fill={p('floor')} stroke={p(theme)} strokeWidth="2.5"/>
 <ellipse cy="72" rx="32" ry="10" fill={p(theme)} opacity=".35"/>
 <g className={i?'ko-float-right':'ko-float-left'}>
 <g transform={`rotate(${rotation})`}>
 <path d={shield} transform="translate(7 7)" fill="#101730" stroke={p(theme)} strokeWidth="3"/>
 <path d={shield} fill={p(theme)} stroke={i?'#ffeab5':'#b9f3ff'} strokeWidth="2.8"/>
 <path d={shield} transform="scale(.83)" fill="#111a3a" fillOpacity=".52" stroke="#fff" strokeOpacity=".38" strokeWidth="1.4"/>
 <path d="M0-62-49-40-45 15Q-40 48 0 69V-62Z" fill="#fff" opacity=".08"/>
 <path d="M-33-33 0-48 33-33" stroke="#fff" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round"/>
 <text y="14" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="35" fontFamily="system-ui,sans-serif">{label}</text>
 <path d="M-17 30H17" stroke="#fff" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round"/>
 </g></g>
 <rect x="-43" y="115" width="86" height="24" rx="12" fill="#11182e" stroke={i?'#ffad36':'#57d8ff'}/>
 <text y="131" textAnchor="middle" fill={i?'#ffe5aa':'#b5f5ff'} fontSize="11" fontWeight="800">{i?(hindi?'प्रतिद्वंद्वी':'RIVAL'):(hindi?'आप':'YOU')}</text>
 </g>)}
 <g transform="translate(240 169)"><path className="ko-bolt" d="M9-83-24-8H-1L-12 81 29-1H5Z" fill="#ffd36e" opacity=".9"/><circle cy="4" r="40" fill="#090e20" stroke="#ffbc52" strokeWidth="3"/><circle r="34" fill={p('floor')} stroke="#ffdc97" strokeWidth="2"/><text y="10" textAnchor="middle" fill="#fff2c1" fontSize="28" fontWeight="900" fontStyle="italic">VS</text></g>
 {[[42,72],[420,83],[72,140],[401,147],[179,45],[300,49]].map(([x,y],i)=><path className="ko-spark" key={i} style={{animationDelay:i*.4+'s'}} d={`M${x} ${y-6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`} fill={i%2?'#ffd36e':'#a5f3fc'}/>)}
 </svg></div>;
}
