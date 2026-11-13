import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const root = resolve('content/mcqs');
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
const statuses = {};
let ledger = { questions: {} };
try { ledger = JSON.parse(readFileSync(resolve(root, 'publication.json'), 'utf8')); } catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const topics = manifest.topics.map((entry) => {
  const bank = JSON.parse(readFileSync(resolve(root, entry.file), 'utf8'));
  for (const q of bank.questions) statuses[q.status] = (statuses[q.status] ?? 0) + 1;
  const difficulty = { easy: 0, medium: 0, hard: 0 };
  const validated = (q) => ledger.questions[q.question_id]?.state === 'validated' && ledger.questions[q.question_id]?.contentSha256 === createHash('sha256').update(JSON.stringify({ ...q, status: undefined })).digest('hex');
  for (const q of bank.questions) difficulty[q.difficulty]++;
  return { subject: entry.subject_name, subject_id: entry.subject_id, topic_name: entry.topic_name,
    topic_code: entry.topic_code, question_file: `content/mcqs/${entry.file}`, authored: bank.questions.length,
    total_questions: bank.questions.length, ...difficulty,
    validated: bank.questions.filter(validated).length,
    student_visible: bank.questions.filter((q) => q.status === 'published' && validated(q)).length,
    remaining: Math.max(0, 50 - bank.questions.length),
    published: bank.questions.filter((q) => q.status === 'published').length };
});
writeFileSync(resolve('docs/MCQ_BANK_PROGRESS.json'), JSON.stringify({ expected: 3100,
  authored: topics.reduce((n, t) => n + t.authored, 0), statuses, live_import_verified: false,
  live_migration_verified: false, topics }, null, 2) + '\n');
