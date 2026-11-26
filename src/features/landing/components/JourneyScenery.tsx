import { useId } from 'react';

const ribbons = [
  'M395 365 C295 285 124 275 115 192 S285 82 423 93 S654 112 718 155',
  'M395 365 C490 274 578 214 681 239 S788 319 691 365',
  'M395 365 C277 306 83 389 85 454 S245 530 430 504 S579 464 644 510',
];
export function JourneyScenery() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const url = (name: string) => 'url(#' + id + name + ')';
  return <svg className="journey-scenery" viewBox="0 0 800 570" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'ribbon'} x1="0" y1="1" x2="1" y2="0"><stop stopColor="#39d9ee"/><stop offset=".34" stopColor="#7777ff"/><stop offset=".72" stopColor="#a18aff"/><stop offset="1" stopColor="#6355e9"/></linearGradient>
      <linearGradient id={id+'mountain'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e8e3ff"/><stop offset=".5" stopColor="#9c9aee"/><stop offset="1" stopColor="#525fc8"/></linearGradient>
      <linearGradient id={id+'snow'} x2=".8" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#d8ddff"/></linearGradient>
      <radialGradient id={id+'cloud'} cx=".4" cy=".1" r=".95"><stop stopColor="#fff" stopOpacity=".95"/><stop offset="1" stopColor="#d6e4ff" stopOpacity=".05"/></radialGradient>
      <radialGradient id={id+'aura'}><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".4" stopColor="#d9a9ff" stopOpacity=".5"/><stop offset="1" stopColor="#9e9bff" stopOpacity="0"/></radialGradient>
      <filter id={id+'glow'} x="-25%" y="-40%" width="150%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
    </defs>
    <ellipse cx="395" cy="360" rx="250" ry="205" fill={url('aura')}/>
    <g fill={url('cloud')}>
      <path d="M0 100 Q10 67 43 72 Q50 28 90 35 Q122 30 139 69 Q178 51 200 100Z"/>
      <path d="M657 221 Q674 187 703 192 Q711 154 741 161 Q776 155 800 206 V245Z"/>
      <path d="M23 535 Q40 496 77 506 Q90 472 127 489 Q158 481 180 530Z"/>
      <path d="M203 539 Q222 499 252 510 Q270 481 303 511 Q340 490 370 547Z"/>
    </g>
    {ribbons.map((d,i)=><g key={d}>
      <path d={d} stroke={url('ribbon')} strokeWidth="37" opacity=".32" filter={url('glow')} fill="none"/>
      <path d={d} stroke="#fff" strokeWidth="24" strokeLinecap="round" opacity=".9" fill="none"/>
      <path d={d} stroke={url('ribbon')} strokeWidth="19" strokeLinecap="round" opacity=".88" fill="none"/>
      <path d={d} stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".72" strokeDasharray="3 42" fill="none" className={'journey-flow journey-flow-'+i}/>
    </g>)}
    <g transform="translate(668 438)">
      <path d="M-45 122 50 3 129 122Z" fill={url('mountain')}/>
      <path d="M50 3 25 52 43 43 56 59 72 43 89 58Z" fill={url('snow')}/>
      <path d="M50 3 49-35" stroke="#7773d7" strokeWidth="3" strokeLinecap="round"/>
      <path d="M50-35 Q70-39 92-30 L90-8 Q70-16 50-12Z" fill={url('ribbon')}/>
      <path d="m62-29 17 4-14 6 11 3" stroke="#fff" strokeWidth="2" fill="none" strokeLinejoin="round"/>
      <path d="M-62 132 Q-40 87-5 104 Q10 73 43 99 Q73 70 100 99 Q127 82 140 125Z" fill={url('cloud')}/>
    </g>
    <g fill="#fff" className="journey-twinkles">{[[91,305],[243,145],[554,176],[736,321],[228,472],[492,430]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M0-8 Q1-1 8 0 Q1 1 0 8 Q-1 1-8 0 Q-1-1 0-8Z"/>)}</g>
  </svg>;
}
