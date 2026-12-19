import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Delete, RotateCcw, Timer, Trophy, X } from 'lucide-react';
import type { Language } from '@/types/common';
import { getIqArenaCopy } from '../components/iqArenaCopy';
import { memoryCopy } from './copy';
import { digits, makeChoices, type Fact, type Level, type Topic } from './engine';

interface Props {
  language: Language;
  topic: Topic;
  level: Level;
  mcq: boolean;
  questions: Fact[];
  onReplay: () => void;
  onRetry: (missed: Fact[]) => void;
}

interface Attempt {
  fact: Fact;
  response: number | null;
  centiseconds: number;
  correct: boolean;
}

const reviewPageSize = 20;

function seconds(time: number) {
  return (time / 100).toFixed(2);
}

export function Practice({ language, topic, level, mcq, questions, onReplay, onRetry }: Props) {
  const t = memoryCopy(language);
  const [index, setIndex] = useState(0);
  const [reviewStart, setReviewStart] = useState(0);
  const [history, setHistory] = useState<Attempt[]>([]);
  const summary = useRef<HTMLHeadingElement>(null);
  const current = questions[index];
  const attempt = history[index];
  const missed = history.filter(item => !item.correct);
  const score = history.length - missed.length;
  const total = history.reduce((sum, item) => sum + item.centiseconds, 0);

  useEffect(() => {
    if (!current) {
      summary.current?.focus({ preventScroll: true });
      summary.current?.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    if (!attempt) return;
    const timer = window.setTimeout(() => setIndex(i => i + 1), attempt.correct ? 900 : 1600);
    return () => window.clearTimeout(timer);
  }, [attempt, current]);

  function restart(retry: boolean) {
    setHistory([]);
    setReviewStart(0);
    setIndex(0);
    if (retry) onRetry(missed.map(item => item.fact));
    else onReplay();
  }

  if (!current) {
    const reviewEnd = Math.min(history.length, reviewStart + reviewPageSize);
    return (
      <section className="mm-panel mm-content mm-end">
        <Trophy size={48} className="text-amber-500" />
        <h2 ref={summary} tabIndex={-1}>{missed.length ? t.done : t.perfect}</h2>
        <strong>{score} / {questions.length}</strong>
        <div className="mm-total"><Timer size={18} />{t.total} · {seconds(total)} {t.seconds}</div>
        {missed.length > 0 && (
          <button className="mm-primary" onClick={() => restart(true)}><RotateCcw size={18} />{t.retry}</button>
        )}
        <button className={missed.length ? 'mm-secondary' : 'mm-primary'} onClick={() => restart(false)}>{t.again}</button>
        <h3>{t.review}</h3>
        {history.length > reviewPageSize && (
          <div className="mm-pages">
            <button aria-label={t.previous} disabled={reviewStart === 0}
              onClick={() => setReviewStart(reviewStart - reviewPageSize)}><ChevronLeft /></button>
            <strong aria-live="polite">{reviewStart + 1}–{reviewEnd} / {history.length}</strong>
            <button aria-label={t.next} disabled={reviewEnd === history.length}
              onClick={() => setReviewStart(reviewEnd)}><ChevronRight /></button>
          </div>
        )}
        <ol className="mm-review" start={reviewStart + 1}>
          {history.slice(reviewStart, reviewEnd).map(({ fact, response, correct, centiseconds }) => (
            <li key={fact.prompt}>
              {correct ? <Check aria-label={getIqArenaCopy(language).correctFeedback} className="mm-good" />
                : <X aria-label={t.wrong} className="mm-error" />}
              <div>
                <b>{fact.prompt} = {fact.answer}</b>
                {!correct && <small>{response === null ? t.shown : `${t.answer} · ${response}`}</small>}
              </div>
              <span>{seconds(centiseconds)} {t.seconds}</span>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <Question key={index} language={language} mcq={mcq} fact={current} score={score}
      attempt={attempt} total={total} onSubmit={item => setHistory(prev => prev.length === index ? [...prev, item] : prev)}>
      <div className="mm-hud">
        <strong>{t[topic]} · {t[level]}</strong>
        <span>{t.question} {index + 1}/{questions.length}</span>
      </div>
      <div className="mm-track">
        <div style={{ width: `${100 * history.length / questions.length}%` }} />
      </div>
    </Question>
  );
}

interface QuestionProps {
  language: Language;
  mcq: boolean;
  fact: Fact;
  score: number;
  attempt?: Attempt;
  total: number;
  onSubmit: (item: Attempt) => void;
  children: React.ReactNode;
}

function Question({ language, mcq, fact, score, attempt, total, onSubmit, children }: QuestionProps) {
  const t = memoryCopy(language);
  const arena = getIqArenaCopy(language);
  const [value, setValue] = useState('');
  const [options] = useState(() => mcq ? makeChoices(fact.answer) : []);
  const [started] = useState(() => performance.now());
  const input = useRef<HTMLInputElement>(null);
  const prompt = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    (mcq ? prompt : input).current?.focus({ preventScroll: true });
  }, [mcq]);

  function submit(response: number | null) {
    if (attempt) return;
    const centiseconds = Math.round((performance.now() - started) / 10);
    onSubmit({ fact, response, centiseconds, correct: response === fact.answer });
  }

  return (
    <form className="mm-panel mm-play" onSubmit={event => {
      event.preventDefault();
      if (!mcq) submit(value === '' ? null : Number(value));
    }}>
      {children}
      <div className="mm-prompt">
        <div>{arena.scoreLabel} · {score}</div>
        <h2 tabIndex={-1} ref={prompt}>{fact.prompt}</h2>
        {attempt ? (
          <strong role="status" className={attempt.correct ? 'mm-right' : 'mm-wrong'}>
            {attempt.correct ? <Check /> : <X />}
            {attempt.correct ? arena.correctFeedback : attempt.response === null ? t.shown : t.wrong}
            <b>{fact.prompt} = {fact.answer}</b>
          </strong>
        ) : !mcq && (
          <input ref={input} aria-label={t.answer} inputMode="none" autoComplete="off"
            value={value} placeholder="?" onChange={e => {
              const raw = digits(e.target.value);
              if (/^\d{0,9}$/.test(raw)) setValue(raw);
            }} />
        )}
        <Clock started={started} total={total} stopped={attempt?.centiseconds} language={language} />
      </div>
      {mcq ? (
        <div className="mm-options">
          {options.map((option, i) => (
            <button type="button" key={option} disabled={!!attempt} onClick={() => submit(option)}
              className={!attempt ? '' : option === fact.answer ? 'mm-hit' : option === attempt.response ? 'mm-miss' : ''}>
              <small aria-hidden="true">{'ABCD'[i]}</small>{option}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="mm-keys">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'delete'].map(key => (
              <button type="button" key={key} disabled={!!attempt} aria-label={key === 'delete' ? t.remove : undefined}
                onClick={() => {
                  setValue(old => key === 'clear' ? '' : key === 'delete' ? old.slice(0, -1) : (old + key).slice(0, 9));
                  input.current?.focus({ preventScroll: true });
                }}>
                {key === 'delete' ? <Delete size={21} /> : key === 'clear' ? <small>{arena.clearInputBtn}</small> : key}
              </button>
            ))}
          </div>
          <button type="submit" disabled={!!attempt} className="mm-primary">{value ? arena.submitAnswerBtn : t.reveal}</button>
        </>
      )}
    </form>
  );
}

// Each new question gets its own monotonic clock. Feedback time never enters the total.
function Clock({ started, total, stopped, language }: {
  started: number; total: number; stopped?: number; language: Language;
}) {
  const t = memoryCopy(language);
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (stopped !== undefined) return;
    const timer = window.setInterval(() => setTime(Math.round((performance.now() - started) / 10)), 100);
    return () => window.clearInterval(timer);
  }, [started, stopped]);
  return (
    <div className="mm-clock" role="timer">
      <span>{t.elapsed} · {seconds(stopped ?? time)} {t.seconds}</span>
      <span>{t.total} · {seconds(stopped !== undefined ? total : total + time)} {t.seconds}</span>
    </div>
  );
}
