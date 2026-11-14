import fs from 'node:fs/promises';
import path from 'node:path';
import { writeTopicQuestions } from './mcq-generators/utils.mjs';
import { generateQaTopics } from './mcq-generators/generate-qa.mjs';
import { generateVrTopics } from './mcq-generators/generate-vr.mjs';
import { generateEnGaSmCkTopics } from './mcq-generators/generate-en-ga-sm-ck.mjs';

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'content', 'mcqs', 'manifest.json');

async function main() {
  const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));

  console.log('Generating QA topics (28 missing topics = 1,400 questions)...');
  const qaMap = generateQaTopics();
  let qaCount = 0;
  for (const [topicCode, questions] of Object.entries(qaMap)) {
    writeTopicQuestions(manifest, topicCode, questions);
    qaCount++;
  }
  console.log(`Generated ${qaCount} QA topic files.`);

  console.log('Generating VR topics (10 missing topics = 500 questions)...');
  const vrMap = generateVrTopics();
  let vrCount = 0;
  for (const [topicCode, questions] of Object.entries(vrMap)) {
    writeTopicQuestions(manifest, topicCode, questions);
    vrCount++;
  }
  console.log(`Generated ${vrCount} VR topic files.`);

  console.log('Generating EN, GA, SM, CK topics (17 missing topics = 850 questions)...');
  const otherResults = await generateEnGaSmCkTopics();
  console.log(`Generated ${otherResults.length} EN/GA/SM/CK topic files.`);

  // Re-sync manifest.json counts from actual files
  const freshManifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  let totalQuestions = 0;
  for (const topic of freshManifest.topics) {
    const filePath = path.join(ROOT, 'content', 'mcqs', topic.file);
    const fileData = JSON.parse(await fs.readFile(filePath, 'utf8'));
    const qCount = Array.isArray(fileData.questions) ? fileData.questions.length : 0;
    topic.question_count = qCount;
    totalQuestions += qCount;
  }
  freshManifest.question_count = totalQuestions;
  freshManifest.generated_at = new Date().toISOString();
  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(freshManifest, null, 2)}\n`, 'utf8');

  console.log(`All 62 topics synced. Total questions in manifest: ${totalQuestions}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
