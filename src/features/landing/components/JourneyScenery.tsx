import { useId } from 'react';

// Three continuous luminous cloud streams, behind the independently laid-out cards.
const ribbons = [
  'M400 205 C310 205 280 58 143 90 C40 112 89 170 180 211 S220 300 132 341 S68 460 144 510',
  'M400 205 C475 154 495 71 402 52 C306 39 321 144 400 205 C472 270 324 308 398 359 S478 454 403 526',
  'M400 205 C495 180 548 52 665 97 C762 135 691 208 606 250 S608 348 694 384 S738 468 655 510',
];
export function JourneyScenery() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const url = (name: string) => 'url(#' + id + name + ')';
  return <svg className="journey-scenery" viewBox="0 0 800 560" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'mist'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5f5ff"/><stop offset=".4" stopColor="#fbf7ff"/><stop offset=".72" stopColor="#c5b8ff"/><stop offset="1" stopColor="#8bdcfc"/></linearGradient>
      <linearGradient id={id+'core'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#43dcf5"/><stop offset=".45" stopColor="#fefaff"/><stop offset="1" stopColor="#ad8aff"/></linearGradient>
      <radialGradient id={id+'cloud'} cx=".4" cy=".18" r=".82"><stop stopColor="#fff"/><stop offset=".5" stopColor="#f3f5ff" stopOpacity=".94"/><stop offset="1" stopColor="#c1ccff" stopOpacity="0"/></radialGradient>
      <radialGradient id={id+'halo'}><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".35" stopColor="#d9b6ff" stopOpacity=".65"/><stop offset="1" stopColor="#b8c8ff" stopOpacity="0"/></radialGradient>
      <filter id={id+'blur'} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter>
      <filter id={id+'soft'} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <ellipse cx="400" cy="205" rx="245" ry="175" fill={url('halo')}/>
    <g fill={url('cloud')}>
      {[[40,90,72],[92,42,66],[151,62,78],[238,203,50],[320,154,63],[498,175,65],[635,50,72],[735,115,90],[45,366,86],[133,413,67],[257,504,90],[535,485,90],[700,432,90],[767,524,82]].map(([x,y,r])=><ellipse key={x} cx={x} cy={y} rx={r} ry={r*.52}/>)}
    </g>
    {ribbons.map((d,i)=><g key={d} fill="none" strokeLinecap="round">
      <path d={d} stroke="#9588ee" strokeWidth="51" opacity=".25" filter={url('blur')}/>
      <path d={d} stroke={url('mist')} strokeWidth="39" opacity=".95" filter={url('soft')}/>
      <path d={d} stroke="#fff" strokeWidth="31" opacity=".83" filter={url('soft')}/>
      <path d={d} stroke={url('core')} strokeWidth="16" opacity=".86"/>
      <path d={d} stroke="#fff" strokeWidth="2" opacity=".64"/>
      <path d={d} stroke="#fff" strokeWidth="5" opacity=".9" strokeDasharray="2 68" className={'journey-flow journey-flow-'+i}/>
      <path d={d} stroke={url('mist')} strokeWidth="43" opacity=".42" strokeDasharray="10 22" filter={url('soft')} className="journey-cloud-current"/>
    </g>)}
    <g fill={url('cloud')} opacity=".85">{[[82,130],[212,177],[305,222],[515,181],[580,210],[735,265],[255,345],[550,385],[395,465],[115,490],[683,490]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'}><ellipse rx="50" ry="18"/><ellipse cx="-20" cy="-10" rx="24" ry="20"/><ellipse cx="9" cy="-15" rx="31" ry="25"/></g>)}</g>
    <g fill="#fff" className="journey-twinkles">{[[85,205],[245,100],[300,255],[515,100],[720,230],[255,450],[550,460],[390,280]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M0-8 Q1-1 8 0 Q1 1 0 8 Q-1 1-8 0 Q-1-1 0-8Z"/>)}</g>
  </svg>;
}

// Original faceted ribbon emblem; no raster brand image or wordmark.
export function JourneyEmblem() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const url = (name: string) => 'url(#' + id + name + ')';
  return <svg className="journey-vector-emblem" viewBox="0 0 220 174" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'top'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e4ffff"/><stop offset=".2" stopColor="#16e2db"/><stop offset=".55" stopColor="#36a9ff"/><stop offset="1" stopColor="#a868ff"/></linearGradient>
      <linearGradient id={id+'front'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#0ce7f0"/><stop offset=".3" stopColor="#2378f9"/><stop offset=".67" stopColor="#7544ef"/><stop offset="1" stopColor="#e276ff"/></linearGradient>
      <linearGradient id={id+'edge'} x1="0" y1="1" x2="1" y2="0"><stop stopColor="#143aa6"/><stop offset=".52" stopColor="#6944d7"/><stop offset="1" stopColor="#f09bff"/></linearGradient>
      <linearGradient id={id+'base'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#efffff"/><stop offset=".32" stopColor="#57e3f0"/><stop offset=".72" stopColor="#9f8cf7"/><stop offset="1" stopColor="#fff"/></linearGradient>
      <radialGradient id={id+'aura'}><stop stopColor="#fff"/><stop offset=".4" stopColor="#f3d3ff" stopOpacity=".8"/><stop offset="1" stopColor="#b5baff" stopOpacity="0"/></radialGradient>
      <filter id={id+'shine'} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <ellipse cx="110" cy="88" rx="108" ry="83" fill={url('aura')}/>
    <g stroke="#fff" strokeLinecap="round" opacity=".62" className="journey-emblem-rays">{Array.from({length:12},(_,i)=><path key={i} d="M110 25V8" transform={'rotate('+(i*30)+' 110 86)'} strokeWidth={i%2?1:2}/>)}</g>
    <g className="journey-emblem-orbits" fill="none">
      <ellipse cx="110" cy="135" rx="91" ry="22" stroke="#cab3ff" strokeWidth="7" filter={url('shine')}/>
      <ellipse cx="110" cy="135" rx="91" ry="22" stroke="#fff" strokeWidth="1.8"/>
      <ellipse cx="110" cy="135" rx="76" ry="15" stroke="#95eaff" strokeWidth="2"/>
      <path d="M32 105 Q110 157 185 98" stroke="#fff" strokeWidth="1.5" opacity=".6"/>
    </g>
    <g className="journey-emblem-float" strokeLinejoin="round">
      <path d="M45 43 119 13 174 40 174 58 99 104 168 92 168 110 102 136 48 116 48 96 118 51 45 66Z" fill={url('front')} stroke="#a2f5ff" strokeWidth="5" opacity=".65" filter={url('shine')}/>
      <path d="M48 124 Q80 106 109 125 Q141 105 172 124 L180 133 Q140 120 110 144 Q78 124 40 137Z" fill={url('base')} stroke="#fff" strokeWidth="1.4"/>
      <path d="M45 43 119 13 174 40 174 58 99 104 168 92 168 110 102 136 48 116 48 96 118 51 45 66Z" fill={url('edge')} stroke="#e5dcff" strokeWidth="1.2"/>
      <path d="M45 43 119 13 174 40 100 76 45 57Z" fill={url('top')} stroke="#d8ffff" strokeWidth="1.5"/>
      <path d="M45 57 100 76 174 40 174 58 101 94 75 85 48 100 48 82 120 47 45 74Z" fill={url('front')} stroke="#c1cfff" strokeWidth="1"/>
      <path d="M48 96 120 52 174 40 174 58 101 104 168 92 102 121Z" fill={url('front')} stroke="#e9edff" strokeWidth="1.2"/>
      <path d="M48 96 102 121 168 92 168 110 102 136 48 116Z" fill={url('top')} stroke="#e6ffff" strokeWidth="1.3"/>
      <path d="M48 43 119 15 170 40 M51 97 102 120 163 94" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".85"/>
      <path d="M50 49 119 22 158 41 101 69Z" fill="#ffffff" opacity=".16"/><path d="M100 76 174 40 M102 121 102 135" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".65"/>
    </g>
    <g fill="#fff" className="journey-twinkles"><path d="M184 20 188 31 199 35 188 39 184 50 180 39 169 35 180 31Z"/><path d="M35 72 38 79 45 82 38 85 35 92 32 85 25 82 32 79Z"/><circle cx="196" cy="85" r="2.5"/><circle cx="26" cy="112" r="2"/></g>
  </svg>;
}
