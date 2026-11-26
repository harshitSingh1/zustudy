import { useId } from 'react';

// Three continuous luminous cloud streams, behind the independently laid-out cards.
const ribbons = [
  'M400 212 C320 180 292 78 175 86 C43 92 75 167 171 202 S258 277 141 324 S55 421 180 456',
  'M400 212 C490 158 493 50 397 47 C296 43 315 128 397 192 C486 262 473 314 398 344 S306 439 402 523',
  'M400 212 C493 191 551 70 668 100 C773 130 697 210 625 238 S573 313 675 354 S750 454 600 486 S476 511 405 523',
];
export function JourneyScenery() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const url = (name: string) => 'url(#' + id + name + ')';
  return <svg className="journey-scenery" viewBox="0 0 800 560" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'mist'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5f5ff"/><stop offset=".4" stopColor="#fbf7ff"/><stop offset=".72" stopColor="#c5b8ff"/><stop offset="1" stopColor="#8bdcfc"/></linearGradient>
      <linearGradient id={id+'core'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#1ad8f5"/><stop offset=".32" stopColor="#7962ff"/><stop offset=".65" stopColor="#bba0ff"/><stop offset="1" stopColor="#2ed9f5"/></linearGradient>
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
      <path d={d} stroke="#9588ee" strokeWidth="82" opacity=".42" filter={url('blur')}/>
      <path d={d} stroke="#fff" strokeWidth="82" opacity=".28" filter={url('blur')}/>
      <path d={d} stroke={url('mist')} strokeWidth="60" opacity=".95" filter={url('soft')}/>
      <path d={d} stroke="#fff" strokeWidth="46" opacity=".98" filter={url('soft')}/>
      <path d={d} stroke={url('core')} strokeWidth={[32,26,36][i]} opacity=".98"/>
      <path d={d} stroke="#fff" strokeWidth="3" opacity=".85"/>
      <path d={d} stroke="#fff" strokeWidth="5" opacity=".9" strokeDasharray="2 68" className={'journey-flow journey-flow-'+i}/>
      <path d={d} stroke={url('mist')} strokeWidth="56" opacity=".42" strokeDasharray="13 24" filter={url('soft')} className="journey-cloud-current"/>
      {[0,1,2,3].map(n=><g key={n} className="journey-road-arrow" fill="#fff" stroke="none" opacity=".9">
        <path d="M-12-6 0-6 10 0 0 6-12 6-3 0Z"/>
        <animateMotion dur={String(8+i*1.5)+'s'} begin={String(-n*(8+i*1.5)/4)+'s'} repeatCount="indefinite" rotate="auto" path={d}/>
      </g>)}
    </g>)}
    <g fill={url('cloud')} opacity=".85">{[[82,130],[212,177],[305,222],[515,181],[580,210],[735,265],[255,345],[550,385],[395,465],[115,490],[683,490]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'}><ellipse rx="50" ry="18"/><ellipse cx="-20" cy="-10" rx="24" ry="20"/><ellipse cx="9" cy="-15" rx="31" ry="25"/></g>)}</g>
    <g transform="translate(710 475)" opacity=".85">
      <path d="M-73 72 0-12 78 72Z" fill="#8b9de9"/>
      <path d="M0-12-73 72-23 72Z" fill="#b3b6f4"/>
      <path d="M0-12-26 19-9 13 1 29 12 14 30 22Z" fill="#f6f8ff"/>
      <path d="M0-12V-44" stroke="#7564d9" strokeWidth="2.5"/>
      <path d="M0-44Q16-48 33-40L32-22Q16-29 0-25Z" fill={url('core')}/>
      <ellipse cy="69" rx="78" ry="23" fill={url('cloud')}/>
    </g>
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
      <path d="M48 129Q79 111 110 132Q143 109 174 129L179 136Q145 124 110 148Q76 126 43 139Z" fill={url('base')} stroke="#fff" strokeWidth="1.5"/>
      <path d="M46 47Q44 35 60 29L111 10Q121 6 134 12L171 28Q188 36 175 50L162 61 81 112Q80 118 91 115L153 100Q170 96 174 112L178 124 102 143Q80 148 60 133L46 122Q35 111 51 97L132 46 88 52 47 68Z" fill={url('front')} stroke="#b8f7ff" strokeWidth="5" filter={url('shine')}/>
      <path d="M46 47Q44 35 60 29L111 10Q121 6 134 12L171 28Q188 36 175 50L162 61 81 112Q80 118 91 115L153 100Q170 96 174 112L178 124 102 143Q80 148 60 133L46 122Q35 111 51 97L132 46 88 52 47 68Z" fill={url('edge')} stroke="#b8d7ff" strokeWidth="1.2"/>
      <path d="M46 47Q44 35 60 29L111 10Q121 6 134 12L171 28Q183 34 176 42L151 53Q162 43 147 36L123 27 72 46Q58 51 47 62Z" fill={url('top')} stroke="#e1ffff" strokeWidth="1.4"/>
      <path d="M47 62 72 46 123 27 147 36Q162 43 151 53L130 63 104 49 47 76Z" fill={url('front')} stroke="#c6d4ff" strokeWidth="1"/>
      <path d="M176 42Q184 52 162 66L81 117Q67 126 67 137L46 122Q35 111 51 97L151 53Z" fill={url('front')} stroke="#dfd9ff" strokeWidth="1.3"/>
      <path d="M81 117Q92 117 109 110L153 100Q170 96 174 112L178 124 102 143Q80 148 67 137Q68 125 81 117Z" fill={url('top')} stroke="#e1ffff" strokeWidth="1.4"/>
      <path d="M47 47Q50 37 65 31L116 12Q122 10 134 15L169 30M176 44Q177 52 162 62L63 125M91 139 174 119" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".85"/>
      <path d="M60 101 153 44 165 45 72 105Z" fill="#fff" opacity=".18"/>
    </g>
    <g fill="#fff" className="journey-twinkles"><path d="M184 20 188 31 199 35 188 39 184 50 180 39 169 35 180 31Z"/><path d="M35 72 38 79 45 82 38 85 35 92 32 85 25 82 32 79Z"/><circle cx="196" cy="85" r="2.5"/><circle cx="26" cy="112" r="2"/></g>
  </svg>;
}
