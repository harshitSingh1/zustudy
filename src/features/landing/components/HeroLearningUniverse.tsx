import { useState, type ReactNode, type CSSProperties } from 'react';
import { Activity, BookOpen, CalendarDays, Check, Crown, Flame, Gauge, Globe, Medal, Pause, Play, Shield, Star, Swords, Timer, Trophy, UserRound, Zap } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { getLandingShowcaseCopy } from './landingShowcaseCopy';

const labels = {
  en: ['Progress', 'League', 'Achievements', 'Speed Math Sprint', '1v1 Knockout', 'Question Practice', 'Focus Session', 'Subjects', 'Timetable', 'Illustrative preview', 'Start planning'],
  hi: ['प्रगति', 'लीग', 'उपलब्धियाँ', 'स्पीड मैथ स्प्रिंट', '1v1 नॉकआउट', 'प्रश्न अभ्यास', 'फोकस सत्र', 'विषय', 'समय सारणी', 'उदाहरण पूर्वावलोकन', 'योजना बनाएँ'],
  hinglish: ['Progress', 'League', 'Achievements', 'Speed Math Sprint', '1v1 Knockout', 'Question Practice', 'Focus Session', 'Subjects', 'Timetable', 'Illustrative preview', 'Planning shuru karein'],
} as const;

function JourneyCard({ title, icon, children, position, tilt = 0 }: { title: string; icon: ReactNode; children: ReactNode; position: string; tilt?: number }) {
  return (
    <div className={'group relative z-10 min-w-0 rounded-2xl border border-white/90 bg-white/90 p-3 text-slate-900 shadow-[0_12px_28px_-8px_rgba(79,70,229,0.28)] transition-[transform,box-shadow] duration-300 hover:shadow-[0_18px_36px_-8px_rgba(79,70,229,0.4)] motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100 sm:p-3.5 lg:absolute lg:[transform:rotate(var(--tilt))] lg:hover:[transform:translateY(-5px)_rotate(0deg)] ' + position} style={{ '--tilt': tilt + 'deg' } as CSSProperties}>
      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold leading-tight sm:text-sm">{icon}<span>{title}</span></div>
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
  const block = copy.studyBlocks.find((item) => item.id === selected) ?? copy.studyBlocks[1];
  const iconClass = 'size-4 shrink-0 text-indigo-500 dark:text-indigo-300';
  const muted = 'text-[11px] leading-snug text-slate-500 dark:text-slate-400';
  return (
    <div role="region" aria-label={t('landing.hero.universeAria')} data-testid="hero-learning-universe" className="relative mx-auto w-full max-w-[850px]">
      <div className="pointer-events-none absolute inset-0 rounded-[40%] bg-gradient-to-tr from-cyan-300/20 via-indigo-200/40 to-violet-300/30 blur-3xl dark:from-cyan-900/20 dark:via-indigo-900/30 dark:to-violet-900/30" aria-hidden="true" />
      <div className="relative grid grid-cols-2 gap-3 lg:block lg:h-[590px] xl:h-[650px]">
        <svg viewBox="0 0 800 650" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block">
          <defs><linearGradient id="journey-track" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#22d3ee"/><stop offset=".5" stopColor="#818cf8"/><stop offset="1" stopColor="#c084fc"/></linearGradient></defs>
          <path d="M32 605 C120 530 220 605 400 545 S735 475 680 397 S330 445 260 350 S775 345 730 255 S60 270 65 180 S425 100 740 78" fill="none" stroke="white" strokeOpacity=".65" strokeWidth="36" strokeLinecap="round"/>
          <path d="M32 605 C120 530 220 605 400 545 S735 475 680 397 S330 445 260 350 S775 345 730 255 S60 270 65 180 S425 100 740 78" fill="none" stroke="url(#journey-track)" strokeOpacity=".65" strokeWidth="24" strokeLinecap="round"/>
          <path d="M32 605 C120 530 220 605 400 545 S735 475 680 397 S330 445 260 350 S775 345 730 255 S60 270 65 180 S425 100 740 78" fill="none" stroke="white" strokeOpacity=".8" strokeWidth="2" strokeDasharray="4 13" strokeLinecap="round"/>
        </svg>
        <JourneyCard title={l[7]} icon={<BookOpen className={iconClass}/>} position="lg:bottom-[5%] lg:left-[8%] lg:w-[37%]" tilt={-3}>
          <div className="grid grid-cols-3 gap-1">{copy.studyBlocks.map((item,i) => { const Icon = [Gauge,BookOpen,Globe][i]; return <button key={item.id} type="button" aria-pressed={selected===item.id} aria-label={item.subject} onClick={()=>{setSelected(item.id);setAnswer(null);setPaused(false);}} className={'flex min-w-0 flex-col items-center gap-1 rounded-lg p-1.5 text-[10px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 '+(selected===item.id?'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200':'bg-slate-100 dark:bg-slate-800')}><Icon className="size-5 text-indigo-500"/><span className="w-full truncate text-center">{item.subject.split(' ')[0]}</span></button>; })}</div>
        </JourneyCard>
        <JourneyCard title={l[8]} icon={<CalendarDays className={iconClass}/>} position="lg:bottom-[4%] lg:right-[5%] lg:w-[43%]" tilt={2}>
          <div className="space-y-1">{copy.studyBlocks.map((item,i)=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setAnswer(null);setPaused(false);}} className={'flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[10px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 '+(selected===item.id?'bg-teal-100 dark:bg-teal-950':'bg-slate-100 dark:bg-slate-800')}><span className={'h-3 w-1 shrink-0 rounded-full '+['bg-teal-500','bg-sky-500','bg-amber-500'][i]}/><span className="shrink-0 font-mono">{item.timeRange.slice(0,5)}</span><span className="truncate">{item.subject}</span>{i===0&&<Check className="ml-auto size-3 shrink-0 text-teal-600"/>}</button>)}</div>
        </JourneyCard>
        <JourneyCard title={l[5]} icon={<BookOpen className={iconClass}/>} position="lg:bottom-[28%] lg:left-[0%] lg:w-[43%]" tilt={5}>
          <p className={muted}>{block.topicTitle}</p><p className="mt-1 text-[11px] font-semibold leading-tight">{block.questionPrompt}</p>
          <div className="mt-2 grid grid-cols-2 gap-1">{block.options.map((option,i)=><button key={i} type="button" aria-pressed={answer===i} onClick={()=>setAnswer(i)} className={'rounded-md px-1 py-1 text-[10px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 '+(answer===i?(i===block.correctIndex?'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200':'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'):'bg-slate-100 dark:bg-slate-800')}>{option}</button>)}</div>
          {answer!==null&&<p className="mt-1 text-[10px]" aria-live="polite">{answer===block.correctIndex?copy.correctFeedback:copy.tryAnotherFeedback}</p>}
        </JourneyCard>
        <JourneyCard title={l[6]} icon={<Timer className={iconClass}/>} position="lg:bottom-[28%] lg:right-[0%] lg:w-[39%]" tilt={-4}>
          <div className="flex items-center gap-2"><div className="grid size-14 shrink-0 place-items-center rounded-full bg-[conic-gradient(#6366f1_0deg,#a78bfa_240deg,#e0e7ff_240deg)] p-1"><div className="grid h-full w-full place-items-center rounded-full bg-white font-mono text-xs font-bold dark:bg-slate-900">{block.focusRemaining}</div></div><div className="min-w-0"><p className="truncate text-xs font-semibold">{block.subject}</p><p className={muted}>{paused?copy.focusPausedLabel:copy.focusRunningLabel}</p><button type="button" onClick={()=>setPaused(p=>!p)} className="mt-1 flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-1 text-[10px] font-semibold text-indigo-800 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-900 dark:text-indigo-200">{paused?<Play className="size-3"/>:<Pause className="size-3"/>}{paused?copy.resumeAction:copy.pauseAction}</button></div></div>
        </JourneyCard>
        <JourneyCard title={l[3]} icon={<Zap className="size-4 shrink-0 fill-amber-300 text-amber-500"/>} position="lg:top-[34%] lg:left-[19%] lg:w-[36%]" tilt={-4}>
          <div className="flex items-center justify-between gap-1"><div><p className="text-lg font-extrabold tabular-nums">28 <span className="text-xs text-slate-400">/ 30</span></p><p className={muted}>60s</p></div><Gauge className="size-12 text-violet-500" strokeWidth={1.5}/></div>
        </JourneyCard>
        <JourneyCard title={l[4]} icon={<Swords className={iconClass}/>} position="lg:top-[33%] lg:right-[2%] lg:w-[38%]" tilt={4}>
          <div className="flex items-center justify-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-950"><UserRound className="size-6"/></span><span className="text-sm font-black italic text-violet-500">VS</span><span className="grid size-10 place-items-center rounded-full bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950"><UserRound className="size-6"/></span></div>
        </JourneyCard>
        <JourneyCard title={l[0]} icon={<Activity className={iconClass}/>} position="lg:top-[9%] lg:left-[0%] lg:w-[32%]" tilt={-7}>
          <div className="flex items-center justify-between gap-2"><div className="grid size-12 shrink-0 place-items-center rounded-full bg-[conic-gradient(#14b8a6_78%,#dbeafe_0)] p-1"><div className="grid h-full w-full place-items-center rounded-full bg-white text-xs font-bold dark:bg-slate-900">78%</div></div><div className="flex h-12 flex-1 items-end gap-1" aria-hidden="true">{[24,38,32,55,66,82,100].map((h,i)=><span key={i} className="flex-1 rounded-t bg-gradient-to-t from-sky-400 to-teal-300" style={{height:h+'%'}}/>)}</div></div>
        </JourneyCard>
        <JourneyCard title={l[1]} icon={<Crown className={iconClass}/>} position="lg:top-[4%] lg:left-[35%] lg:w-[29%]" tilt={-2}>
          <div className="flex items-center gap-2"><Shield className="size-9 shrink-0 fill-indigo-200 text-indigo-600 dark:fill-indigo-900 dark:text-indigo-300"/><div><p className="text-xs font-bold">10 tiers</p><p className={muted}>#128</p></div></div><div className="mt-2 flex items-end justify-center gap-1" aria-hidden="true">{[2,1,3].map((n,i)=><span key={n} className={'grid w-7 place-items-center rounded-t bg-gradient-to-t from-indigo-600 to-violet-400 text-xs font-bold text-white '+['h-5','h-8','h-4'][i]}>{n}</span>)}</div>
        </JourneyCard>
        <JourneyCard title={l[2]} icon={<Medal className={iconClass}/>} position="col-span-2 lg:top-[0%] lg:right-[0%] lg:w-[30%]" tilt={6}>
          <Trophy aria-hidden="true" className="absolute -top-7 right-3 hidden size-9 fill-amber-300 text-amber-500 lg:block"/>
          <div className="flex justify-around gap-1">{[Flame,Star,Shield].map((Icon,i)=><span key={i} className={'grid size-8 place-items-center rounded-full '+['bg-orange-100 text-orange-500','bg-amber-100 text-amber-500','bg-violet-100 text-violet-600'][i]}><Icon className="size-5"/></span>)}<span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">+12</span></div>
        </JourneyCard>
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[26%] left-[45%] z-0 hidden size-16 -translate-x-1/2 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-violet-600 text-4xl font-black italic text-white shadow-[0_0_35px_#818cf8] lg:grid">Z</div>
      </div>
      <p className="relative mt-3 text-center text-[11px] text-foreground-soft">{showcase.previewCaption}</p>
    </div>
  );
}
