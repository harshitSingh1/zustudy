import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Enforce the explicit release decision against the *actual Vite output*.
// A valid publication ledger alone never authorizes public delivery.
const directory = 'dist/mcq-bank';
const manifest = JSON.parse(readFileSync('content/mcqs/manifest.json', 'utf8'));
const expectedTopics = new Map(manifest.topics.map(t => [t.topic_code, t]));
const seenTopics = new Set();
let indexEntries = [];
const errors = [];
const approved = process.env.ZUSTUDY_ENABLE_PUBLIC_MCQ_RELEASE === 'approved';
let questionCount = 0;
let topicCount = 0;
if (existsSync(directory)) {
  for (const filename of readdirSync(directory).filter((name) => name.endsWith('.json'))) {
    const document = JSON.parse(readFileSync(join(directory, filename), 'utf8'));
    if (filename === 'index.json') {
      indexEntries = document.topics ?? [];
      questionCount += indexEntries.reduce((total, topic) => total + (topic.questions ?? []).length, 0);
    } else {
      topicCount++;
      if (approved) {
        const expected = expectedTopics.get(document.topic_code);
        if (!expected || filename !== `${document.topic_code}.json` ||
            document.topic_id !== expected.topic_id || document.subject_id !== expected.subject_id ||
            seenTopics.has(document.topic_code) || document.question_count !== 50 ||
            document.questions?.length !== 50 ||
            document.questions.some(q => q.status !== 'published')) {
          errors.push(`Invalid or incomplete topic asset: ${filename}`);
        }
        seenTopics.add(document.topic_code);
      }
      questionCount += (document.questions ?? []).length;
    }
  }
}
if (approved) {
  const indexed = new Set(indexEntries.map(t => t.topic_code));
  if (topicCount !== expectedTopics.size || seenTopics.size !== expectedTopics.size ||
      indexEntries.length !== expectedTopics.size || indexed.size !== expectedTopics.size ||
      manifest.topics.some(t => !indexed.has(t.topic_code)) ||
      indexEntries.some(t => t.questions?.length !== 50) ||
      questionCount !== manifest.expected_question_count * 2) {
    errors.push(`Expected ${expectedTopics.size} complete topics and ${manifest.expected_question_count} questions in both assets and index.`);
  }
}
if (errors.length) {
  console.error('RELEASE BLOCKED: ' + errors.join('\n'));
  process.exitCode = 1;
} else if (!approved && questionCount !== 0) {
  console.error(`RELEASE BLOCKED: ${questionCount} question references/records included in public output. No MCQ release was approved.`);
  process.exitCode = 1;
} else {
  console.log(`Public MCQ release check: ${topicCount} topic files, ${questionCount} total question entries (release approved: ${approved}).`);
}
