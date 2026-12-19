import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import type { Language } from '@/types/common';
import { memoryCopy } from './copy';
import { fact, tableSize, type Topic } from './engine';
import { lessons } from './lessons';

interface Props {
  topic: Topic;
  bases: number[];
  language: Language;
}

export function Learn({ topic, bases, language }: Props) {
  const t = memoryCopy(language);
  const [anchor, setAnchor] = useState(0);
  const [columns, setColumns] = useState(2);
  const viewport = useRef<HTMLDivElement>(null);
  const tables = topic === 'tables';

  // Keep the first visible table in view across rotation and sidebar changes.
  useEffect(() => {
    const el = viewport.current;
    if (!el || !tables) return;
    function update(width: number) {
      setColumns(Math.max(1, Math.min(5, Math.floor((width + 8) / 136))));
    }
    if (el.clientWidth) update(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [tables]);

  const size = tables ? columns : 12;
  const page = Math.floor(anchor / size);
  const pages = Math.ceil(bases.length / size);
  const slice = bases.slice(page * size, (page + 1) * size);

  return (
    <div className="mm-learn" ref={viewport}>
      <div className="mm-pages">
        <button aria-label={t.previous} disabled={!page} onClick={() => setAnchor((page - 1) * size)}>
          <ChevronLeft />
        </button>
        <strong aria-live="polite">
          {t[topic]} · {slice[0]}{slice.length > 1 && '–' + slice[slice.length - 1]}
          <small>{page + 1} / {pages}</small>
        </strong>
        <button aria-label={t.next} disabled={page + 1 === pages} onClick={() => setAnchor((page + 1) * size)}>
          <ChevronRight />
        </button>
      </div>
      {tables ? (
        <div className="mm-columns" key={page} style={{ gridTemplateColumns: `repeat(${slice.length}, minmax(0, 1fr))` }}>
          {slice.map(n => (
            <section className="mm-table" key={n}>
              <h3>{n}</h3>
              <ol>
                {Array.from({ length: tableSize }, (_, i) => {
                  const row = fact('tables', n, i + 1);
                  return <li key={i}><span>{row.prompt} =</span> <b>{row.answer}</b></li>;
                })}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <ul key={page} className="mm-facts">
          {slice.map(n => {
            const row = fact(topic, n);
            return <li key={n}>{row.prompt} = <b>{row.answer}</b></li>;
          })}
        </ul>
      )}
      <section className="mm-lessons">
        <h2><Lightbulb size={20} />{t.trick}</h2>
        {lessons[topic].map((lesson, i) => {
          const [title, body] = lesson[language === 'hi' ? 'hi' : 'en'];
          return (
            <details key={title} open={i === 0}>
              <summary>{title}<ChevronDown size={18} /></summary>
              <p>{body}</p>
              <div>{lesson.examples.map(line => <b key={line}>{line}</b>)}</div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
