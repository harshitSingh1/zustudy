import { useState, useId, type ReactNode, type CSSProperties } from 'react';
import { Activity, BookOpen, CalendarDays, Check, Crown, Medal, Pause, Play, Swords, Timer, Zap } from 'lucide-react';
import { OFFICIAL_ZUSTUDY_LOGO_SRC } from '@/components/layout/BrandLogo';
import './heroJourney.css';
import { JourneyArtwork } from './JourneyArtwork';
import { useTranslation } from '@/hooks/useTranslation';
import { getLandingShowcaseCopy } from './landingShowcaseCopy';

const labels = {
  en: ['Progress', 'League', 'Achievements', 'Speed Math Sprint', '1v1 Knockout', 'Question Practice', 'Focus Session', 'Subjects', 'Timetable', 'Illustrative preview', 'Start planning'],
  hi: ['प्रगति', 'लीग', 'उपलब्धियाँ', 'स्पीड मैथ स्प्रिंट', '1v1 नॉकआउट', 'प्रश्न अभ्यास', 'फोकस सत्र', 'विषय', 'समय सारणी', 'उदाहरण पूर्वावलोकन', 'योजना बनाएँ'],
  hinglish: ['Progress', 'League', 'Achievements', 'Speed Math Sprint', '1v1 Knockout', 'Question Practice', 'Focus Session', 'Subjects', 'Timetable', 'Illustrative preview', 'Planning shuru karein'],
} as const;

function JourneyCard({ title, icon, children, position, tilt = 0 }: { title: string; icon: ReactNode; children: ReactNode; position: string; tilt?: number }) {
  return (
    <div className={'journey-card group relative min-w-0 rounded-2xl p-2.5 text-slate-900 dark:text-slate-100 ' + position} style={{ '--tilt': tilt + 'deg' } as CSSProperties}>
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold leading-tight">{icon}<span>{title}</span></div>
      {children}
    </div>
  );
}

export function HeroLearningUniverse() {
  const { language, t } = useTranslation();
  const showcase = getLandingShowcaseCopy(language);
  const copy = showcase.hero;
  const l = labels[language] ?? labels.en;
  const [selected, setSelected] = useState<'quant' | 'english' | 'gk'>('english');
  const [paused, setPaused] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const quantPractice = {
    topic: language === 'hi' ? 'प्रतिशत' : 'Percentages',
    prompt: language === 'hi' ? '₹800 पर 10% छूट के बाद मूल्य क्या होगा?' : 'What is ₹800 after a 10% discount?',
    options: ['₹700', '₹720', '₹740', '₹760'],
    correctIndex: 1,
  };
  const reasoningLabel = language === 'hi' ? 'तार्किक क्षमता' : 'Reasoning';
  const iconClass = 'size-4 shrink-0 text-indigo-500 dark:text-indigo-300';
  const ribbonId = useId();
  const ribbons = [
    { path: 'M400 220 C310 185 90 82 120 115 S245 190 120 275 S25 407 120 453', colors: ['#50dffc','#6559ef','#c08aff'] },
    { path: 'M400 220 C475 175 760 60 680 105 S580 194 680 265 S776 395 680 450', colors: ['#67e8f9','#8170f8','#f0a5fa'] },
    { path: 'M400 220 C540 145 520 45 400 60 S255 160 400 220 S520 296 400 342 S285 433 400 473', colors: ['#35e7d8','#46baf7','#a58aff'] },
  ];
  const muted = 'text-[11px] leading-snug text-slate-500 dark:text-slate-400';
  return (
    <div role="region" aria-label={t('landing.hero.universeAria')} data-testid="hero-learning-universe" aria-describedby={ribbonId + "-preview"} className="journey-universe relative mx-auto w-full max-w-[850px]">
      <span id={ribbonId + "-preview"} className="sr-only">{showcase.previewCaption}</span>
      <div className="pointer-events-none absolute inset-0 rounded-[40%] bg-gradient-to-tr from-cyan-300/20 via-indigo-200/40 to-violet-300/30 blur-3xl dark:from-cyan-900/20 dark:via-indigo-900/30 dark:to-violet-900/30" aria-hidden="true" />
      <div className="journey-scene relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:block">
        <svg viewBox="0 0 800 520" preserveAspectRatio="none" aria-hidden="true" className="journey-track pointer-events-none absolute inset-0 hidden h-full w-full lg:block">
          <defs>
            {ribbons.map((ribbon, index) => <linearGradient key={index} id={ribbonId + '-ribbon-' + index} x1="0%" y1="100%" x2="100%" y2="0%">{ribbon.colors.map((color, i) => <stop key={color} offset={i / 2} stopColor={color}/>)}</linearGradient>)}
          </defs>
          {ribbons.map((ribbon, index) => (
            <g key={index} className="journey-ribbon">
              <path d={ribbon.path} fill="none" stroke={ribbon.colors[1]} strokeWidth="35" strokeOpacity=".19" strokeLinecap="round" className="journey-ribbon-glow"/>
              <path d={ribbon.path} fill="none" stroke="#fff" strokeWidth="25" strokeOpacity=".93" strokeLinecap="round"/>
              <path d={ribbon.path} fill="none" stroke={'url(#' + ribbonId + '-ribbon-' + index + ')'} strokeWidth="19" strokeLinecap="round"/>
              <path d={ribbon.path} fill="none" stroke="#fff" strokeOpacity=".43" strokeWidth="5" strokeLinecap="round" transform="translate(0,-4)"/>
              <path d={ribbon.path} fill="none" stroke="#fff" strokeWidth="2.5" pathLength={100} strokeDasharray=".6 5.4" strokeLinecap="round" className={'journey-flow journey-flow-' + index}/>
              <path d={ribbon.path} fill="none" stroke="#fff" strokeWidth="5" pathLength={100} strokeDasharray="1 99" strokeLinecap="round" className={'journey-flow journey-flow-spark-' + index}/>
            </g>
          ))}
        </svg>
        <div className="journey-hub" aria-hidden="true">
          <div className="journey-hub-halo"/><div className="journey-rays"/><div className="journey-orbit journey-orbit-a"/><div className="journey-orbit journey-orbit-b"/><div className="journey-orbit journey-orbit-c"/>
          <div className="journey-platform"/>
          <img src={OFFICIAL_ZUSTUDY_LOGO_SRC} alt="" className="journey-emblem"/>
          <span className="journey-platform-label">ZUSTUDY</span>
          <span className="journey-sparkle journey-sparkle-one">✦</span><span className="journey-sparkle journey-sparkle-two">✧</span>
        </div>
        <JourneyCard title={l[5]} icon={<BookOpen className={iconClass}/>} position="journey-practice" tilt={5}>
          <div className="flex items-center gap-1"><div className="min-w-0 flex-1"><p className={muted}>{quantPractice.topic}</p><p className="mt-1 text-[11px] font-semibold leading-tight">{quantPractice.prompt}</p></div><JourneyArtwork kind="checklist" className="size-9 shrink-0"/></div>
          <div className="mt-1 grid grid-cols-2 gap-1">{quantPractice.options.map((option,i)=><button key={i} type="button" aria-pressed={answer===i} onClick={()=>setAnswer(i)} className={'rounded-md px-1 py-1 text-[10px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 '+(answer===i?(i===quantPractice.correctIndex?'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200':'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'):'bg-slate-100 dark:bg-slate-800')}>{option}</button>)}</div>
          <p className="mt-1 text-[10px]" aria-live="polite">{answer===null?copy.checkAnswerHint:answer===quantPractice.correctIndex?copy.correctFeedback:copy.tryAnotherFeedback}</p>
        </JourneyCard>
        <JourneyCard title={l[0]} icon={<Activity className={iconClass}/>} position="journey-progress" tilt={-7}>
          <div className="flex items-center justify-between gap-2"><div className="grid size-12 shrink-0 place-items-center rounded-full bg-[conic-gradient(#14b8a6_78%,#dbeafe_0)] p-1"><div className="grid h-full w-full place-items-center rounded-full bg-white text-xs font-bold dark:bg-slate-900">78%</div></div><div className="flex h-12 flex-1 items-end gap-1" aria-hidden="true">{[24,38,32,55,66,82,100].map((h,i)=><span key={i} className="journey-bar flex-1 rounded-t bg-gradient-to-t from-sky-400 to-teal-300" style={{height:h+'%'}}/>)}</div></div>
        </JourneyCard>
        <JourneyCard title={l[7]} icon={<BookOpen className={iconClass}/>} position="journey-subjects" tilt={-3}>
          <div className="grid grid-cols-3 gap-1">{copy.studyBlocks.map((item,i) => { const kind = (['calculator','book','globe'] as const)[i]; return <button key={item.id} type="button" aria-pressed={selected===item.id} aria-label={item.subject} onClick={()=>{setSelected(item.id);setAnswer(null);setPaused(false);}} className={'flex min-w-0 flex-col items-center gap-1 rounded-lg p-1.5 text-[10px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 '+(selected===item.id?'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200':'bg-slate-100 dark:bg-slate-800')}><JourneyArtwork kind={kind} className="size-7"/><span className="w-full truncate text-center">{item.subject.split(' ')[0]}</span></button>; })}</div>
        </JourneyCard>
        <JourneyCard title={l[8]} icon={<CalendarDays className={iconClass}/>} position="journey-timetable" tilt={2}>
          <div className="space-y-1">{copy.studyBlocks.map((item,i)=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setAnswer(null);setPaused(false);}} className={'flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[10px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 '+(selected===item.id?'bg-teal-100 dark:bg-teal-950':'bg-slate-100 dark:bg-slate-800')}><span className={'h-3 w-1 shrink-0 rounded-full '+['bg-teal-500','bg-sky-500','bg-amber-500'][i]}/><span className="shrink-0 font-mono">{item.timeRange.slice(0,5)}</span><span className="truncate">{item.subject}</span>{i===0&&<Check className="ml-auto size-3 shrink-0 text-teal-600"/>}</button>)}</div>
        </JourneyCard>
        <JourneyCard title={l[3]} icon={<Zap className="size-4 shrink-0 fill-amber-300 text-amber-500"/>} position="journey-sprint" tilt={-4}>
          <div className="flex items-center justify-between gap-1"><div><p className="text-lg font-extrabold tabular-nums">28 <span className="text-xs text-slate-400">/ 30</span></p><p className={muted}>60s</p></div><JourneyArtwork kind="gauge" className="size-14"/></div>
        </JourneyCard>
        <JourneyCard title={l[1]} icon={<Crown className={iconClass}/>} position="journey-league" tilt={-2}>
          <div className="flex items-center gap-2"><JourneyArtwork kind="shield" className="size-12 shrink-0"/><div><p className="text-xs font-bold">10 tiers</p><p className={muted}>#128</p></div></div><div className="journey-podium mt-1 flex items-end justify-center gap-1" aria-hidden="true"><JourneyArtwork kind="crown" className="journey-crown"/>{[2,1,3].map((n,i)=><span key={n} className={'grid w-7 place-items-center rounded-t bg-gradient-to-t from-indigo-600 to-violet-400 text-xs font-bold text-white '+['h-5','h-8','h-4'][i]}>{n}</span>)}</div>
        </JourneyCard>
        <JourneyCard title={l[6]} icon={<Timer className={iconClass}/>} position="journey-focus" tilt={-4}>
          <div className="flex items-center gap-2"><div className="grid size-14 shrink-0 place-items-center rounded-full bg-[conic-gradient(#6366f1_0deg,#a78bfa_240deg,#e0e7ff_240deg)] p-1"><div className="grid h-full w-full place-items-center rounded-full bg-white font-mono text-xs font-bold dark:bg-slate-900">24:15</div></div><div className="min-w-0"><p className="truncate text-xs font-semibold">{reasoningLabel}</p><p className={muted}>{paused?copy.focusPausedLabel:copy.focusRunningLabel}</p><button type="button" onClick={()=>setPaused(p=>!p)} className="mt-1 flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-1 text-[10px] font-semibold text-indigo-800 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-900 dark:text-indigo-200">{paused?<Play className="size-3"/>:<Pause className="size-3"/>}{paused?copy.resumeAction:copy.pauseAction}</button></div></div>
        </JourneyCard>
        <JourneyCard title={l[4]} icon={<Swords className={iconClass}/>} position="journey-knockout" tilt={4}>
          <div className="flex items-center justify-center gap-3"><span className="journey-avatar grid size-12 place-items-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-950"><JourneyArtwork kind="avatar-blue" className="size-12"/></span><span className="text-sm font-black italic text-violet-500">VS</span><span className="journey-avatar grid size-12 place-items-center rounded-full bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950"><JourneyArtwork kind="avatar-pink" className="size-12"/></span></div>
        </JourneyCard>
        <JourneyCard title={l[2]} icon={<Medal className={iconClass}/>} position="journey-achievements" tilt={6}>
          <JourneyArtwork kind="trophy" className="journey-trophy absolute right-3 hidden lg:block"/>
          <div className="flex justify-around gap-1">{(['flame','star','shield'] as const).map((kind,i)=><span key={i} className={'journey-medallion grid size-8 place-items-center rounded-full '+['bg-orange-100 text-orange-500','bg-amber-100 text-amber-500','bg-violet-100 text-violet-600'][i]}><JourneyArtwork kind={kind} className="size-7"/></span>)}<span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">+12</span></div>
        </JourneyCard>
      </div>
    </div>
  );
}
