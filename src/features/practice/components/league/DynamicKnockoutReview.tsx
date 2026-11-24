import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { KnockoutMatchRecord } from '@/types/league';

type ReviewEntry = {
  question_id: string;
  correct_option: string;
  explanation_en: string;
  explanation_hi: string;
  subject: 'SM' | 'QA' | 'VR';
  topic: string;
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
    if (!client) return;
    const rpc = client.rpc.bind(client) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
    void (async () => {
      try {
        const { data, error } = await rpc('get_knockout_v2_review', { p_match_id: matchId });
        if (error) throw new Error(error.message);
        if (!Array.isArray(data) || data.length !== 15) throw new Error('Incomplete review');
        const entries = data as ReviewEntry[];
        if (entries.some(e => !e.question_id || !/^[ABCD]$/.test(e.correct_option) || !e.explanation_en || !e.explanation_hi)) {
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
  const questions = new Map(match.questionSnapshots.map(q => [q.questionId, q]));
  const optionLetter = (v: string | null | undefined) => v ? v.replace(/^opt_/i, '').toUpperCase() : null;
  return <section className="space-y-4 rounded-xl border border-border p-4" data-testid="dynamic-knockout-review">
    <h3 className="text-lg font-bold">{hindi ? 'विषयवार प्रदर्शन और समाधान' : 'Subject performance & solutions'}</h3>
    <div className="grid gap-2 sm:grid-cols-3">
      {subjects.map(subject => {
        const rows = review.entries.filter(e => e.subject === subject.code);
        const correct = rows.filter(e => own.get(e.question_id)?.isCorrect).length;
        return <div key={subject.code} className="rounded-lg border border-border p-3">
          <div className="text-sm">{hindi ? subject.hi : subject.en}</div>
          <div className="text-xl font-bold">{correct}/{rows.length}</div>
        </div>;
      })}
    </div>
    <details>
      <summary className="cursor-pointer font-semibold">{hindi ? 'सभी उत्तर और समाधान देखें' : 'Review all questions and shortcuts'}</summary>
      <div className="mt-3 space-y-3">
        {review.entries.map((e, i) => {
          const q = questions.get(e.question_id);
          const a = own.get(e.question_id);
          const correct = q?.options.find(o => optionLetter(o.id) === e.correct_option);
          const picked = q?.options.find(o => optionLetter(o.id) === optionLetter(a?.selectedOptionId));
          return <div key={e.question_id} className="space-y-1 rounded-lg border border-border p-3">
            <p className="text-xs text-text-secondary">{e.topic}</p>
            <p className="font-medium">{i + 1}. {q ? (hindi && q.statementHi ? q.statementHi : q.statement) : (hindi ? 'प्रश्न' : 'Question')}</p>
            <p className="text-sm">{hindi ? 'आपका उत्तर' : 'Your answer'}: {picked ? (hindi && picked.textHi ? picked.textHi : picked.text) : optionLetter(a?.selectedOptionId) ?? (hindi ? 'अनुत्तरित' : 'Unanswered')}{a?.selectedOptionId ? ' · ' + (a.isCorrect ? (hindi ? 'सही' : 'Correct') : (hindi ? 'गलत' : 'Incorrect')) : ''}</p>
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{hindi ? 'सही उत्तर' : 'Correct answer'}: {e.correct_option}{correct ? ' · ' + (hindi && correct.textHi ? correct.textHi : correct.text) : ''}</p>
            <p className="text-sm">{hindi ? e.explanation_hi : e.explanation_en}</p>
            {a && <p className="text-xs text-text-secondary">{(a.responseTimeMs / 1000).toFixed(1)}s</p>}
          </div>;
        })}
      </div>
    </details>
  </section>;
}
