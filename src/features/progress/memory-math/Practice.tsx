import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Delete, RotateCcw, Trophy, X } from 'lucide-react';
import type { Language } from '@/types/common';
import { getIqArenaCopy } from '../components/iqArenaCopy';
import { memoryCopy } from './copy';
import { digits, type Fact, type Level, type Topic } from './engine';

interface Props {
  language: Language;
  topic: Topic;
  level: Level;
  questions: Fact[];
  onReplay: () => void;
  onRetry: (missed: Fact[]) => void;
}

export function Practice({ language, topic, level, questions, onReplay, onRetry }: Props) {
  const t = memoryCopy(language);
  const arena = getIqArenaCopy(language);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(false);
  const [missed, setMissed] = useState<Fact[]>([]);
  const answer = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const summary = useRef<HTMLHeadingElement>(null);
  const current = questions[index];
  const correct = value !== '' && Number(value) === current?.answer;
  const score = index + Number(checked) - missed.length;

  useEffect(() => {
    const target = !current ? summary : checked ? next : answer;
    target.current?.focus({ preventScroll: true });
  }, [current, checked]);

  function advance() {
    if (!checked) {
      if (!correct) setMissed(previous => [...previous, current]);
      setChecked(true);
      return;
    }
    setValue('');
    setChecked(false);
    setIndex(index + 1);
  }

  function restart(retry: boolean) {
    setMissed([]);
    setIndex(0);
    if (retry) onRetry(missed);
    else onReplay();
  }

  if (!current) {
    return (
      <section className="mm-panel mm-content mm-end">
        <Trophy size={52} className="text-amber-500" />
        <h2 ref={summary} tabIndex={-1}>{missed.length ? t.done : t.perfect}</h2>
        <strong>{score} / {questions.length}</strong>
        {missed.length > 0 && (
          <>
            <h3>{t.review}</h3>
            <ul className="mm-facts">
              {missed.map(row => <li key={row.prompt}>{row.prompt} = <b>{row.answer}</b></li>)}
            </ul>
            <button className="mm-primary" onClick={() => restart(true)}><RotateCcw size={18} />{t.retry}</button>
          </>
        )}
        <button className={missed.length ? 'mm-secondary' : 'mm-primary'} onClick={() => restart(false)}>{t.again}</button>
      </section>
    );
  }

  return (
    <form className="mm-panel mm-play" onSubmit={event => { event.preventDefault(); advance(); }}>
      <div className="mm-hud">
        <strong>{t[topic]} · {t[level]}</strong>
        <span>{t.question} {index + 1}/{questions.length}</span>
      </div>
      <div className="mm-track">
        <div style={{ width: `${100 * (index + Number(checked)) / questions.length}%` }} />
      </div>
      <div className="mm-prompt" key={index}>
        <div>{arena.scoreLabel} · {score}</div>
        <h2 aria-live="polite">{current.prompt}</h2>
        <input ref={answer} aria-label={t.answer} inputMode="none" autoComplete="off" readOnly={checked}
          value={value} placeholder="?" onChange={e => {
            const raw = digits(e.target.value);
            if (/^\d{0,9}$/.test(raw)) setValue(raw);
          }} />
      </div>
      {checked ? (
        <div className="mm-response">
          <strong role="status" className={correct ? 'mm-good' : 'mm-error'}>
            {correct ? <Check /> : <X />}{correct ? arena.correctFeedback : value ? t.wrong : t.shown}
          </strong>
          <b>{current.prompt} = {current.answer}</b>
          <button className="mm-primary" type="submit" ref={next}>
            {index + 1 === questions.length ? t.results : t.next}<ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <>
          <div className="mm-keys">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'delete'].map(key => (
              <button type="button" key={key} aria-label={key === 'delete' ? t.remove : undefined}
                onClick={() => {
                  setValue(old => key === 'clear' ? '' : key === 'delete' ? old.slice(0, -1) : (old + key).slice(0, 9));
                  answer.current?.focus({ preventScroll: true });
                }}>
                {key === 'delete' ? <Delete size={21} /> : key === 'clear' ? <small>{arena.clearInputBtn}</small> : key}
              </button>
            ))}
          </div>
          <button type="submit" className="mm-primary">{value ? arena.submitAnswerBtn : t.reveal}</button>
        </>
      )}
    </form>
  );
}
