import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Gamepad2, Play } from 'lucide-react';
import type { Language } from '@/types/common';
import { getIqArenaCopy } from '../components/iqArenaCopy';
import { MemoryArt } from './MemoryArt';
import { Learn } from './Learn';
import { Practice } from './Practice';
import { memoryCopy } from './copy';
import {
  allDigits, defaultRoundSize, digits, endings, getBases, levels, makeRound, practicePool, topics,
  type Fact, type Level, type Topic,
} from './engine';
import './memoryMath.css';

const symbols = { tables: '×', squares: 'n²', cubes: 'n³', squareRoots: '√', cubeRoots: '∛' };

interface Props {
  language: Language;
  onBack: () => void;
}

export default function MemoryMath({ language, onBack }: Props) {
  const t = memoryCopy(language);
  const arena = getIqArenaCopy(language);
  const [topic, setTopic] = useState<Topic>('tables');
  const [level, setLevel] = useState<Level>('custom');
  const [selected, setSelected] = useState<readonly number[]>(allDigits);
  const [mcq, setMcq] = useState(true);
  const [quantity, setQuantity] = useState(String(defaultRoundSize));
  const [useAll, setUseAll] = useState(false);
  const [from, setFrom] = useState('1');
  const [to, setTo] = useState('20');
  const [learn, setLearn] = useState(false);
  const [round, setRound] = useState<Fact[] | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const all = getBases(from, to);
  const requested = /^\d+$/.test(quantity) ? Number(quantity) : 0;
  const pool = practicePool(topic, all, level, selected, useAll ? 'all' : requested);
  const { available, count } = pool;
  const invalidCount = !learn && available > 0 && !count;
  const error = !all.length ? t.invalid
    : !learn && !available ? (topic === 'tables' ? t.noMultiplier : t.empty)
    : invalidCount ? t.invalidCount : '';
  const hint = topic === 'tables' ? t.tablesHint : topic.endsWith('Roots') ? t.rootsHint : t.powerHint;

  useEffect(() => {
    top.current?.scrollIntoView?.({ block: 'start' });
  }, [round]);

  return (
    <div className={learn ? "memory-math mm-reading" : "memory-math"} ref={top}>
      <button className="mm-back" onClick={round ? () => setRound(null) : onBack}>
        <ArrowLeft size={17} /> {round ? t.setup : arena.backToArenaBtn}
      </button>
      {round ? (
        <Practice language={language} topic={topic} level={level} questions={round} mcq={mcq}
          onRetry={setRound} onReplay={() => setRound(makeRound(pool))} />
      ) : (
        <section className="mm-panel">
          <header className="mm-hero">
            <div>
              <h1>{t.title}</h1>
              <p>{t.tagline}</p>
            </div>
            <div className="mm-art"><MemoryArt /></div>
          </header>
          <div className="mm-content">
            <div className="mm-tabs">
              <button aria-pressed={!learn} onClick={() => setLearn(false)}><Gamepad2 />{t.practice}</button>
              <button aria-pressed={learn} onClick={() => setLearn(true)}><BookOpen />{t.learn}</button>
            </div>
            <fieldset>
              <legend>{t.topic}</legend>
              <div className="mm-topics">
                {topics.map((id) => (
                  <button key={id} aria-pressed={topic === id} onClick={() => setTopic(id)}>
                    <b aria-hidden="true">{symbols[id]}</b>{t[id]}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className={learn ? '' : 'mm-settings'}>
              <fieldset>
                <legend>{t.range}</legend>
                <div className="mm-range">
                  <label>{t.from}<input inputMode="numeric" autoComplete="off" value={from}
                    onChange={e => setFrom(digits(e.target.value))} /></label>
                  <ArrowRight size={17} />
                  <label>{t.to}<input inputMode="numeric" autoComplete="off" value={to}
                    onChange={e => setTo(digits(e.target.value))} /></label>
                </div>
                <p>{hint}</p>
              </fieldset>
              {!learn && (
                <fieldset>
                  <legend>{topic === 'tables' ? t.multiplier : t.difficulty}</legend>
                  <div className="mm-levels">
                    {levels.map(id => (
                      <button key={id} aria-pressed={level === id} onClick={() => setLevel(id)}>
                        <span><i />{t[id]}</span>{id === 'custom' ? (selected.length === 10 ? '0–9' : selected.length + '/10') : endings[id].join('–')}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
            {!learn && level === 'custom' && (
              <fieldset className="mm-custom">
                <legend>{topic === 'tables' ? t.multiplierDigits : t.select}</legend>
                <button className="mm-toggle" onClick={() => setSelected(selected.length === 10 ? [] : allDigits)}>
                  {selected.length === 10 ? t.none : t.all}
                </button>
                <div className="mm-digits">
                  {allDigits.map(d => (
                    <button key={d} aria-pressed={selected.includes(d)}
                      onClick={() => setSelected(prev => prev.includes(d) ? prev.filter(n => n !== d) : [...prev, d])}>
                      {d}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {!learn && (
              <fieldset>
                <legend>{t.format}</legend>
                <div className="mm-tabs">
                  <button aria-pressed={mcq} onClick={() => setMcq(true)}>{t.mcq}</button>
                  <button aria-pressed={!mcq} onClick={() => setMcq(false)}>{t.input}</button>
                </div>
              </fieldset>
            )}
            {error && <p className="mm-error" role="alert">{error}</p>}
            {learn ? (
              all.length > 0 && <Learn key={topic + ':' + from + ':' + to} topic={topic} bases={all} language={language} />
            ) : (
              <div className="mm-start">
                <div className="mm-count">
                  <label>
                    {t.quantity}
                    <input inputMode="numeric" autoComplete="off" aria-invalid={invalidCount}
                      value={useAll || (available && requested > available) ? String(count) : quantity}
                      onFocus={e => e.target.select()}
                      onChange={e => {
                        const raw = digits(e.target.value);
                        setUseAll(false);
                        setQuantity(available && /^\d+$/.test(raw) && +raw > available ? String(available) : raw);
                      }} />
                  </label>
                  <button type="button" className="mm-all" aria-pressed={useAll} disabled={!available}
                    onClick={() => setUseAll(!useAll)}>
                    {t.all} ({available})
                  </button>
                </div>
                <button className="mm-primary" disabled={!count} onClick={() => setRound(makeRound(pool))}>
                  <Play size={17} fill="currentColor" />{t.start}
                  {count > 0 && <span>· {count} {count === 1 ? t.question.toLowerCase() : t.questions}</span>}
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
