import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.argv[2] ?? 'http://localhost:3002';
const manifest = JSON.parse(readFileSync('content/mcqs/manifest.json', 'utf8'));
const response = await fetch(`${origin}/mcq-bank/index.json`, { signal: AbortSignal.timeout(15000) });
if (!response.ok) throw new Error(`Catalogue HTTP ${response.status}`);
const index = await response.json();
if (!Array.isArray(index.topics) || index.topics.length !== manifest.topics.length ||
    new Set(index.topics.map(t => t.topic_code)).size !== manifest.topics.length ||
    manifest.topics.some(t => !index.topics.some(e => e.topic_code === t.topic_code))) {
  throw new Error(`Incomplete live catalogue: ${index.topics?.length ?? 0}/${manifest.topics.length} topics. Check the public MCQ build approval setting.`);
}
let count = 0;
for (const entry of index.topics) {
  const source = manifest.topics.find((t) => t.topic_code === entry.topic_code);
  if (!source) throw new Error(`Unapproved live topic ${entry.topic_code}`);
  const local = JSON.parse(readFileSync(resolve('content/mcqs', source.file), 'utf8'));
  const result = await fetch(`${origin}/mcq-bank/${entry.topic_code}.json`, { signal: AbortSignal.timeout(15000) });
  if (!result.ok) throw new Error(`Topic HTTP ${result.status}`);
  const bank = await result.json();
  const expected = local.questions.filter((q) => q.status === 'published');
  if (bank.topic_code !== source.topic_code || bank.topic_id !== source.topic_id || bank.subject_id !== source.subject_id ||
    JSON.stringify(bank.questions) !== JSON.stringify(expected) || bank.question_count !== 50 || entry.questions.length !== 50) throw new Error(`Live/source mismatch ${entry.topic_code}`);
  for (const q of bank.questions) {
    if (!q.question_en || !q.question_hi || !q.explanation_en || !q.explanation_hi || !'ABCD'.includes(q.correct_option) ||
      !['a','b','c','d'].every((letter) => q[`option_${letter}_en`] && q[`option_${letter}_hi`])) throw new Error(`Invalid bilingual question ${q.question_id}`);
  }
  count += bank.questions.length;
  console.log(`${entry.topic_code}: ${bank.questions.length} published, source-identical bilingual questions`);
}
if (count !== manifest.expected_question_count) throw new Error(`Incomplete live question bank: ${count}/${manifest.expected_question_count}`);
console.log(`Live HTTP checks passed: ${index.topics.length} topics, ${count} questions. This is not browser UI verification.`);
