import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { createHash } from 'node:crypto';

export function publishedTopicAsset(bank: { questions: Array<{ status: string }>; [key: string]: unknown }): string | null {
  const questions = bank.questions.filter((q) => q.status === 'published');
  return questions.length ? JSON.stringify({ ...bank, questions, question_count: questions.length }) : null;
}

/** Publish only explicitly published records. Drafts never enter public build assets. */
export function mcqBankPlugin(): Plugin {
  const root = resolve('content/mcqs');
  let cachedAssets: Map<string, string> | undefined;
  function assets() {
    if (cachedAssets) return cachedAssets;
    const output = new Map<string, string>();
    const index: unknown[] = [];
    if (!existsSync(resolve(root, 'manifest.json'))) return output;
    const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
    const ledgerPath = resolve(root, 'publication.json');
    const ledger = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, 'utf8')) : { questions: {} };
    // A published status and ledger entry are not permission to ship the question
    // bank in a public website. Explicit release approval is a separate gate.
    // Default builds (including Cloudflare) expose zero question content.
    const publicReleaseApproved = process.env.ZUSTUDY_ENABLE_PUBLIC_MCQ_RELEASE === 'approved';
    for (const entry of manifest.topics) {
      const file = resolve(root, entry.file);
      if (!file.startsWith(root + '/') && !file.startsWith(root + '\\')) throw new Error('Invalid MCQ path');
      const bank = JSON.parse(readFileSync(file, 'utf8'));
      bank.questions = bank.questions.filter((q: { question_id: string; status: string }) => publicReleaseApproved && q.status === 'published' &&
        ledger.questions[q.question_id]?.contentSha256 === createHash('sha256').update(JSON.stringify({ ...q, status: undefined })).digest('hex'));
      bank.question_count = bank.questions.length;
      const source = publishedTopicAsset(bank);
      // An explicit empty public envelope avoids SPA hosts returning HTML for missing JSON.
      // Only already-public catalogue fields are retained; unpublished questions are absent.
      if (!source) output.set(`mcq-bank/${entry.topic_code}.json`, JSON.stringify({
        schemaVersion: 1, subject_id: bank.subject_id, subject_name: bank.subject_name,
        topic_id: bank.topic_id, topic_code: bank.topic_code, topic_name: bank.topic_name,
        question_count: 0, questions: [],
      }));
      if (source) {
        output.set(`mcq-bank/${entry.topic_code}.json`, source);
        index.push({ topic_id: bank.topic_id, topic_code: bank.topic_code, subject_id: bank.subject_id,
          questions: bank.questions.filter((q: { status: string }) => q.status === 'published')
            .map((q: { question_id: string; difficulty: string }) => ({ id: q.question_id, difficulty: q.difficulty })) });
      }
    }
    output.set('mcq-bank/index.json', JSON.stringify({ schemaVersion: 1, topics: index }));
    cachedAssets = output;
    return output;
  }
  return {
    name: 'zustudy-published-mcq-bank',
    configureServer(server) {
      assets();
      server.watcher.on('all', (_event, file) => {
        if (resolve(file).startsWith(root + '/') || resolve(file).startsWith(root + '\\')) {
          cachedAssets = undefined;
          server.ws.send({ type: 'full-reload' });
        }
      });
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0].replace(/^\//, '');
        if (!path.startsWith('mcq-bank/')) return next();
        try {
          const body = assets().get(path);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.statusCode = body ? 200 : 404;
          res.end(body ?? JSON.stringify({ error: 'No published topic bank' }));
        } catch (error) { next(error as Error); }
      });
      if (existsSync(root)) server.watcher.add(readdirSync(root).map((f) => resolve(root, f)));
    },
    generateBundle() {
      for (const [fileName, source] of assets()) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
