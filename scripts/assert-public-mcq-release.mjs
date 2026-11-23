import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Enforce the explicit release decision against the *actual Vite output*.
// A valid publication ledger alone never authorizes public delivery.
const directory = 'dist/mcq-bank';
const approved = process.env.ZUSTUDY_ENABLE_PUBLIC_MCQ_RELEASE === 'approved';
let questionCount = 0;
let topicCount = 0;
if (existsSync(directory)) {
  for (const filename of readdirSync(directory).filter((name) => name.endsWith('.json'))) {
    const document = JSON.parse(readFileSync(join(directory, filename), 'utf8'));
    if (filename === 'index.json') {
      questionCount += (document.topics ?? []).reduce((total, topic) => total + (topic.questions ?? []).length, 0);
    } else {
      topicCount++;
      questionCount += (document.questions ?? []).length;
    }
  }
}
if (!approved && questionCount !== 0) {
  console.error(`RELEASE BLOCKED: ${questionCount} question references/records included in public output. No MCQ release was approved.`);
  process.exitCode = 1;
} else {
  console.log(`Public MCQ release check: ${topicCount} topic files, ${questionCount} total question entries (release approved: ${approved}).`);
}
