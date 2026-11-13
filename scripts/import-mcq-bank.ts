import { createClient } from '@supabase/supabase-js';
import { validateBank } from './validate-mcq-bank';
import { mcqTopics, mcqSubjects } from './mcq-catalogue';
import { mcqToQuestionRecord } from '../src/services/questionBank/mcqBank';
import { mapQuestionToRow } from '../src/services/repositories/supabase/mappers';

/** Explicit administrator operation. No service role key; database RLS remains authoritative. */
export async function run(args: string[]) {
  const result = await validateBank();
  if (result.errors.length) throw new Error(`Import blocked: ${result.errors.length} validation errors. Run npm run validate:mcqs.`);
  const counts = { inserted: 0, updated: 0, skipped: 0, failed: 0 };
  if (!args.includes('--execute')) {
    console.log(JSON.stringify({ mode: 'dry-run', ...result.report, message: 'No database writes. Use --execute with administrator credentials.' }, null, 2));
    return;
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  const token = process.env.SUPABASE_ADMIN_ACCESS_TOKEN;
  if (!url || !key || !token) throw new Error('Set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_ADMIN_ACCESS_TOKEN in the shell.');
  const client = createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: admin, error: authError } = await client.rpc('is_admin');
  if (authError || admin !== true) throw new Error('An authenticated authorized administrator is required.');
  for (const bank of result.files) {
    // Resolve deployed identifiers through the permanent code; never guess an FK.
    const { data: remoteTopic, error: topicError } = await client.from('taxonomy_topics').select('id,subject_id,topic_code').eq('topic_code', bank.topic_code).single();
    if (topicError || !remoteTopic) throw new Error(`Missing deployed topic ${bank.topic_code}; apply the approved taxonomy first.`);
    const expectedSubject = mcqSubjects.find((s) => s.id === bank.subject_id)!;
    const { data: remoteSubject, error: subjectError } = await client.from('taxonomy_subjects').select('*').eq('id', remoteTopic.subject_id).single();
    if (subjectError || !remoteSubject || (remoteSubject.id !== bank.subject_id && (remoteSubject.subject_code ?? remoteSubject.payload?.subjectCode) !== expectedSubject.subjectCode)) throw new Error(`Subject relationship mismatch for ${bank.topic_code}.`);
    const topic = { ...mcqTopics.find((t) => t.topicCode === bank.topic_code)!, id: remoteTopic.id, subjectId: remoteTopic.subject_id };
    for (const q of bank.questions) {
      try {
        const { data: existing, error: readError } = await client.from('questions').select('*').eq('id', q.question_id).maybeSingle();
        if (readError) throw readError;
        // Preserve existing reviewed/published material and immutable topic relationships.
        if (existing && (existing.status !== 'draft' || existing.topic_id !== topic.id || existing.subject_id !== topic.subjectId)) { counts.skipped++; continue; }
        const record = mcqToQuestionRecord({ ...q, status: 'draft' }, topic);
        const previous = existing?.payload;
        if (previous && record.statement === previous.statement && record.statementHi === previous.statementHi &&
          record.explanation === previous.explanation && record.explanationHi === previous.explanationHi &&
          JSON.stringify(record.options) === JSON.stringify(previous.options) && JSON.stringify(record.answer) === JSON.stringify(previous.answer) &&
          record.difficulty === previous.difficulty && JSON.stringify(record.examCodes) === JSON.stringify(previous.examCodes)) { counts.skipped++; continue; }
        const now = new Date().toISOString();
        record.createdAt = existing?.created_at ?? now; record.updatedAt = now; record.version = (existing?.version ?? 0) + 1;
        const row = { ...mapQuestionToRow(record, record.version), language_mode: 'bilingual', topic_code: bank.topic_code };
        // Insert-only or optimistic draft-only update. A concurrent publication cannot be demoted.
        const query = existing
          ? client.from('questions').update(row).eq('id', q.question_id).eq('version', existing.version).eq('status', 'draft')
          : client.from('questions').insert(row);
        const { data, error } = await query.select('id');
        if (error) throw error;
        if (!data?.length) counts.skipped++;
        else if (existing) counts.updated++;
        else counts.inserted++;
      } catch { counts.failed++; console.error(`Failed question ${q.question_id}; existing content and attempts were retained.`); }
    }
  }
  console.log(JSON.stringify(counts, null, 2));
  if (counts.failed) throw new Error('Some question imports failed. Re-run safely after resolving schema/authorization issues.');
}
