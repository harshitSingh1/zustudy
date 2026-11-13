import { mkdir, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { mcqSubjects, mcqTopics, subjectFolders } from './mcq-catalogue';
import { z } from 'zod';
import { mcqTopicFileSchema } from '../src/services/questionBank/mcqBank';

/** Non-destructive catalogue initialization; existing authored files are retained. */
export async function run() {
  const entries = [];
  for (const topic of mcqTopics) {
    const subject = mcqSubjects.find((s) => s.id === topic.subjectId)!;
    const folder = subjectFolders[subject.subjectCode!];
    await mkdir(resolve('content/mcqs', folder), { recursive: true });
    const file = `${folder}/${topic.topicCode}.json`;
    const metadata = { schemaVersion: 1, subject_id: subject.id, subject_name: subject.name,
      topic_id: topic.id, topic_code: topic.topicCode, topic_name: topic.name, question_count: 0, questions: [] };
    try { await access(resolve('content/mcqs', file)); }
    catch { await writeFile(resolve('content/mcqs', file), JSON.stringify(metadata, null, 2) + '\n'); }
    const { readFile } = await import('node:fs/promises');
    const current = JSON.parse(await readFile(resolve('content/mcqs', file), 'utf8'));
    entries.push({ subject_id: subject.id, subject_name: subject.name, topic_id: topic.id,
      topic_code: topic.topicCode, topic_name: topic.name, file, question_count: current.questions.length });
  }
  await writeFile(resolve('content/mcqs/manifest.json'), JSON.stringify({ schemaVersion: 1,
    expected_topic_count: mcqTopics.length, expected_question_count: mcqTopics.length * 50,
    question_count: entries.reduce((n, t) => n + t.question_count, 0), topics: entries }, null, 2) + '\n');
  const schema = z.toJSONSchema(mcqTopicFileSchema);
  schema.properties!.questions = { ...schema.properties!.questions, minItems: 50, maxItems: 50 };
  schema.properties!.question_count = { type: 'integer', const: 50 };
  await writeFile(resolve('content/mcqs/schema.json'), JSON.stringify(schema, null, 2) + '\n');
  console.log(`Manifest synchronized: ${entries.length} approved topics.`);
}
