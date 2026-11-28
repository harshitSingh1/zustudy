import { useId, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Home, LayoutDashboard, LifeBuoy, Sparkles, Zap } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import './notFoundPremium.css';

export function NotFoundPage() {
  const { t } = useTranslation();
  const authenticated = useAuthStore((s) => s.status === 'authenticated');
  const [collected, setCollected] = useState(false);
  const uid = useId().replace(/:/g, '');
  const gradient = (name: string) => `url(#${uid}-${name})`;
  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--tilt-x', `${((event.clientY - rect.top) / rect.height - .5) * -12}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${((event.clientX - rect.left) / rect.width - .5) * 14}deg`);
  };
  const resetPointer = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <section aria-labelledby="not-found-title" className="zu-lost font-heading">
      <div className="zu-lost-shell">
        <div className="zu-lost-copy">
          <span className="zu-lost-tag"><Compass size={16} aria-hidden="true" /> {t('notFound.sideQuest')}</span>
          <p className="zu-lost-number" aria-hidden="true">404</p>
          <h1 id="not-found-title">{t('notFound.title')}</h1>
          <p className="zu-lost-description">{t('notFound.description')} {t('notFound.encouragement')}</p>
          <div className="zu-lost-actions">
            <Link to={authenticated ? ROUTES.dashboard : ROUTES.home} className="zu-lost-primary">
              {authenticated ? <LayoutDashboard size={19} aria-hidden="true" /> : <Home size={19} aria-hidden="true" />}
              {t(authenticated ? 'notFound.dashboard' : 'notFound.backHome')} <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to={ROUTES.help} className="zu-lost-secondary"><LifeBuoy size={19} aria-hidden="true" />{t('notFound.help')}</Link>
          </div>
        </div>
        <div className="zu-lost-scene" onPointerMove={handlePointer} onPointerLeave={resetPointer}>
          <div className="zu-lost-scene-top"><span><i /> {t('notFound.zone')}</span><Compass size={20} aria-hidden="true" /></div>
          <div className="zu-lost-art">
            <svg viewBox="0 0 540 390" role="presentation" aria-hidden="true" className="zu-lost-svg">
              <defs>
                <linearGradient id={uid+'-deck'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5b4fc"/><stop offset="1" stopColor="#4f46e5"/></linearGradient>
                <linearGradient id={uid+'-rim'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#a5f3fc"/><stop offset=".45" stopColor="#818cf8"/><stop offset="1" stopColor="#7c3aed"/></linearGradient>
                <radialGradient id={uid+'-portal'}><stop stopColor="#c4b5fd"/><stop offset=".45" stopColor="#6366f1"/><stop offset="1" stopColor="#17143e"/></radialGradient>
                <linearGradient id={uid+'-bot'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".6" stopColor="#dbeafe"/><stop offset="1" stopColor="#a5b4fc"/></linearGradient>
                <linearGradient id={uid+'-gold'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff7bb"/><stop offset=".55" stopColor="#fbbf24"/><stop offset="1" stopColor="#f59e0b"/></linearGradient>
              </defs>
              <ellipse cx="270" cy="335" rx="190" ry="29" fill="#080b28" opacity=".55"/>
              <path d="M77 288 266 220 465 286 465 310 271 375 77 312Z" fill="#252368"/>
              <path d="M77 288 271 351 271 375 77 312Z" fill="#39348e"/>
              <path d="M77 288 266 220 465 286 271 351Z" fill={gradient('deck')} stroke="#c4b5fd" strokeWidth="2"/>
              <path d="m112 290 159 50 159-54M271 340v-16" fill="none" stroke="#c4b5fd" opacity=".5" strokeWidth="2"/>
              <ellipse cx="270" cy="281" rx="105" ry="26" fill="#312e81" opacity=".5"/>
              <g className="zu-lost-portal">
                <ellipse cx="271" cy="170" rx="98" ry="125" fill="#312e81" stroke="#312e81" strokeWidth="24"/>
                <ellipse cx="260" cy="162" rx="92" ry="121" fill={gradient('portal')} stroke={gradient('rim')} strokeWidth="14"/>
                <ellipse cx="260" cy="162" rx="77" ry="104" fill="none" stroke="#c4b5fd" strokeWidth="2" strokeDasharray="8 12" opacity=".85"/>
                <path d="M260 112c-41 0-57 35-41 64 14 26 55 29 68 0 10-25-24-45-36-24" fill="none" stroke="#e0e7ff" strokeWidth="7" strokeLinecap="round" opacity=".75"/>
                <circle cx="260" cy="164" r="5" fill="white"/>
              </g>
              <g className="zu-lost-robot">
                <ellipse cx="331" cy="290" rx="48" ry="11" fill="#17143e" opacity=".36"/>
                <path d="M308 243v35m47-35v35" stroke="#818cf8" strokeWidth="13" strokeLinecap="round"/>
                <rect x="290" y="271" width="32" height="14" rx="7" fill="#dbeafe"/>
                <rect x="343" y="271" width="32" height="14" rx="7" fill="#dbeafe"/>
                <rect x="295" y="209" width="74" height="57" rx="21" fill={gradient('bot')} stroke="#818cf8" strokeWidth="2"/>
                <path d="m300 222-19 18m84-18 20-14" stroke="#a5b4fc" strokeWidth="12" strokeLinecap="round"/>
                <rect x="316" y="224" width="31" height="22" rx="8" fill="#6366f1"/>
                <path d="m333 227-8 10h7l-3 7 11-12h-7z" fill="#fde68a"/>
                <path d="M332 148v-15" stroke="#c4b5fd" strokeWidth="5" strokeLinecap="round"/>
                <circle cx="332" cy="130" r="7" fill={gradient('gold')}/>
                <rect x="280" y="151" width="105" height="70" rx="27" fill={gradient('bot')} stroke="#a5b4fc" strokeWidth="2"/>
                <rect x="290" y="164" width="85" height="44" rx="17" fill="#141b48"/>
                <path d="M307 182h9m31 0h9" stroke="#67e8f9" strokeWidth="7" strokeLinecap="round"/>
                <path d="M324 193q8 7 16 0" stroke="#a5f3fc" strokeWidth="3" fill="none" strokeLinecap="round"/>
              </g>
              <g className="zu-lost-book">
                <path d="m100 153 36-13 40 17-36 15z" fill="#fef3c7"/>
                <path d="m100 153 40 19v12l-40-19z" fill="#f59e0b"/>
                <path d="m140 172 36-15v12l-36 15z" fill="#d97706"/>
                <path d="m110 151 28 13 26-10" stroke="#a16207" strokeWidth="2" fill="none"/>
              </g>
              <g fill="#a5f3fc"><path d="M117 88v20m-10-10h20" stroke="#a5f3fc" strokeWidth="3" strokeLinecap="round"/><path d="M418 112v26m-13-13h26" stroke="#fef08a" strokeWidth="3" strokeLinecap="round"/><circle cx="99" cy="222" r="4"/><circle cx="441" cy="207" r="5"/><circle cx="373" cy="63" r="3"/><circle cx="190" cy="44" r="4"/></g>
            </svg>
            <button type="button" className={`zu-lost-coin ${collected ? 'is-collected' : ''}`} onClick={() => setCollected(true)} aria-label={t('notFound.collect')} disabled={collected}><Sparkles size={29} aria-hidden="true"/></button>
          </div>
          <div className="zu-lost-mission"><div className="zu-lost-mission-icon"><Zap size={20} aria-hidden="true"/></div><div><strong>{t('notFound.mission')}</strong><p role="status">{t(collected ? 'notFound.collected' : 'notFound.missionHint')}</p></div><span className="zu-lost-mission-count">{collected ? '1/1' : '0/1'}</span></div>
        </div>
      </div>
      <div className="zu-lost-shortcuts"><span><BookOpen size={17} aria-hidden="true"/>{t('notFound.resume')}</span><Link to={authenticated ? ROUTES.practice : ROUTES.features}>{t('notFound.explore')} <ArrowRight size={16} aria-hidden="true"/></Link></div>
    </section>
  );
}
