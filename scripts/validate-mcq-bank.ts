import { readFile, readdir } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { mcqTopics, mcqSubjects, subjectFolders } from './mcq-catalogue';
import { mcqTopicFileSchema, type McqTopicFile } from '../src/services/questionBank/mcqBank';
import { verifyArithmetic } from './verify-mcq-arithmetic';

export interface BankManifestEntry {
  subject_id: string; subject_name: string; topic_id: string; topic_code: string;
  topic_name: string; file: string; question_count: number;
}
export const bankRoot = resolve('content/mcqs');
export function normalizeQuestion(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/\p{P}|\p{S}/gu, ' ').replace(/\s+/g, ' ').trim();
}
export function similarity(a: string, b: string): number {
  const tokens = (s: string) => new Set(normalizeQuestion(s).replace(/\d+(?:\.\d+)?/g, '#').split(' '));
  const x = tokens(a); const y = tokens(b);
  return [...x].filter((t) => y.has(t)).length / new Set([...x, ...y]).size;
}

export async function validateBank() {
  const errors: string[] = [];
  const files: McqTopicFile[] = [];
  const manifest = JSON.parse(await readFile(resolve(bankRoot, 'manifest.json'), 'utf8'));
  const entries: BankManifestEntry[] = manifest.topics;
  if (manifest.schemaVersion !== 1 || !Array.isArray(entries)) throw new Error('Invalid MCQ manifest.');
  const ids = new Set<string>(); const paths = new Set<string>();
  const report = { topics: mcqTopics.length, files: 0, questions: 0, bySubject: {} as Record<string, number>,
    difficulty: { easy: 0, medium: 0, hard: 0 }, exactDuplicates: 0, nearDuplicates: 0, bilingual: 0 };
  if (entries.length !== mcqTopics.length) errors.push(`Manifest has ${entries.length} topics; expected ${mcqTopics.length}.`);
  for (const topic of mcqTopics) {
    const matches = entries.filter((e) => e.topic_id === topic.id);
    if (matches.length !== 1) { errors.push(`${topic.topicCode}: expected exactly one manifest entry.`); continue; }
    const e = matches[0]; const subject = mcqSubjects.find((s) => s.id === topic.subjectId)!;
    const expectedPath = `${subjectFolders[subject.subjectCode!]}/${topic.topicCode}.json`;
    if (e.file !== expectedPath || paths.has(e.file)) { errors.push(`${topic.topicCode}: incorrect or repeated file path.`); continue; }
    paths.add(e.file);
    try {
      const file = resolve(bankRoot, e.file);
      if (relative(bankRoot, file).startsWith('..')) throw new Error('File escapes MCQ directory.');
      const bank = mcqTopicFileSchema.parse(JSON.parse(await readFile(file, 'utf8')));
      files.push(bank); report.files++;
      if (bank.topic_id !== topic.id || bank.topic_code !== topic.topicCode || bank.topic_name !== topic.name ||
        bank.subject_id !== topic.subjectId || bank.subject_name !== subject.name || e.subject_id !== subject.id ||
        e.subject_name !== subject.name || e.topic_code !== topic.topicCode || e.topic_name !== topic.name) errors.push(`${topic.topicCode}: catalogue metadata mismatch.`);
      if (bank.questions.length !== 50) errors.push(`${topic.topicCode}: ${bank.questions.length}/50 questions.`);
      if (bank.question_count !== bank.questions.length || e.question_count !== bank.questions.length) errors.push(`${topic.topicCode}: declared count mismatch.`);
      const difficulty = { easy: 0, medium: 0, hard: 0 };
      for (let i = 0; i < bank.questions.length; i++) {
        const q = bank.questions[i];
        if (ids.has(q.question_id)) errors.push(`Duplicate ID: ${q.question_id}`);
        ids.add(q.question_id);
        if (q.question_id !== `${topic.topicCode}-Q${String(i + 1).padStart(3, '0')}` || q.topic_code !== topic.topicCode) errors.push(`${q.question_id}: unstable ID/code.`);
        for (const lang of ['en', 'hi'] as const) {
          // Operators distinguish SQL/math options: '=' and '<>' must not collapse together.
          const options = ['a', 'b', 'c', 'd'].map((l) => (q[`option_${l}_${lang}` as keyof typeof q] as string).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim());
          if (new Set(options).size !== 4) errors.push(`${q.question_id}: duplicate ${lang} options.`);
        }
        if (!/[\u0900-\u097f]/.test(q.question_hi) || !/[\u0900-\u097f]/.test(q.explanation_hi)) errors.push(`${q.question_id}: missing Hindi script.`);
        if (/example option|placeholder|lorem ipsum/i.test(JSON.stringify(q))) errors.push(`${q.question_id}: placeholder content.`);
        if (topic.topicCode?.startsWith('VR') && /<img|https?:|refer to (?:the )?(?:image|figure)|mirror image|water image|paper folding/i.test(q.question_en)) errors.push(`${q.question_id}: visual dependency.`);
        difficulty[q.difficulty]++; report.difficulty[q.difficulty]++; report.bilingual++; report.questions++;
        for (let j = 0; j < i; j++) {
          const prev = bank.questions[j];
          if (['en', 'hi'].some((l) => normalizeQuestion(q[`question_${l}` as 'question_en']) === normalizeQuestion(prev[`question_${l}` as 'question_en']))) {
            errors.push(`${q.question_id}: duplicate of ${prev.question_id}.`); report.exactDuplicates++;
          } else if (similarity(q.question_en, prev.question_en) >= 0.86 || similarity(q.question_hi, prev.question_hi) >= 0.9) {
            errors.push(`${q.question_id}: near-duplicate of ${prev.question_id}; editorial differentiation required.`); report.nearDuplicates++;
          }
        }
      }
      report.bySubject[subject.subjectCode!] = (report.bySubject[subject.subjectCode!] ?? 0) + bank.questions.length;
      if (difficulty.easy !== 15 || difficulty.medium !== 25 || difficulty.hard !== 10) errors.push(`${topic.topicCode}: expected difficulty distribution 15/25/10, got ${difficulty.easy}/${difficulty.medium}/${difficulty.hard}.`);
    } catch (error) { errors.push(`${topic.topicCode}: ${String(error)}`); }
  }
  for (const e of entries) if (!mcqTopics.some((t) => t.id === e.topic_id)) errors.push(`Unapproved topic ${e.topic_id}.`);
  for (const folder of await readdir(bankRoot, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    for (const file of await readdir(resolve(bankRoot, folder.name))) {
      if (file.endsWith('.json') && !paths.has(`${folder.name}/${file}`)) errors.push(`Unlisted topic file: ${folder.name}/${file}`);
    }
  }
  if (manifest.expected_topic_count !== mcqTopics.length || manifest.expected_question_count !== mcqTopics.length * 50 || manifest.question_count !== report.questions) errors.push('Manifest aggregate count mismatch.');
  errors.push(...verifyArithmetic(files));
  return { errors, report, files };
}

export async function run() {
  const { errors, report, files } = await validateBank();
  try {
    const ledger = JSON.parse(await readFile(resolve(bankRoot, 'publication.json'), 'utf8'));
    let publishedVisible = 0;
    for (const bank of files) {
      for (const q of bank.questions) {
        const entry = ledger.questions?.[q.question_id];
        if (q.status === 'published' && entry?.state === 'validated') {
          publishedVisible++;
        }
      }
    }
    if (publishedVisible !== mcqTopics.length * 50) {
      errors.push(`Publication set has ${publishedVisible}/${mcqTopics.length * 50} student-visible questions.`);
    }
  } catch (err) {
    errors.push(`Publication ledger check failed: ${String(err)}`);
  }
  console.log(JSON.stringify(report, null, 2));
  if (errors.length) { console.error(errors.join('\n')); throw new Error(`MCQ bank validation failed: ${errors.length} errors.`); }
  console.log('All mandatory structural and duplicate checks passed. Content still requires editorial review.');
}

