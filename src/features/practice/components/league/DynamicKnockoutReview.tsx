import { useEffect, useState } from 'react';
import { Calculator, Sigma, Brain, BookOpen } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { KnockoutMatchRecord } from '@/types/league';

type ReviewEntry = {
  question_id: string;
  correct_option: string;
  explanation_en: string;
  explanation_hi: string;
  subject: 'SM' | 'QA' | 'VR';
  topic: string;
  statement_en: string;
  statement_hi: string;
  options_json: Array<{letter: string; text_en: string; text_hi: string}>;
};

const subjects = [
  { code: 'SM', en: 'Speed Maths', hi: 'स्पीड मैथ्स' },
  { code: 'QA', en: 'Quantitative Aptitude', hi: 'गणित' },
  { code: 'VR', en: 'Reasoning', hi: 'तर्कशक्ति' },
] as const;

export function DynamicKnockoutReview({ match, hindi }: { match: KnockoutMatchRecord; hindi: boolean }) {
  const [review, setReview] = useState<{ matchId: string; entries: ReviewEntry[] } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const matchId = match.id;
  const completed = match.status === 'completed';
  useEffect(() => {
    let cancelled = false;
    setFailure(null);
    setReview(null);
    if (!completed) return;
    const client = getSupabaseClient();
    if (!client) { setFailure(matchId); return; }
    const rpc = client.rpc.bind(client) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
    void (async () => {
      try {
        const { data, error } = await rpc('get_knockout_v2_review', { p_match_id: matchId });
        if (error) throw new Error(error.message);
        if (!Array.isArray(data) || data.length !== 15) throw new Error('Incomplete review');
        const entries = data as ReviewEntry[];
        if (entries.some(e => !e.question_id || !/^[ABCD]$/.test(e.correct_option) || !e.explanation_en || !e.explanation_hi || !e.statement_en || !e.statement_hi || !Array.isArray(e.options_json) || e.options_json.length !== 4)) {
          throw new Error('Invalid review');
        }
        if (!cancelled) setReview({ matchId, entries });
      } catch {
        if (!cancelled) setFailure(matchId);
      }
    })();
    return () => { cancelled = true; };
  }, [matchId, completed, retry]);

  if (!completed) return null;
  if (!review || review.matchId !== matchId) {
    return <section className="rounded-xl border border-border p-4" aria-live="polite">
      {failure === matchId ? <>
        <p>{hindi ? 'समीक्षा अभी उपलब्ध नहीं है।' : 'Answer review could not be loaded.'}</p>
        <button className="mt-2 underline" onClick={() => setRetry(x => x + 1)}>{hindi ? 'पुनः प्रयास' : 'Retry'}</button>
      </> : <p>{hindi ? 'समीक्षा लोड हो रही है…' : 'Loading answer review…'}</p>}
    </section>;
  }
  const own = new Map(match.participantOneAnswers.map(a => [a.questionId, a]));
  const optionLetter = (v: string | null | undefined) => v ? v.replace(/^opt_/i, '').toUpperCase() : null;
  return <section className="space-y-2 rounded-2xl border border-border bg-surface-elevated p-3 shadow-sm" data-testid="dynamic-knockout-review">
    <h3 className="flex items-center gap-2 text-sm font-black"><BookOpen className="size-5 text-primary"/>{hindi ? 'विषयवार प्रदर्शन और समाधान' : 'Subject performance & solutions'}</h3>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {subjects.map(subject => {
        const rows = review.entries.filter(e => e.subject === subject.code);
        const correct = rows.filter(e => own.get(e.question_id)?.isCorrect).length;
        const Icon = subject.code==='SM'?Sigma:subject.code==='QA'?Calculator:Brain;
        const tone = subject.code==='SM'?'bg-indigo-500/10 text-indigo-500':subject.code==='QA'?'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400':'bg-amber-500/10 text-amber-600 dark:text-amber-400';
        return <div key={subject.code} className="rounded-xl border border-border bg-background p-2">
          <div className="flex items-center gap-2"><span className={`grid size-8 shrink-0 place-items-center rounded-lg shadow-sm ${tone}`}><Icon className="size-5"/></span><div className="min-w-0"><p className="text-xs font-semibold text-text-secondary">{hindi ? subject.hi : subject.en}</p><p className="text-base font-black tabular-nums text-text-primary">{correct}/{rows.length}</p></div></div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none" style={{width:rows.length?100*correct/rows.length+'%':'0%'}}/></div>
        </div>;
      })}
    </div>
    <details>
      <summary className="cursor-pointer rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-bold text-primary">{hindi ? 'सभी उत्तर और समाधान देखें' : 'Review all questions and shortcuts'}</summary>
      <div className="mt-2 max-h-[min(45dvh,420px)] space-y-2 overflow-y-auto overscroll-contain pr-1">
        {review.entries.map((e, i) => {
          const a = own.get(e.question_id);
          const correct = e.options_json.find(o => o.letter === e.correct_option);
          const picked = e.options_json.find(o => o.letter === optionLetter(a?.selectedOptionId));
          return <div key={e.question_id} className="space-y-1 rounded-lg border border-border p-3">
            <p className="text-xs text-text-secondary">{e.topic}</p>
            <p className="font-medium">{i + 1}. {hindi ? e.statement_hi : e.statement_en}</p>
            <p className="text-sm">{hindi ? 'आपका उत्तर' : 'Your answer'}: {picked ? (hindi ? picked.text_hi : picked.text_en) : optionLetter(a?.selectedOptionId) ?? (hindi ? 'अनुत्तरित' : 'Unanswered')}{a?.selectedOptionId ? ' · ' + (a.isCorrect ? (hindi ? 'सही' : 'Correct') : (hindi ? 'गलत' : 'Incorrect')) : ''}</p>
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{hindi ? 'सही उत्तर' : 'Correct answer'}: {e.correct_option}{correct ? ' · ' + (hindi ? correct.text_hi : correct.text_en) : ''}</p>
            <p className="text-sm">{hindi ? e.explanation_hi : e.explanation_en}</p>
            {a && <p className="text-xs text-text-secondary">{(a.responseTimeMs / 1000).toFixed(1)}s</p>}
          </div>;
        })}
      </div>
    </details>
  </section>;
}
