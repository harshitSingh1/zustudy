import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, Gamepad2, Lightbulb, Play } from 'lucide-react';
import type { Language } from '@/types/common';
import { getIqArenaCopy } from '../components/iqArenaCopy';
import { MemoryArt } from './MemoryArt';
import { Practice } from './Practice';
import { memoryCopy } from './copy';
import {
  digits, endings, fact, getBases, levels, makeRound, roundSize, tableSize, topics, workedExample,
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
  const [level, setLevel] = useState<Level>('easy');
  const [from, setFrom] = useState('1');
  const [to, setTo] = useState('20');
  const [learn, setLearn] = useState(false);
  const [round, setRound] = useState<Fact[] | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const all = getBases(from, to);
  const eligible = getBases(from, to, level);
  const count = Math.min(roundSize, eligible.length * (topic === 'tables' ? tableSize : 1));
  const error = !all.length ? t.invalid : !learn && !count ? t.empty : '';
  const hint = topic === 'tables' ? t.tablesHint : topic.endsWith('Roots') ? t.rootsHint : t.powerHint;

  useEffect(() => {
    top.current?.scrollIntoView?.({ block: 'start' });
  }, [round]);

  return (
    <div className="memory-math" ref={top}>
      <button className="mm-back" onClick={round ? () => setRound(null) : onBack}>
        <ArrowLeft size={17} /> {round ? t.setup : arena.backToArenaBtn}
      </button>
      {round ? (
        <Practice language={language} topic={topic} level={level} questions={round}
          onRetry={setRound} onReplay={() => setRound(makeRound(topic, eligible))} />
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
                  <legend>{t.difficulty}</legend>
                  <div className="mm-levels">
                    {levels.map(id => (
                      <button key={id} aria-pressed={level === id} onClick={() => setLevel(id)}>
                        <span><i />{t[id]}</span>{endings[id].join('–')}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
            {error && <p className="mm-error" role="alert">{error}</p>}
            {learn ? (
              all.length > 0 && <Learn key={topic + ':' + from + ':' + to} topic={topic} bases={all} t={t} />
            ) : (
              <button className="mm-primary" disabled={!count} onClick={() => setRound(makeRound(topic, eligible))}>
                <Play size={17} fill="currentColor" />{t.start}
                {count > 0 && <span>· {count} {count === 1 ? t.question.toLowerCase() : t.questions}</span>}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function Learn({ topic, bases, t }: { topic: Topic; bases: number[]; t: ReturnType<typeof memoryCopy> }) {
  const [page, setPage] = useState(0);
  const tables = topic === 'tables';
  const size = tables ? 1 : tableSize;
  const pages = Math.ceil(bases.length / size);
  const slice = bases.slice(page * size, (page + 1) * size);
  const first = slice[0];
  const rows = tables
    ? Array.from({ length: tableSize }, (_, i) => fact(topic, first, i + 1))
    : slice.map(n => fact(topic, n));

  return (
    <div className="mm-learn">
      <div className="mm-pages">
        <button aria-label={t.previous} disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft /></button>
        <strong aria-live="polite">
          {tables ? `${first} × 1–${tableSize}` : `${first} – ${slice[slice.length - 1]}`}
          <small>{t.all} · {page + 1} / {pages}</small>
        </strong>
        <button aria-label={t.next} disabled={page + 1 === pages} onClick={() => setPage(page + 1)}><ChevronRight /></button>
      </div>
      <aside>
        <strong><Lightbulb size={18} />{t.trick}</strong>
        <p>{t.tips[topic]}</p>
        <b>{workedExample(topic, slice[slice.length - 1])}</b>
      </aside>
      <ul key={page} className="mm-facts">
        {rows.map(row => <li key={row.prompt}>{row.prompt} = <b>{row.answer}</b></li>)}
      </ul>
    </div>
  );
}
