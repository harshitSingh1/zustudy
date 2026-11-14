import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const root = resolve('content/mcqs');
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
const statuses = {};
let ledger = { questions: {} };
try {
  ledger = JSON.parse(readFileSync(resolve(root, 'publication.json'), 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const bySubject = {};
const totalDifficulty = { easy: 0, medium: 0, hard: 0 };

const topics = manifest.topics.map((entry) => {
  const bank = JSON.parse(readFileSync(resolve(root, entry.file), 'utf8'));
  const difficulty = { easy: 0, medium: 0, hard: 0 };
  const isValidated = (q) => {
    const rec = ledger.questions[q.question_id];
    if (!rec || rec.state !== 'validated') return false;
    const hash = createHash('sha256')
      .update(JSON.stringify({ ...q, status: undefined }))
      .digest('hex');
    return rec.contentSha256 === hash;
  };

  for (const q of bank.questions) {
    statuses[q.status] = (statuses[q.status] ?? 0) + 1;
    difficulty[q.difficulty] = (difficulty[q.difficulty] ?? 0) + 1;
    totalDifficulty[q.difficulty] = (totalDifficulty[q.difficulty] ?? 0) + 1;
  }

  const validatedCount = bank.questions.filter(isValidated).length;
  const publishedCount = bank.questions.filter((q) => q.status === 'published').length;
  const studentVisibleCount = bank.questions.filter(
    (q) => q.status === 'published' && isValidated(q),
  ).length;

  if (!bySubject[entry.subject_name]) {
    bySubject[entry.subject_name] = {
      topics: 0,
      questions: 0,
      easy: 0,
      medium: 0,
      hard: 0,
      validated: 0,
      published: 0,
      student_visible: 0,
    };
  }
  bySubject[entry.subject_name].topics += 1;
  bySubject[entry.subject_name].questions += bank.questions.length;
  bySubject[entry.subject_name].easy += difficulty.easy;
  bySubject[entry.subject_name].medium += difficulty.medium;
  bySubject[entry.subject_name].hard += difficulty.hard;
  bySubject[entry.subject_name].validated += validatedCount;
  bySubject[entry.subject_name].published += publishedCount;
  bySubject[entry.subject_name].student_visible += studentVisibleCount;

  return {
    subject: entry.subject_name,
    subject_id: entry.subject_id,
    topic_name: entry.topic_name,
    topic_code: entry.topic_code,
    question_file: `content/mcqs/${entry.file}`,
    authored: bank.questions.length,
    total_questions: bank.questions.length,
    ...difficulty,
    validated: validatedCount,
    published: publishedCount,
    student_visible: studentVisibleCount,
    remaining: Math.max(0, 50 - bank.questions.length),
  };
});

const totalAuthored = topics.reduce((n, t) => n + t.authored, 0);
const totalValidated = topics.reduce((n, t) => n + t.validated, 0);
const totalPublished = topics.reduce((n, t) => n + t.published, 0);
const totalStudentVisible = topics.reduce((n, t) => n + t.student_visible, 0);
const completedTopics = topics.filter(
  (t) =>
    t.total_questions === 50 &&
    t.easy === 15 &&
    t.medium === 25 &&
    t.hard === 10 &&
    t.student_visible === 50,
).length;

const progressPayload = {
  expected_topics: 62,
  completed_topics: completedTopics,
  expected: 3100,
  authored: totalAuthored,
  validated: totalValidated,
  published: totalPublished,
  student_visible: totalStudentVisible,
  difficulty: totalDifficulty,
  by_subject: bySubject,
  statuses,
  live_import_verified: false,
  live_migration_verified: false,
  topics,
};

mkdirSync(resolve('docs'), { recursive: true });
writeFileSync(
  resolve('docs/MCQ_BANK_PROGRESS.json'),
  JSON.stringify(progressPayload, null, 2) + '\n',
);

const mdLines = [
  '# ZUSTUDY — MCQ Bank Progress Report',
  '',
  '## Summary',
  '',
  `- **Expected Topics:** 62`,
  `- **Completed Topics:** ${completedTopics} / 62`,
  `- **Total Questions:** ${totalAuthored} / 3,100`,
  `- **Difficulty Distribution:** Easy: ${totalDifficulty.easy}, Medium: ${totalDifficulty.medium}, Hard: ${totalDifficulty.hard}`,
  `- **Validated Questions:** ${totalValidated} / 3,100`,
  `- **Published Questions:** ${totalPublished} / 3,100`,
  `- **Student-Visible Questions:** ${totalStudentVisible} / 3,100`,
  '',
  '## Subject Summary',
  '',
  '| Subject | Topics | Total | Easy | Medium | Hard | Validated | Published | Student-Visible |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...Object.entries(bySubject).map(
    ([subj, s]) =>
      `| ${subj} | ${s.topics} | ${s.questions} | ${s.easy} | ${s.medium} | ${s.hard} | ${s.validated} | ${s.published} | ${s.student_visible} |`,
  ),
  '',
  '## Per-Topic Breakdown (All 62 Topics)',
  '',
  '| Subject | Topic Name | Topic Code | File Path | Total | Easy | Medium | Hard | Validated | Published | Student-Visible |',
  '|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|',
  ...topics.map(
    (t) =>
      `| ${t.subject} | ${t.topic_name} | \`${t.topic_code}\` | \`${t.question_file}\` | ${t.total_questions} | ${t.easy} | ${t.medium} | ${t.hard} | ${t.validated} | ${t.published} | ${t.student_visible} |`,
  ),
  '',
];

writeFileSync(resolve('docs/MCQ_BANK_PROGRESS.md'), mdLines.join('\n'));

console.log(
  JSON.stringify(
    {
      totalTopics: topics.length,
      completedTopics,
      totalQuestions: totalAuthored,
      difficulty: totalDifficulty,
      validated: totalValidated,
      published: totalPublished,
      studentVisible: totalStudentVisible,
      bySubject,
      reportsWritten: ['docs/MCQ_BANK_PROGRESS.json', 'docs/MCQ_BANK_PROGRESS.md'],
    },
    null,
    2,
  ),
);
