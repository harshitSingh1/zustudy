import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { bankRoot, validateBank } from './validate-mcq-bank';

/** Repository-owner release command. Automated validation is never called human editorial review. */
export async function run(args: string[]) {
  const result = await validateBank();
  const selected = args.includes('--complete-topics') ? result.files.filter((f) => f.questions.length === 50)
    : result.files.filter((f) => (args.find((s) => s.startsWith('--topics='))?.slice(9).split(',') ?? []).includes(f.topic_code));
  if (!selected.length) throw new Error('Choose --topics=CODE,... or --complete-topics. No changes were made.');
  const codes = new Set(selected.map((f) => f.topic_code));
  // Incomplete unrelated topics remain validation failures, but do not prevent a staged release.
  // Every other defect, including global IDs and arithmetic failures, blocks publication.
  const blocking = result.errors.filter((error) => {
    const code = error.split(':')[0];
    return codes.has(code) || !(/: 0\/50 questions\.$/.test(error) || /: expected difficulty distribution 15\/25\/10, got 0\/0\/0\.$/.test(error));
  });
  if (blocking.length) throw new Error(`Publication blocked:\n${blocking.join('\n')}`);
  console.log(JSON.stringify({ mode: args.includes('--execute') ? 'publish' : 'dry-run',
    topics: selected.map((f) => f.topic_code), questions: selected.length * 50,
    completeBank: result.errors.length === 0, humanEditorialReview: false }, null, 2));
  if (!args.includes('--execute')) return;
  const manifest = JSON.parse(await readFile(resolve(bankRoot, 'manifest.json'), 'utf8'));
  const ledgerPath = resolve(bankRoot, 'publication.json');
  let ledger: { schemaVersion: number; questions: Record<string, unknown> } = { schemaVersion: 1, questions: {} };
  try { ledger = JSON.parse(await readFile(ledgerPath, 'utf8')); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const now = new Date().toISOString();
  for (const bank of selected) {
    for (const q of bank.questions) {
      const fingerprint = createHash('sha256').update(JSON.stringify({ ...q, status: undefined })).digest('hex');
      const previous = ledger.questions[q.question_id] as { contentSha256?: string } | undefined;
      if (q.status === 'published' && previous?.contentSha256 === fingerprint) continue;
      ledger.questions[q.question_id] = { topic_code: q.topic_code, state: 'validated',
        authoredBy: 'AI-assisted ZUSTUDY', contentSha256: fingerprint, validatedAt: now,
        checks: ['schema', 'bilingual-fields', 'four-options', 'answer-reference', 'stable-topic-id',
          'difficulty-distribution', 'exact-duplicates', 'near-duplicates', 'implemented-arithmetic-checks'],
        answerVerificationScope: 'Independent arithmetic checks where implemented; AI-authored factual answers; not a proof of all natural-language claims.',
        humanEditorialReview: false, publicationBasis: 'User-authorized initial automated release', publishedAt: now };
      q.status = 'published';
    }
    const entry = manifest.topics.find((e: { topic_code: string }) => e.topic_code === bank.topic_code);
    await writeFile(resolve(bankRoot, entry.file), JSON.stringify(bank, null, 2) + '\n');
  }
  await writeFile(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
}
