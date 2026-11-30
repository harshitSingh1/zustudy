import { getSupabaseClient } from '@/lib/supabase/client';
import type { QuizQuestionSnapshot } from '@/types/domain';

export type KnockoutReviewEntry = {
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

export function hasUsableAnswer(snapshot: QuizQuestionSnapshot): boolean {
  const answer = snapshot.answerSnapshot;
  return answer.kind !== 'single_choice' || snapshot.options.some(o => o.id === answer.correctOptionId && o.id !== '__server_only__');
}
export async function fetchCompletedKnockoutReview(matchId: string, questionIds: readonly string[]): Promise<KnockoutReviewEntry[]> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Answer review unavailable');
  const rpc = client.rpc.bind(client) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{data: unknown; error: {message: string}|null}>;
  const {data,error} = await rpc('get_knockout_v2_review',{p_match_id:matchId});
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || questionIds.length !== 15 || data.length !== questionIds.length) throw new Error('Incomplete review');
  const rows = data as KnockoutReviewEntry[];
  if (rows.some((e,i) => !e || e.question_id !== questionIds[i] || !/^[ABCD]$/.test(e.correct_option) || !e.explanation_en || !e.explanation_hi || !e.statement_en || !e.statement_hi || !Array.isArray(e.options_json) || e.options_json.length !== 4 || new Set(e.options_json.map(o=>o.letter)).size !== 4 || e.options_json.some(o=>!o || !/^[ABCD]$/.test(o.letter) || !o.text_en || !o.text_hi))) throw new Error('Invalid review');
  return rows;
}

export function applyKnockoutReview(snapshot: QuizQuestionSnapshot, entry: KnockoutReviewEntry): QuizQuestionSnapshot {
  if (snapshot.questionId !== entry.question_id) throw new Error('Review question mismatch');
  const options = entry.options_json.map(o=>({id:'opt_'+o.letter.toLowerCase(),text:o.text_en,textHi:o.text_hi}));
  const correctOptionId = 'opt_'+entry.correct_option.toLowerCase();
  if (!options.some(o=>o.id===correctOptionId)) throw new Error('Review answer missing');
  return {...snapshot, statement:entry.statement_en, statementHi:entry.statement_hi, options, optionOrderIds:options.map(o=>o.id),answerSnapshot:{kind:'single_choice',correctOptionId},explanation:entry.explanation_en,explanationHi:entry.explanation_hi};
}
